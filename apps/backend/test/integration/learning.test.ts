import {
  type LessonSearchResponse,
  lessonResponseSchema,
  lessonSearchResponseSchema,
  progressResponseSchema,
  subjectsResponseSchema,
  yearsResponseSchema,
} from '@atc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, type Client } from '../harness.js';

const h = createHarness();
let client: Client;
beforeEach(async () => {
  await h.reset();
  ({ client } = await h.enrol('amira@example.tn'));
});
afterAll(() => h.close());

const lesson = '/lessons/lecon-un';
const saveProgress = (sectionPosition: number, percentRead: number) =>
  client.send('put', `${lesson}/progress`, { sectionPosition, percentRead });

describe('catalogue', () => {
  it('lists years, subjects and topics with real counts', async () => {
    await client.send('put', `${lesson}/completion`);
    const { years } = yearsResponseSchema.parse((await client.get('/years')).body);
    expect(years).toEqual([
      { number: 1, title: 'Première année', completedLessons: 1, totalLessons: 3 },
      { number: 2, title: 'Deuxième année', completedLessons: 0, totalLessons: 0 },
    ]);
    const { subjects } = subjectsResponseSchema.parse((await client.get('/years/1/subjects')).body);
    expect(subjects).toMatchObject([
      {
        slug: 'matiere-un',
        completedLessons: 1,
        totalLessons: 3,
        topics: [
          { slug: 'sujet-a', fromSyllabus: true, lessonCount: 2 },
          { slug: 'sujet-b', fromSyllabus: false, lessonCount: 1 },
        ],
      },
    ]);
  });

  it('returns a lesson with its review state and verification marks', async () => {
    const body = lessonResponseSchema.parse((await client.get(lesson)).body);
    expect(body).toMatchObject({
      reviewStatus: 'DRAFT_UNREVIEWED',
      reviewedBy: null,
      resources: [{ scope: 'ICAO', edition: '1re édition', verifiedOn: '2026-01-02' }],
    });
    expect(body.sections.filter((s) => s.requiresVerification).map((s) => s.position)).toEqual([3]);
    expect(body.sections[4]!.visualizationKey).toBe('tower');
  });

  it.each([
    ['/years/3/subjects', 404],
    ['/years/9/subjects', 400],
    ['/subjects/inconnue/lessons', 404],
    ['/subjects/inconnue/quizzes', 404],
    ['/lessons/inconnue', 404],
    ['/lessons/..%2Fetc', 400],
    ['/lessons?limit=1000', 400],
    ['/lessons?unknown=1', 400],
  ])('answers %s with %i', async (path, status) => {
    expect((await client.get(path)).status).toBe(status);
  });

  it('searches without case, accents or wildcards, and pages', async () => {
    const search = async (query: string) =>
      lessonSearchResponseSchema.parse((await client.get(`/lessons?${query}`)).body);
    const slugs = ({ lessons }: LessonSearchResponse) => lessons.map((l) => l.slug);
    expect(slugs(await search('search=METEO'))).toEqual(['meteo-generale']);
    expect(slugs(await search('search=%25'))).toEqual([]);
    expect(slugs(await search('search=_'))).toEqual([]);
    expect(slugs(await search("search=' OR 1=1 --"))).toEqual([]);
    const first = await search('limit=2');
    expect(slugs(first)).toEqual(['lecon-deux', 'lecon-un']);
    const second = await search(`limit=2&cursor=${first.nextCursor}`);
    expect(slugs(second)).toEqual(['meteo-generale']);
    expect(second.nextCursor).toBeNull();
  });
});

describe('progress', () => {
  it('remembers the position without lowering the percentage', async () => {
    expect((await saveProgress(5, 60)).status).toBe(204);
    expect((await saveProgress(2, 20)).status).toBe(204);
    expect((await client.get(lesson)).body).toMatchObject({
      percentRead: 60,
      lastSectionPosition: 2,
    });
  });

  it('refuses a section that does not exist and impossible percentages', async () => {
    expect((await saveProgress(99, 10)).status).toBe(400);
    expect((await saveProgress(1, 101)).status).toBe(400);
  });

  it('completes and bookmarks repeatedly without duplicates, and undoes both', async () => {
    for (const path of ['completion', 'bookmark']) {
      for (const method of ['put', 'put', 'delete', 'delete', 'put'] as const) {
        expect((await client.send(method, `${lesson}/${path}`)).status).toBe(204);
      }
    }
    expect((await client.get('/bookmarks')).body).toMatchObject({
      lessons: [{ slug: 'lecon-un' }],
    });
    expect(await h.db.lessonCompletion.count()).toBe(1);
  });

  it('starts empty and then reports what is stored', async () => {
    const read = async () => progressResponseSchema.parse((await client.get('/progress')).body);
    expect(await read()).toMatchObject({
      overall: { completedLessons: 0, totalLessons: 3, percent: 0 },
      quizzes: { submittedAttempts: 0, averagePercent: null },
      recentLessons: [],
      activity: [],
    });
    await saveProgress(3, 30);
    await client.send('put', `${lesson}/completion`);
    const { id } = (await client.post('/quiz-attempts', { quizSlug: 'quiz-final' })).body as {
      id: string;
    };
    await client.post(`/quiz-attempts/${id}/submit`);
    const after = await read();
    expect(after).toMatchObject({
      overall: { completedLessons: 1, percent: 33 },
      quizzes: { submittedAttempts: 1, averagePercent: 0 },
      recentLessons: [{ slug: 'lecon-un', percentRead: 30 }],
      recentAttempts: [{ id }],
      activity: [{ lessonsCompleted: 1, quizzesSubmitted: 1 }],
    });
  });

  it('dates activity in Tunis time and forgets it after 30 days', async () => {
    const { id: userId } = await h.db.user.findFirstOrThrow();
    const lessons = await h.db.lesson.findMany({ orderBy: { slug: 'asc' } });
    const day = 86_400_000;
    // 23:30 UTC yesterday is already today in Tunis (UTC+1).
    const late = new Date(Math.floor(Date.now() / day) * day - day / 48);
    const old = new Date(Date.now() - 40 * day);
    await h.db.lessonCompletion.createMany({
      data: [
        { userId, lessonId: lessons[0]!.id, completedAt: late },
        { userId, lessonId: lessons[1]!.id, completedAt: old },
      ],
    });
    const { activity } = progressResponseSchema.parse((await client.get('/progress')).body);
    expect(activity).toEqual([
      { date: new Date().toISOString().slice(0, 10), lessonsCompleted: 1, quizzesSubmitted: 0 },
    ]);
  });

  it('is deleted with the account', async () => {
    await saveProgress(3, 30);
    await client.send('put', `${lesson}/bookmark`);
    await client.post('/quiz-attempts', { quizSlug: 'quiz-final' });
    await h.db.user.deleteMany();
    expect(
      await Promise.all([
        h.db.userProgress.count(),
        h.db.userBookmark.count(),
        h.db.quizAttempt.count(),
        h.db.quizAttemptQuestion.count(),
      ]),
    ).toEqual([0, 0, 0, 0]);
  });
});
