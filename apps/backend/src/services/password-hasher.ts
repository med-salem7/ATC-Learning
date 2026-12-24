import argon2 from 'argon2';
import { AppError } from '../utils/app-error.js';
import { randomToken } from '../utils/crypto.js';

/** 64 MiB, 3 passes. Only automated tests use anything lower. */
const PRODUCTION_COST = { memoryCost: 65_536, timeCost: 3 };
const MAX_CONCURRENT = 4;
const MAX_WAITING = 50;

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  /** With no hash (unknown account) does the same work and returns false. */
  verify(hash: string | undefined, password: string): Promise<boolean>;
}

/** Hashing is memory-hungry, so concurrency is capped to keep memory bounded under load. */
export function createPasswordHasher(cost = PRODUCTION_COST): PasswordHasher {
  const options = { type: argon2.argon2id, parallelism: 1, ...cost } as const;
  let active = 0;
  const waiting: (() => void)[] = [];

  async function limited<T>(work: () => Promise<T>): Promise<T> {
    if (active >= MAX_CONCURRENT) {
      if (waiting.length >= MAX_WAITING) {
        throw new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is busy.', undefined, 5);
      }
      // The finishing task hands its slot over, so `active` does not change here.
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      active += 1;
    }
    try {
      return await work();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active -= 1;
    }
  }

  const dummyHash = argon2.hash(randomToken(), options);

  return {
    hash: (password) => limited(() => argon2.hash(password, options)),
    verify: (hash, password) =>
      limited(async () => {
        const matches = await argon2.verify(hash ?? (await dummyHash), password);
        return hash !== undefined && matches;
      }),
  };
}
