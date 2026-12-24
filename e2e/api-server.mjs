/**
 * The compiled API with its own database, for the browser tests. Only the outside world is
 * replaced: emails are kept in memory, and DNS and the breach service are not contacted.
 * A second, local port gives the tests what a person would have: their inbox and a fresh code.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import { createApp } from '../apps/backend/dist/app.js';
import { loadEnv } from '../apps/backend/dist/config/env.js';
import { DEFAULT_CONTENT_DIR, loadContent } from '../apps/backend/dist/content/load.js';
import { seedContent } from '../apps/backend/dist/content/seed.js';
import { createDatabase } from '../apps/backend/dist/database/client.js';
import { createAvatarStorage } from '../apps/backend/dist/services/avatar-storage.js';
import { createBackgroundTasks } from '../apps/backend/dist/services/background.js';
import { createPasswordHasher } from '../apps/backend/dist/services/password-hasher.js';
import { createLogger } from '../apps/backend/dist/utils/logger.js';

const API_PORT = 4010;
const CONTROL_PORT = 4011;

function databaseUrl(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for the browser tests (see .env.example)`);
  if (!new URL(value).pathname.endsWith('_e2e_test')) {
    throw new Error(`${name} must point to a database whose name ends in _e2e_test`);
  }
  return value;
}
const url = databaseUrl('E2E_DATABASE_URL');
const migrationUrl = databaseUrl('E2E_MIGRATION_DATABASE_URL');

execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
  cwd: 'apps/backend',
  stdio: 'inherit',
  env: { ...process.env, MIGRATION_DATABASE_URL: migrationUrl },
});
const owner = createDatabase(migrationUrl);
await seedContent(owner, loadContent(DEFAULT_CONTENT_DIR));
await owner.user.deleteMany();
await owner.$disconnect();

const uploadDir = mkdtempSync(join(tmpdir(), 'atc-e2e-avatars-'));
const env = loadEnv({
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: url,
  APP_ORIGIN: 'http://localhost:4173',
  UPLOAD_DIR: uploadDir,
});
const logger = createLogger('warn');
const db = createDatabase(url);
const background = createBackgroundTasks(logger);
const mails = [];

const api = createApp({
  env,
  logger,
  db,
  background,
  sendMail: (mail) => Promise.resolve(void mails.push(mail)),
  hasher: createPasswordHasher({ memoryCost: 1024, timeCost: 2 }),
  avatars: createAvatarStorage(uploadDir),
  emailDomainAcceptsMail: () => Promise.resolve(true),
  fetch: () => Promise.resolve(new globalThis.Response('')),
}).listen(API_PORT, '127.0.0.1');

const control = createServer((request, response) => {
  void (async () => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    const email = searchParams.get('email');
    if (pathname === '/last-link') {
      await background.idle();
      const mail = mails.findLast((m) => m.to === email && m.text.includes('#token='));
      response.end(/https?:\S+#token=[\w-]+/.exec(mail?.text ?? '')?.[0]);
    } else if (pathname === '/next-code') {
      // Every worker shares one address, and a code is normally accepted once per 30 seconds.
      await db.rateLimit.deleteMany();
      if (email) await db.user.update({ where: { email }, data: { totpLastUsedStep: null } });
      response.end();
    } else {
      response.writeHead(404).end();
    }
  })().catch((error) => response.writeHead(500).end(String(error)));
}).listen(CONTROL_PORT, '127.0.0.1');

process.once('SIGTERM', () => {
  rmSync(uploadDir, { recursive: true, force: true });
  api.close();
  control.close();
  process.exit(0);
});
