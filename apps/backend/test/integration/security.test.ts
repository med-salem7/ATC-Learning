import type { Router } from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { COOKIE, createHarness, ORIGIN, PASSWORD } from '../harness.js';

const h = createHarness();
beforeEach(() => h.reset());
afterAll(() => h.close());

const A = 'amira@example.tn';
const ID = '00000000-0000-4000-8000-000000000000';
const NEW_PASSWORD = 'Balise-Vecteur-8513';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
interface Layer {
  match(path: string): false | { path: string };
  route?: { path: string; stack: { method: Method }[] };
  handle: Partial<Router> & { stack?: Layer[] };
}

/** Every route the server really has, read from Express itself, so a new one cannot be forgotten. */
function allRoutes(): string[] {
  const walk = (stack: Layer[], prefix: string): string[] =>
    stack.flatMap((layer) => {
      const { route } = layer;
      if (route) return route.stack.map(({ method }) => `${method} ${prefix}${route.path}`);
      if (!layer.handle.stack) return [];
      const mount = ['/api/v1', '/health', '/auth', '/users'].find(
        (path) => (layer.match(path) || undefined)?.path === path,
      );
      return walk(layer.handle.stack, prefix + (mount ?? ''));
    });
  return [...new Set(walk((h.app.router as unknown as { stack: Layer[] }).stack, ''))];
}

const PUBLIC = [
  'get /health/',
  'get /health/ready',
  'get /auth/session',
  'post /auth/register',
  'post /auth/verify-email',
  'post /auth/resend-verification',
  'post /auth/login',
  'post /auth/password/forgot',
  'post /auth/password/reset',
].map((route) => route.replace(' ', ' /api/v1'));
/** What a session waiting for its second factor may use in addition. */
const PARTIAL = [
  'post /api/v1/auth/2fa/setup',
  'post /api/v1/auth/2fa/verify',
  'post /api/v1/auth/recovery',
  'post /api/v1/auth/logout',
];

describe('every route', () => {
  it('is private unless listed here', async () => {
    const routes = allRoutes();
    for (const route of [...PUBLIC, ...PARTIAL]) expect(routes).toContain(route);
    const isPrivate = routes.filter((route) => !PUBLIC.includes(route));
    expect(isPrivate.length).toBeGreaterThan(25);

    const full = (await h.enrol(A)).client;
    const toEnrol = await h.registerVerified('bilel@example.tn');
    await h.login(toEnrol, 'bilel@example.tn');
    const toConfirm = h.client();
    await h.login(toConfirm, A);
    const invented = h.client();
    invented.cookie = 'x'.repeat(43);
    const revoked = full.fork();
    await full.post('/auth/logout');

    for (const route of isPrivate) {
      const [method, path] = route.split(' ') as [Method, string];
      const url = path
        .replace('/api/v1', '')
        .replace(':slug', 'lecon-un')
        .replace(':year', '1')
        .replace(/:\w+/g, ID);
      const status = async (client: typeof full) => (await client.fork().send(method, url)).status;
      expect(await status(h.client()), `${route}, no session`).toBe(401);
      expect(await status(invented), `${route}, invented session`).toBe(401);
      expect(await status(revoked), `${route}, ended session`).toBe(401);
      if (PARTIAL.includes(route)) continue;
      expect(await status(toEnrol), `${route}, 2FA not set up`).toBe(403);
      expect(await status(toConfirm), `${route}, 2FA not entered`).toBe(403);
    }
  });

  it('refuses every mutation without the CSRF token or from another site', async () => {
    const { client } = await h.enrol(A);
    const withoutToken = client.fork();
    withoutToken.csrf = undefined;
    for (const route of allRoutes().filter((r) => !r.startsWith('get '))) {
      const [method, path] = route.split(' ') as [Method, string];
      const url = path.replace('/api/v1', '').replace(/:\w+/g, ID);
      const missing = await withoutToken.fork().send(method, url);
      const foreign = await client.fork().send(method, url, undefined, { Origin: 'https://x.tn' });
      for (const { status, text } of [missing, foreign]) {
        expect(status, route).toBe(403);
        expect(text, route).toContain('CSRF_REJECTED');
      }
    }
  });
});

describe('a password change', () => {
  it('leaves no session open to a login finishing at the same moment', async () => {
    const user = await h.enrol(A);
    for (const recoveryCode of user.recoveryCodes) {
      await h.db.rateLimit.deleteMany();
      const intruder = h.client();
      await h.login(intruder, A);
      await h.client().post('/auth/password/forgot', { email: A });
      const token = await h.lastToken(A);
      const [, reset] = await Promise.all([
        intruder.post('/auth/recovery', { recoveryCode }),
        h.client().post('/auth/password/reset', { token, newPassword: PASSWORD }),
      ]);
      expect(reset.status).toBe(204);
      expect((await intruder.get('/users/me')).status).toBe(401);
    }
  });

  it('refuses a change prepared with the previous password', async () => {
    const user = await h.enrol(A);
    await h.client().post('/auth/password/forgot', { email: A });
    const token = await h.lastToken(A);
    // The owner's reset is completed while the other change is asking the breach service.
    h.control.breach = async () => {
      h.control.breach = () => '';
      const reset = await h
        .client()
        .post('/auth/password/reset', { token, newPassword: NEW_PASSWORD });
      expect(reset.status).toBe(204);
      return '';
    };
    const input = { password: PASSWORD, code: await user.code(), newPassword: 'Autre-Piste-4471' };
    expect((await user.client.post('/auth/password/change', input)).status).toBe(401);
    expect((await user.client.get('/users/me')).status).toBe(401);
    expect((await h.login(h.client(), A, NEW_PASSWORD)).status).toBe(200);
  });
});

describe('hostile input', () => {
  it('never causes a server error', async () => {
    const { client } = await h.enrol(A);
    const values = ['%00', 'a%00b', '%ED%A0%80', "'%20OR%201=1--", '%25', '_', '\\', '${7*7}'];
    const paths = values.flatMap((v) => [
      `/lessons?search=${v}`,
      `/lessons?search=a&cursor=${v}`,
      `/lessons/${v}`,
      `/subjects/${v}/lessons`,
      `/subjects/${v}/quizzes`,
      `/years/${v}/subjects`,
      `/quiz-attempts?cursor=${v}`,
      `/quiz-attempts?quizSlug=${v}`,
      `/quiz-attempts/${v}`,
    ]);
    for (const path of [...paths, '/lessons?search[a]=1', '/lessons?search=a&search=b']) {
      expect((await client.get(path)).status, path).toBeLessThan(500);
    }
    expect((await client.get('/lessons?search=le%00con')).status).toBe(200);
    for (const displayName of ['a\u0000b', '\ud800', '<img src=x>', '\u202Etxt', 'x'.repeat(81)]) {
      expect((await client.send('patch', '/users/me', { displayName })).status).toBe(400);
    }
  });

  it('is refused in the session cookie too', async () => {
    for (const value of ['', '%00', "' OR 1=1", 'x'.repeat(4_000)]) {
      const response = await request(h.app)
        .get('/api/v1/users/me')
        .set({ Origin: ORIGIN, Cookie: `${COOKIE}=${value}` });
      expect(response.status).toBe(401);
    }
  });
});

it('limits how many quizzes a script can start', async () => {
  const { client } = await h.enrol(A);
  const start = () => client.post('/quiz-attempts', { quizSlug: 'quiz-final' });
  const first = await start();
  await h.db.rateLimit.updateMany({
    where: { key: { startsWith: 'quiz-start:user' } },
    data: { points: 120 },
  });
  // Going back to an open quiz is not a new start.
  expect((await start()).status).toBe(200);
  await client.post(`/quiz-attempts/${(first.body as { id: string }).id}/submit`);
  expect((await start()).status).toBe(429);
});

it('journals a failed re-authentication', async () => {
  const user = await h.enrol(A);
  const wrong = { password: 'Wrong-Password-1', code: await user.code() };
  expect((await user.client.post('/auth/recovery-codes/regenerate', wrong)).status).toBe(401);
  expect(
    await h.db.authEvent.count({
      where: { type: 'REAUTHENTICATION_FAILED', userId: { not: null } },
    }),
  ).toBe(1);
});
