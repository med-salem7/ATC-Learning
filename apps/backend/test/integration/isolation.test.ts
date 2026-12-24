import { userResponseSchema } from '@atc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, PASSWORD } from '../harness.js';

/** Mandatory A/B isolation test. Progress and quiz history join it in Phase 3. */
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
    ]) {
      expect(response.status).toBe(401);
    }
  });

  it('exposes only the documented profile fields', async () => {
    const { a } = await twoUsers();
    const response = await a.client.get('/users/me');
    expect(Object.keys(response.body as object).sort()).toEqual([
      'createdAt',
      'displayName',
      'email',
      'id',
      'locale',
    ]);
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
