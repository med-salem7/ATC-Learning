import type { AuthContext } from '../modules/auth/session.service.js';

declare global {
  namespace Express {
    interface Request {
      /** Set only by sessionMiddleware, from the server-side session. */
      auth?: AuthContext;
    }
  }
}
