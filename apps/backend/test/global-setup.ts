import { execFileSync } from 'node:child_process';
import { testDatabaseUrl } from './test-env.js';

export default function setup(): void {
  testDatabaseUrl('TEST_DATABASE_URL');
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    stdio: 'pipe',
    env: { ...process.env, MIGRATION_DATABASE_URL: testDatabaseUrl('TEST_MIGRATION_DATABASE_URL') },
  });
}
