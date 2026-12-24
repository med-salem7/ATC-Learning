import { type AttemptResponse, userResponseSchema } from '@atc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, PASSWORD } from '../harness.js';

/** Mandatory A/B isolation test. */
const h = createHarness();
beforeEach(() => h.reset());
afterAll(() => h.close());

async function twoUsers() {
  const [a, b] = [await h.enrol('amira@example.tn'), await h.enrol('bilel@example.tn')];
  const idOf = async (email: string) =>
    (await h.db.user.findUniqueOrThrow({ where: { email } })).id;
  return { a, b, idA: await idOf(a.email), idB: await idOf(b.email) };
}

describe('user A against user B', () => {
  it('reads only their own profile, whatever id is supplied', async () => {
    const { a, idA, idB } = await twoUsers();
    expect((await a.client.get(`/users/${idB}`)).status).toBe(404);
    for (const response of [
      await a.client.get('/users/me'),
      await a.client.get(`/users/me?userId=${idB}&id=${idB}`),
      await a.client.get('/users/me', { 'X-User-Id': idB }),
    ]) {
      expect(userResponseSchema.parse(response.body).id).toBe(idA);
    }
  });

  it('cannot modify or delete user B', async () => {
    const { a, b, idB } = await twoUsers();
    const attempts = [
      await a.client.send('patch', `/users/${idB}`, { displayName: 'Hacked' }),
      await a.client.send('patch', '/users/me', { displayName: 'Hacked', id: idB }),
      await a.client.send('patch', '/users/me', { displayName: 'Hacked', userId: idB }),
      await a.client.send('delete', `/users/${idB}`),
      await a.client.send('delete', '/users/me', {
        password: PASSWORD,
        code: await a.code(),
        userId: idB,
      }),
    ];
    expect(attempts.map((r) => r.status)).toEqual([404, 400, 400, 404, 400]);
    const query = `/users/me?id=${idB}`;
    expect((await a.client.send('patch', query, { displayName: 'Amira' })).status).toBe(200);
    expect((await b.client.get('/users/me')).body).toMatchObject({ id: idB, displayName: null });
  });

  it('cannot combine their CSRF token with B’s session, or act without a session', async () => {
    const { a, b, idB } = await twoUsers();
    const forged = b.client.fork();
    forged.csrf = a.client.csrf;
    expect((await forged.send('patch', '/users/me', { displayName: 'X' })).status).toBe(403);
    const anonymous = h.client();
    for (const response of [
      await anonymous.get('/users/me'),
      await anonymous.get(`/users/${idB}`),
      await anonymous.send('patch', '/users/me', { displayName: 'X' }),
      await anonymous.send('delete', '/users/me', { password: PASSWORD, code: '000000' }),
      await anonymous.post('/auth/password/change', {}),
      await anonymous.post('/auth/recovery-codes/regenerate', {}),
      await anonymous.post('/auth/logout'),
      await anonymous.get('/years'),
      await anonymous.get('/years/1/subjects'),
      await anonymous.get('/lessons/lecon-un'),
      await anonymous.get('/progress'),
      await anonymous.get('/bookmarks'),
      await anonymous.post('/quiz-attempts', { quizSlug: 'quiz-immediat' }),
      await anonymous.get('/users/me/avatar'),
    ]) {
      expect(response.status).toBe(401);
    }
  });

  it('exposes only the documented profile fields', async () => {
    const { a } = await twoUsers();
    const response = await a.client.get('/users/me');
    expect(Object.keys(response.body as object).sort()).toEqual([
      'avatarUrl',
      'createdAt',
      'displayName',
      'email',
      'id',
      'locale',
    ]);
  });

  it('never sees or changes B’s progress, completions or bookmarks', async () => {
    const { a, b, idB } = await twoUsers();
    const lesson = '/lessons/lecon-un';
    await b.client.send('put', `${lesson}/progress`, { sectionPosition: 2, percentRead: 40 });
    await b.client.send('put', `${lesson}/completion`);
    await b.client.send('put', `${lesson}/bookmark`);

    expect((await a.client.get(`${lesson}?userId=${idB}`)).body).toMatchObject({
      percentRead: 0,
      completed: false,
      bookmarked: false,
      lastSectionPosition: null,
    });
    expect((await a.client.get('/bookmarks')).body).toEqual({ lessons: [] });
    expect((await a.client.get(`/progress?userId=${idB}`)).body).toMatchObject({
      overall: { completedLessons: 0 },
      recentLessons: [],
      recentAttempts: [],
      activity: [],
    });
    const forged = { sectionPosition: 1, percentRead: 1, userId: idB };
    expect((await a.client.send('put', `${lesson}/progress`, forged)).status).toBe(400);
    await a.client.send('delete', `${lesson}/completion`);
    await a.client.send('delete', `${lesson}/bookmark`);
    expect((await b.client.get(lesson)).body).toMatchObject({
      percentRead: 40,
      completed: true,
      bookmarked: true,
    });
  });

  it('gets 404 for every operation on B’s quiz attempt', async () => {
    const { a, b } = await twoUsers();
    const quizSlug = 'quiz-immediat';
    const attempt = (await b.client.post('/quiz-attempts', { quizSlug })).body as AttemptResponse;
    const [question] = attempt.questions;
    const body = { optionIds: [question!.options[0]!.id] };
    const path = `/quiz-attempts/${attempt.id}`;
    for (const response of [
      await a.client.get(path),
      await a.client.send('put', `${path}/answers/${question!.id}`, body),
      await a.client.post(`${path}/submit`),
      await a.client.get(`/quiz-attempts?cursor=${attempt.id}`),
    ]) {
      expect(response.status).toBe(404);
    }
    // B's question id inside A's own attempt is refused too.
    const own = (await a.client.post('/quiz-attempts', { quizSlug })).body as AttemptResponse;
    expect(own.id).not.toBe(attempt.id);
    const mixed = `/quiz-attempts/${own.id}/answers/${question!.id}`;
    expect((await a.client.send('put', mixed, body)).status).toBe(404);

    expect((await a.client.get('/quiz-attempts')).body).toMatchObject({
      attempts: [{ id: own.id }],
    });
    const after = (await b.client.get(path)).body as AttemptResponse;
    expect(after.status).toBe('IN_PROGRESS');
    expect(after.questions.flatMap((q) => q.selectedOptionIds)).toEqual([]);
  });

  it('deletes their own account with both factors, leaving B intact', async () => {
    const { a, b, idA } = await twoUsers();
    const remove = async (password: string) =>
      a.client.send('delete', '/users/me', { password, code: await a.code() });
    expect((await remove('Wrong-Password-1')).status).toBe(401);
    expect((await remove(PASSWORD)).status).toBe(204);
    expect(await h.db.user.count({ where: { id: idA } })).toBe(0);
    expect((await b.client.get('/users/me')).status).toBe(200);
  });
});
