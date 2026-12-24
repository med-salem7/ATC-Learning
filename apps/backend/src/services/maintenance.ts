import type { Database } from '../database/client.js';

const DAY = 24 * 60 * 60 * 1_000;

/** Deletes data that no longer has a purpose. */
export async function purgeExpired(db: Database, now = new Date()): Promise<void> {
  const expired = { expiresAt: { lt: now } };
  await db.session.deleteMany({ where: { OR: [expired, { revokedAt: { not: null } }] } });
  await db.verificationToken.deleteMany({ where: expired });
  await db.rateLimit.deleteMany({ where: expired });
  await db.user.deleteMany({
    where: {
      emailVerified: false,
      createdAt: { lt: new Date(now.getTime() - 7 * DAY) },
      verificationTokens: { none: {} },
    },
  });
}
