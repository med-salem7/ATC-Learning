import cors from 'cors';
import express, { type Express, Router } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import type { Env } from './config/env.js';
import type { Database } from './database/client.js';
import {
  createSessionCookie,
  requireFullAuth,
  requireTrustedOrigin,
  sessionMiddleware,
} from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createSessionService } from './modules/auth/session.service.js';
import { createTotpService } from './modules/auth/totp.service.js';
import { catalogueRoutes } from './modules/catalogue/catalogue.routes.js';
import { createCatalogueService } from './modules/catalogue/catalogue.service.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { progressRoutes } from './modules/progress/progress.routes.js';
import { quizRoutes } from './modules/quizzes/quizzes.routes.js';
import { createQuizService } from './modules/quizzes/quizzes.service.js';
import { usersRoutes } from './modules/users/users.routes.js';
import type { AvatarStorage } from './services/avatar-storage.js';
import type { BackgroundTasks } from './services/background.js';
import type { EmailDomainCheck } from './services/email-domain.js';
import type { SendMail } from './services/mailer.js';
import type { PasswordHasher } from './services/password-hasher.js';
import { createPasswordPolicy } from './services/password-policy.js';
import { createRateLimiter } from './services/rate-limiter.js';
import { createKeyedHash, createSecretBox } from './utils/crypto.js';

export interface AppDependencies {
  env: Pick<Env, 'APP_ORIGIN' | 'TRUST_PROXY_HOPS' | 'TOTP_ENCRYPTION_KEYS' | 'HMAC_KEY'>;
  logger: Logger;
  db: Database;
  background: BackgroundTasks;
  sendMail: SendMail;
  hasher: PasswordHasher;
  avatars: AvatarStorage;
  emailDomainAcceptsMail: EmailDomainCheck;
  /** Used for the breached-password service. */
  fetch: typeof fetch;
}

export function createApp(deps: AppDependencies): Express {
  const { env, logger, db, background, sendMail, emailDomainAcceptsMail } = deps;
  const appOrigin = env.APP_ORIGIN;
  const keyedHash = createKeyedHash(env.HMAC_KEY);
  const sessions = createSessionService(db, keyedHash);
  const cookie = createSessionCookie(appOrigin);
  const limiter = createRateLimiter(db, keyedHash);
  const catalogue = createCatalogueService(db);
  const quizzes = createQuizService(db, limiter);
  const auth = createAuthService({
    appOrigin,
    db,
    background,
    sendMail,
    emailDomainAcceptsMail,
    keyedHash,
    sessions,
    hasher: deps.hasher,
    passwordPolicy: createPasswordPolicy(logger, deps.fetch),
    limiter,
    totp: createTotpService(db, createSecretBox(env.TOTP_ENCRYPTION_KEYS), keyedHash),
  });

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
  app.use(cors({ origin: appOrigin, credentials: true }));
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  // Before body parsing: foreign requests are refused without reading them.
  app.use(requireTrustedOrigin(appOrigin));
  app.use(express.json({ limit: '100kb' }));

  const api = Router();
  api.use('/health', healthRoutes(db));
  api.use(sessionMiddleware(sessions, cookie));
  api.use('/auth', authRoutes(auth, cookie));
  // Everything mounted below this line is private.
  api.use(requireFullAuth);
  api.use('/users', usersRoutes({ db, auth, cookie, limiter, avatars: deps.avatars }));
  api.use(catalogueRoutes(catalogue));
  api.use(quizRoutes(quizzes));
  api.use(progressRoutes(db, catalogue, quizzes));
  app.use('/api/v1', api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
