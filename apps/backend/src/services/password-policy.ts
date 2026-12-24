import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Logger } from 'pino';
import { AppError } from '../utils/app-error.js';

const commonPasswords = new Set(
  readFileSync(new URL('../../data/common-passwords.txt', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#')),
);

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

/** True for "Password2024!" or "P@ssw0rd!!!!": a common password with decoration around it. */
function isDecoratedCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  const undecorated = lower.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  const unleet = lower.replace(/[013457@$]/g, (character) => LEET[character] ?? character);
  return [lower, undecorated, undecorated.replace(/[013457@$]/g, (c) => LEET[c] ?? c), unleet].some(
    (candidate) => commonPasswords.has(candidate.replace(/[^\p{L}\p{N}]+$/u, '')),
  );
}

/** Have I Been Pwned range API: only the first five characters of the SHA-1 leave the server. */
async function isBreached(password: string, fetchFn: typeof fetch): Promise<boolean> {
  const digest = createHash('sha1').update(password).digest('hex').toUpperCase();
  const response = await fetchFn(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`, {
    headers: { 'Add-Padding': 'true' },
    signal: AbortSignal.timeout(3_000),
  });
  if (!response.ok) throw new Error(`Breach service answered ${response.status}`);
  const lines = (await response.text()).split('\n');
  return lines.some((line) => {
    const [suffix, count] = line.trim().split(':');
    return suffix === digest.slice(5) && Number(count) > 0;
  });
}

export type PasswordPolicy = (password: string, email: string, field: string) => Promise<void>;

export function createPasswordPolicy(logger: Logger, fetchFn: typeof fetch): PasswordPolicy {
  return async (password, email, field) => {
    const reject = (reason: string) => {
      throw new AppError(400, 'VALIDATION_FAILED', 'The password is not acceptable.', {
        [field]: [reason],
      });
    };
    const localPart = email.split('@')[0] ?? '';
    if (localPart.length >= 4 && password.toLowerCase().includes(localPart)) {
      reject('must not contain the email address');
    }
    if (isDecoratedCommonPassword(password)) reject('is too common');

    const breached = await isBreached(password, fetchFn).catch((error: unknown) => {
      // The local list still applies; an outage of a third party must not block students.
      logger.warn({ err: error }, 'Breached-password service unavailable');
      return false;
    });
    if (breached) reject('appears in a known data breach');
  };
}
