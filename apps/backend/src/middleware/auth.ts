import type { SessionStage } from '@atc/shared';
import { parseCookie } from 'cookie';
import type { Request, RequestHandler, Response } from 'express';
import type {
  AuthContext,
  IssuedSession,
  SessionService,
} from '../modules/auth/session.service.js';
import { AppError } from '../utils/app-error.js';
import { safeEqual } from '../utils/crypto.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export type SessionCookie = ReturnType<typeof createSessionCookie>;

/** `__Host-` makes browsers insist on Secure, Path=/ and no Domain. It needs https. */
export function createSessionCookie(appOrigin: string) {
  const secure = appOrigin.startsWith('https://');
  const name = secure ? '__Host-atc_session' : 'atc_session';
  const options = { httpOnly: true, secure, sameSite: 'strict', path: '/' } as const;
  return {
    read: (req: Request) => parseCookie(req.headers.cookie ?? '')[name],
    write: (res: Response, session: IssuedSession) =>
      res.cookie(name, session.token, { ...options, expires: session.expiresAt }),
    clear: (res: Response) => res.clearCookie(name, options),
  };
}

/** First CSRF barrier, also protecting endpoints used before any session exists. */
export function requireTrustedOrigin(appOrigin: string): RequestHandler {
  return (req, _res, next) => {
    if (!SAFE_METHODS.has(req.method) && req.headers.origin !== appOrigin) {
      throw new AppError(403, 'CSRF_REJECTED', 'The request origin is not allowed.');
    }
    next();
  };
}

/** Attaches the session, if valid, and requires its CSRF token on every mutation. */
export function sessionMiddleware(sessions: SessionService, cookie: SessionCookie): RequestHandler {
  return async (req, res, next) => {
    const token = cookie.read(req);
    if (token) {
      const auth = await sessions.authenticate(token);
      if (!auth) {
        cookie.clear(res);
      } else {
        if (
          !SAFE_METHODS.has(req.method) &&
          !safeEqual(req.get('X-CSRF-Token') ?? '', auth.csrfToken)
        ) {
          throw new AppError(403, 'CSRF_REJECTED', 'The CSRF token is missing or invalid.');
        }
        req.auth = auth;
      }
    }
    next();
  };
}

/** The session at one of the given stages. A partial session never passes for a full one. */
export function authOf(req: Request, ...stages: [SessionStage, ...SessionStage[]]): AuthContext {
  const { auth } = req;
  if (!auth) throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  if (!stages.includes(auth.stage)) {
    throw stages.includes('FULL')
      ? new AppError(403, 'TWO_FACTOR_REQUIRED', 'Two-factor authentication must be completed.')
      : new AppError(403, 'FORBIDDEN', 'Not available at this authentication stage.');
  }
  return auth;
}

/** Mounted once, in front of every private route. */
export const requireFullAuth: RequestHandler = (req, _res, next) => {
  authOf(req, 'FULL');
  next();
};
