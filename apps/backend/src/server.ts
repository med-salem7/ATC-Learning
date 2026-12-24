import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createDatabase } from './database/client.js';
import { createLogger } from './utils/logger.js';

const env = loadEnv(process.env);
const logger = createLogger(env.LOG_LEVEL);
const db = createDatabase(env.DATABASE_URL);

const server = createApp({ env, logger, db }).listen(env.PORT, env.HOST, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Could not start the server');
    process.exit(1);
  }
  logger.info({ port: env.PORT }, 'API listening');
});
server.requestTimeout = 30_000;

function shutdown(signal: string): void {
  logger.info({ signal }, 'Shutting down');
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(() => {
    void db.$disconnect().finally(() => process.exit(0));
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
