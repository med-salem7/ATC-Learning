import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createDatabase } from './database/client.js';
import { createAvatarStorage } from './services/avatar-storage.js';
import { createBackgroundTasks } from './services/background.js';
import { createEmailDomainCheck } from './services/email-domain.js';
import { createMailer } from './services/mailer.js';
import { purgeExpired } from './services/maintenance.js';
import { createPasswordHasher } from './services/password-hasher.js';
import { createLogger } from './utils/logger.js';

const env = loadEnv(process.env);
const logger = createLogger(env.LOG_LEVEL);
const db = createDatabase(env.DATABASE_URL);
const background = createBackgroundTasks(logger);

const app = createApp({
  env,
  logger,
  db,
  background,
  sendMail: createMailer(env.SMTP_URL, env.MAIL_FROM),
  hasher: createPasswordHasher(),
  avatars: createAvatarStorage(env.UPLOAD_DIR),
  emailDomainAcceptsMail: createEmailDomainCheck(),
  fetch,
});

const server = app.listen(env.PORT, env.HOST, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Could not start the server');
    process.exit(1);
  }
  logger.info({ port: env.PORT }, 'API listening');
});
server.requestTimeout = 30_000;

const purge = () => background.run('purge-expired', () => purgeExpired(db));
purge();
const purgeTimer = setInterval(purge, 60 * 60 * 1_000);

function shutdown(signal: string): void {
  logger.info({ signal }, 'Shutting down');
  clearInterval(purgeTimer);
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(() => {
    void background
      .idle()
      .then(() => db.$disconnect())
      .finally(() => process.exit(0));
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
