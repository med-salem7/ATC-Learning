import { spawnSync } from 'node:child_process';
import { afterAll, beforeEach, expect, it } from 'vitest';
import { createHarness } from '../harness.js';
import { testDatabaseUrl } from '../test-env.js';

const h = createHarness();
beforeEach(() => h.reset());
afterAll(() => h.close());

const run = (email: string) =>
  spawnSync('npx', ['tsx', 'src/scripts/reset-2fa.ts', email], {
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: testDatabaseUrl('TEST_DATABASE_URL') },
  }).status;

it('sends the student back to 2FA enrolment and ends their sessions', async () => {
  const user = await h.enrol('amira@example.tn');
  expect(run('nobody@example.tn')).toBe(1);
  expect(run(user.email)).toBe(0);
  expect((await user.client.get('/users/me')).status).toBe(401);
  expect((await h.login(h.client(), user.email)).body).toMatchObject({
    stage: 'PENDING_2FA_SETUP',
  });
  expect(await h.db.recoveryCode.count()).toBe(0);
});
