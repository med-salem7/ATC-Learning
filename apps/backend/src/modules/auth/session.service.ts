import type { SessionStage } from '@atc/shared';
import type { Database } from '../../database/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { hashToken, type KeyedHash, randomToken } from '../../utils/crypto.js';

const MINUTE = 60_000;
const PENDING_LIFETIME = 10 * MINUTE;
const FULL_LIFETIME = 12 * 60 * MINUTE;
const IDLE_LIMIT = 30 * MINUTE;
/** Avoids a database write on every request. */
const TOUCH_INTERVAL = MINUTE;

export interface AuthContext {
  sessionId: string;
  userId: string;
  stage: SessionStage;
  csrfToken: string;
}

export interface IssuedSession {
  token: string;
  csrfToken: string;
  stage: SessionStage;
  expiresAt: Date;
}

export type SessionService = ReturnType<typeof createSessionService>;

export function createSessionService(db: Database, keyedHash: KeyedHash) {
  // Derived from the session token, so it changes with it and needs no storage.
  const csrfTokenFor = (token: string) => keyedHash('csrf', token);

  return {
    /** Always a new token: a session is never upgraded in place (prevents fixation). */
    async issue(
      tx: Prisma.TransactionClient,
      userId: string,
      stage: SessionStage,
    ): Promise<IssuedSession> {
      const token = randomToken();
      const lifetime = stage === 'FULL' ? FULL_LIFETIME : PENDING_LIFETIME;
      const expiresAt = new Date(Date.now() + lifetime);
      await tx.session.create({ data: { tokenHash: hashToken(token), userId, stage, expiresAt } });
      return { token, csrfToken: csrfTokenFor(token), stage, expiresAt };
    },

    async authenticate(token: string): Promise<AuthContext | undefined> {
      const now = Date.now();
      const session = await db.session.findUnique({ where: { tokenHash: hashToken(token) } });
      if (!session || session.revokedAt || session.expiresAt.getTime() <= now) return undefined;
      const idle = now - session.lastSeenAt.getTime();
      if (idle > IDLE_LIMIT) return undefined;
      if (idle > TOUCH_INTERVAL) {
        await db.session.updateMany({
          where: { id: session.id, revokedAt: null },
          data: { lastSeenAt: new Date(now) },
        });
      }
      return {
        sessionId: session.id,
        userId: session.userId,
        stage: session.stage,
        csrfToken: csrfTokenFor(token),
      };
    },

    /** False when the session was already revoked, so only one of two racing requests wins. */
    async revoke(tx: Prisma.TransactionClient, sessionId: string): Promise<boolean> {
      const { count } = await tx.session.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return count === 1;
    },

    async revokeAll(tx: Prisma.TransactionClient, userId: string): Promise<void> {
      await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
  };
}
