import cors from 'cors';
import express, { type Express, Router } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import type { Env } from './config/env.js';
import type { Database } from './database/client.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { healthRoutes } from './modules/health/health.routes.js';

export interface AppDependencies {
  env: Pick<Env, 'APP_ORIGIN' | 'TRUST_PROXY_HOPS'>;
  logger: Logger;
  db: Pick<Database, '$queryRaw'>;
}

export function createApp({ env, logger, db }: AppDependencies): Express {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(requestLogger(logger));
  app.use(
    helmet({
      // This server returns JSON only; the frontend host sets its own policy.
      contentSecurityPolicy: {
        useDefaults: false,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  app.use(cors({ origin: env.APP_ORIGIN, credentials: true }));
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  const api = Router();
  api.use('/health', healthRoutes(db));
  app.use('/api/v1', api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
