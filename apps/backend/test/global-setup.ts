import { execFileSync } from 'node:child_process';
import { createDatabase } from '../src/database/client.js';
import { seedContent } from '../src/content/seed.js';
import { fixtureContent } from './fixtures.js';
import { testDatabaseUrl } from './test-env.js';

export default async function setup(): Promise<void> {
  testDatabaseUrl('TEST_DATABASE_URL');
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    stdio: 'pipe',
    env: { ...process.env, MIGRATION_DATABASE_URL: testDatabaseUrl('TEST_MIGRATION_DATABASE_URL') },
  });
  const db = createDatabase(testDatabaseUrl('TEST_MIGRATION_DATABASE_URL'));
  await seedContent(db, fixtureContent());
  await db.$disconnect();
}
