import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createDatabase } from '../../src/database/client.js';
import { createLogger } from '../../src/utils/logger.js';
import { testDatabaseUrl } from '../test-env.js';

const db = createDatabase(testDatabaseUrl('TEST_DATABASE_URL'));
const newUser = (email: string) => ({ email, passwordHash: 'not-a-real-hash' });

beforeEach(() => db.user.deleteMany());
afterAll(() => db.$disconnect());

describe('readiness', () => {
  it('succeeds against the migrated database', async () => {
    const app = createApp({
      env: { APP_ORIGIN: 'http://localhost:5173', TRUST_PROXY_HOPS: 0 },
      logger: createLogger('silent'),
      db,
    });
    await request(app).get('/api/v1/health/ready').expect(200, { status: 'ok' });
  });
});

describe('integrity', () => {
  it('rejects duplicate and non-normalised emails', async () => {
    await db.user.create({ data: newUser('a@example.tn') });
    await expect(db.user.create({ data: newUser('a@example.tn') })).rejects.toThrow();
    await expect(db.user.create({ data: newUser('B@example.tn') })).rejects.toThrow();
    expect(await db.user.count()).toBe(1);
  });

  it('removes credentials with the user and anonymises the journal', async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    const user = await db.user.create({
      data: {
        ...newUser('c@example.tn'),
        sessions: {
          create: { tokenHash: 't', csrfSecretHash: 'c', stage: 'PENDING_2FA', expiresAt },
        },
        verificationTokens: { create: { purpose: 'EMAIL_VERIFY', tokenHash: 'v', expiresAt } },
        recoveryCodes: { create: { codeHash: 'r' } },
        authEvents: { create: { type: 'TEST' } },
      },
      include: { authEvents: true },
    });
    await db.user.delete({ where: { id: user.id } });
    expect(await db.session.count()).toBe(0);
    expect(await db.verificationToken.count()).toBe(0);
    expect(await db.recoveryCode.count()).toBe(0);
    const event = await db.authEvent.findUniqueOrThrow({ where: { id: user.authEvents[0]!.id } });
    expect(event.userId).toBeNull();
  });
});

describe('least privilege of the runtime role', () => {
  it.each([
    ['create a table', 'CREATE TABLE intruder (id int)'],
    ['alter a table', 'ALTER TABLE users ADD COLUMN x int'],
    ['drop a table', 'DROP TABLE sessions'],
    ['truncate a table', 'TRUNCATE users CASCADE'],
    ['read the migration history', 'SELECT * FROM _prisma_migrations'],
    ['rewrite the security journal', `UPDATE auth_events SET type = 'x'`],
    ['erase the security journal', 'DELETE FROM auth_events'],
  ])('cannot %s', async (_name, sql) => {
    await expect(db.$executeRawUnsafe(sql)).rejects.toThrow(/permission denied|must be owner/);
  });
});
