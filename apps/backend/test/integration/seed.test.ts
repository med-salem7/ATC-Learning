import type { AttemptResponse, SubjectsResponse } from '@atc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Content } from '../../src/content/load.js';
import { seedContent } from '../../src/content/seed.js';
import { createDatabase } from '../../src/database/client.js';
import { fixtureContent } from '../fixtures.js';
import { createHarness } from '../harness.js';
import { testDatabaseUrl } from '../test-env.js';

const h = createHarness();
const migrator = createDatabase(testDatabaseUrl('TEST_MIGRATION_DATABASE_URL'));

async function reseed(change: (content: Content) => void = () => undefined): Promise<void> {
  const content = fixtureContent();
  change(content);
  await seedContent(migrator, content);
}

beforeEach(async () => {
  await h.reset();
  await reseed();
});
afterAll(async () => {
  await reseed();
  await migrator.$disconnect();
  await h.close();
});

const counts = () =>
  Promise.all([
    h.db.lesson.count(),
    h.db.lessonSection.count(),
    h.db.learningResource.count(),
    h.db.quizQuestion.count(),
    h.db.quizOption.count(),
  ]);

describe('content seed', () => {
  it('can be repeated, even at the same time', async () => {
    const before = await counts();
    await Promise.all([reseed(), reseed()]);
    expect(await counts()).toEqual(before);
  });

  it('reorders topics and lessons', async () => {
    await reseed((content) => {
      content.structure.years[0]!.subjects[0]!.topics.reverse();
      content.lessons[0]!.position = 2;
      content.lessons[1]!.position = 1;
    });
    const { client } = await h.enrol('amira@example.tn');
    const { subjects } = (await client.get('/years/1/subjects')).body as SubjectsResponse;
    expect(subjects[0]!.topics.map((t) => t.slug)).toEqual(['sujet-b', 'sujet-a']);
    const response = await client.get('/subjects/matiere-un/lessons');
    expect(response.body).toMatchObject({
      lessons: [{ slug: 'meteo-generale' }, { slug: 'lecon-deux' }, { slug: 'lecon-un' }],
    });
  });

  it('hides removed content but keeps students’ records', async () => {
    const { client } = await h.enrol('amira@example.tn');
    await client.send('put', '/lessons/lecon-un/completion');
    // Two lessons removed one after the other used to collide on their parked position.
    await reseed((content) => {
      content.lessons.splice(0, 1);
      content.lessons[0]!.position = 1;
    });
    await reseed((content) => content.lessons.splice(0, 2));
    await reseed((content) => {
      content.lessons.splice(0, 3);
      content.structure.years[0]!.subjects[0]!.topics.pop();
    });
    expect((await client.get('/lessons/lecon-un')).status).toBe(404);
    const { subjects } = (await client.get('/years/1/subjects')).body as SubjectsResponse;
    expect(subjects[0]).toMatchObject({ totalLessons: 0, topics: [{ slug: 'sujet-a' }] });
    expect(await h.db.lessonCompletion.count()).toBe(1);
    await reseed();
    expect((await client.get('/lessons/lecon-un')).body).toMatchObject({ completed: true });
  });

  it('adds a revision for a changed question and leaves open attempts as they were', async () => {
    const { client } = await h.enrol('amira@example.tn');
    const start = () => client.post('/quiz-attempts', { quizSlug: 'quiz-final' });
    const attempt = (await start()).body as AttemptResponse;
    await reseed((content) => {
      for (const q of content.quizzes[1]!.questions) q.text = `Nouvelle ${q.text}`;
    });
    const texts = (body: AttemptResponse) => body.questions.map((q) => q.text);
    const old = (await client.get(`/quiz-attempts/${attempt.id}`)).body as AttemptResponse;
    expect(texts(old)).toEqual(texts(attempt));
    await client.post(`/quiz-attempts/${attempt.id}/submit`);
    const next = (await start()).body as AttemptResponse;
    expect(texts(next).every((text) => text.startsWith('Nouvelle'))).toBe(true);
  });

  it('writes nothing when it fails half-way', async () => {
    await expect(
      reseed((content) => {
        content.lessons[0]!.title = 'Changé';
        content.quizzes[1]!.subject = 'inconnue';
      }),
    ).rejects.toThrow();
    expect(await h.db.lessonTranslation.count({ where: { title: 'Changé' } })).toBe(0);
  });

  it('cannot be done, or undone, by the runtime account', async () => {
    await expect(seedContent(h.db, fixtureContent())).rejects.toThrow(/permission denied/);
    await expect(h.db.lesson.deleteMany()).rejects.toThrow(/permission denied/);
    await expect(h.db.quizOption.updateMany({ data: { isCorrect: true } })).rejects.toThrow(
      /permission denied/,
    );
  });
});
