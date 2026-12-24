/** Refuses anything but a dedicated test database, because tests delete rows. */
export function testDatabaseUrl(name: 'TEST_DATABASE_URL' | 'TEST_MIGRATION_DATABASE_URL'): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the tests (see .env.example)`);
  if (!new URL(value).pathname.endsWith('_test')) {
    throw new Error(`${name} must point to a database whose name ends in _test`);
  }
  return value;
}
