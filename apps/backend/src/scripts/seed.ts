/** Loads content/ into the database with the migration account. Run after every deployment. */
import { DEFAULT_CONTENT_DIR, loadContent } from '../content/load.js';
import { seedContent } from '../content/seed.js';
import { createDatabase } from '../database/client.js';

const url = process.env.MIGRATION_DATABASE_URL;
if (!url) throw new Error('MIGRATION_DATABASE_URL is required');

const content = loadContent(process.env.CONTENT_DIR ?? DEFAULT_CONTENT_DIR);
const db = createDatabase(url);
try {
  await seedContent(db, content);
  process.stdout.write(
    `Seeded ${content.lessons.length} lessons and ${content.quizzes.length} quizzes.\n`,
  );
} finally {
  await db.$disconnect();
}
