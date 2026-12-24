import { isIPv6 } from 'node:net';
import type { Database } from '../database/client.js';
import { AppError } from '../utils/app-error.js';
import type { KeyedHash } from '../utils/crypto.js';

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** Per-IP limits are generous because a whole classroom can share one address. */
const LIMITS = {
  'register:ip': { max: 60, seconds: HOUR },
  'register:email': { max: 4, seconds: HOUR },
  'verify-email:ip': { max: 100, seconds: HOUR },
  'verify-email:token': { max: 10, seconds: HOUR },
  'mail-request:ip': { max: 60, seconds: HOUR },
  'mail-request:email': { max: 4, seconds: HOUR },
  'login:ip': { max: 200, seconds: 15 * MINUTE },
  'login:email-ip': { max: 10, seconds: 15 * MINUTE },
  'login:email': { max: 50, seconds: HOUR },
  'second-factor:session': { max: 5, seconds: 10 * MINUTE },
  'second-factor:user': { max: 20, seconds: HOUR },
  'quiz-start:user': { max: 120, seconds: HOUR },
  'avatar:user': { max: 20, seconds: HOUR },
  'reset-password:ip': { max: 100, seconds: HOUR },
} as const;
export type LimitName = keyof typeof LIMITS;

export interface RateLimiter {
  /** Counts an attempt before the work is done, so parallel requests cannot slip through. */
  consume(name: LimitName, subject: string): Promise<{ remaining: number }>;
  /** Gives back an attempt that turned out to be legitimate. */
  refund(name: LimitName, subject: string): Promise<void>;
}

/** An IPv6 customer controls at least a /64, so that is the unit to limit. */
export function ipSubject(ip: string | undefined): string {
  if (!ip) return 'unknown';
  if (ip.startsWith('::ffff:') || !isIPv6(ip)) return ip.replace('::ffff:', '');
  const [head = '', tail] = ip.split('::');
  const left = head.split(':').filter(Boolean);
  const right = tail?.split(':').filter(Boolean) ?? [];
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0');
  return [...left, ...(tail === undefined ? [] : zeros), ...right].slice(0, 4).join(':');
}

export function createRateLimiter(db: Database, keyedHash: KeyedHash): RateLimiter {
  const keyOf = (name: LimitName, subject: string) => `${name}:${keyedHash('rate-limit', subject)}`;
  return {
    async consume(name, subject) {
      const { max, seconds } = LIMITS[name];
      const rows = await db.$queryRaw<{ points: number; retry_after: number }[]>`
        INSERT INTO rate_limits AS r (key, points, expires_at)
        VALUES (${keyOf(name, subject)}, 1, now() + make_interval(secs => ${seconds}::int))
        ON CONFLICT (key) DO UPDATE SET
          points = CASE WHEN r.expires_at <= now() THEN 1 ELSE r.points + 1 END,
          expires_at = CASE WHEN r.expires_at <= now() THEN excluded.expires_at ELSE r.expires_at END
        RETURNING points, ceil(extract(epoch FROM expires_at - now()))::int AS retry_after`;
      const row = rows[0];
      if (!row) throw new Error('Rate limit counter returned no row');
      if (row.points > max) {
        throw new AppError(429, 'RATE_LIMITED', 'Too many attempts.', undefined, row.retry_after);
      }
      return { remaining: max - row.points };
    },
    async refund(name, subject) {
      await db.$executeRaw`
        UPDATE rate_limits SET points = greatest(points - 1, 0) WHERE key = ${keyOf(name, subject)}`;
    },
  };
}
