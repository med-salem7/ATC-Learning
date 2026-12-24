import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createEmailDomainCheck } from '../../src/services/email-domain.js';
import { createPasswordHasher } from '../../src/services/password-hasher.js';
import { ipSubject } from '../../src/services/rate-limiter.js';
import { createKeyedHash, createSecretBox } from '../../src/utils/crypto.js';

describe('SecretBox', () => {
  const k1 = { id: 'k1', key: randomBytes(32) };
  const box = createSecretBox([k1]);

  it('round-trips with a fresh IV each time', () => {
    const [one, two] = [box.encrypt('secret', 'user-a'), box.encrypt('secret', 'user-a')];
    expect(one).not.toBe(two);
    expect(box.decrypt(one, 'user-a')).toBe('secret');
  });

  it('refuses another owner, tampering, truncated tags and unknown keys', () => {
    const value = box.encrypt('secret', 'user-a');
    const [v, id, iv, tag, text] = value.split('.') as [string, string, string, string, string];
    const flipped = (text.startsWith('A') ? 'B' : 'A') + text.slice(1);
    expect(() => box.decrypt(value, 'user-b')).toThrow();
    expect(() => box.decrypt([v, id, iv, tag, flipped].join('.'), 'user-a')).toThrow();
    expect(() => box.decrypt([v, id, iv, tag.slice(0, 6), text].join('.'), 'user-a')).toThrow();
    expect(() => box.decrypt([v, 'k9', iv, tag, text].join('.'), 'user-a')).toThrow();
  });

  it('reads old values after key rotation', () => {
    const rotated = createSecretBox([{ id: 'k2', key: randomBytes(32) }, k1]);
    expect(rotated.decrypt(box.encrypt('secret', 'u'), 'u')).toBe('secret');
    expect(rotated.encrypt('secret', 'u')).toMatch(/^v1\.k2\./);
  });
});

it('separates keyed hashes by purpose', () => {
  const hash = createKeyedHash(randomBytes(32));
  expect(hash('csrf', 'x')).not.toBe(hash('ip', 'x'));
});

describe('ipSubject', () => {
  it.each([
    ['203.0.113.9', '203.0.113.9'],
    ['::ffff:203.0.113.9', '203.0.113.9'],
    ['2001:db8:1:2:aaaa::1', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ])('%s → %s', (ip, expected) => expect(ipSubject(ip)).toBe(expected));
});

describe('email domain check', () => {
  const fail = (code: string) => () => Promise.reject(Object.assign(new Error(code), { code }));
  const check = (
    mx: () => Promise<{ exchange: string; priority: number }[]>,
    a = fail('ENOTFOUND'),
  ) =>
    createEmailDomainCheck({
      resolveMx: mx,
      resolve4: a,
      resolve6: fail('ENOTFOUND'),
    })('x@example.tn');

  it('follows MX, null MX, address fallback and outages', async () => {
    expect(await check(() => Promise.resolve([{ exchange: 'mx.example.tn', priority: 1 }]))).toBe(
      true,
    );
    expect(await check(() => Promise.resolve([{ exchange: '', priority: 0 }]))).toBe(false);
    expect(await check(fail('ENOTFOUND'))).toBe(false);
    expect(await check(fail('ENODATA'), (() => Promise.resolve(['192.0.2.1'])) as never)).toBe(
      true,
    );
    expect(await check(fail('ETIMEOUT'))).toBe(true);
  });
});

describe('password hasher', () => {
  it('spends comparable time on unknown accounts and never matches', async () => {
    const hasher = createPasswordHasher();
    const hash = await hasher.hash('a');
    expect(hash).toContain('$argon2id$v=19$m=65536,t=3,p=1$');
    const time = async (value: string | undefined) => {
      const start = performance.now();
      expect(await hasher.verify(value, 'b')).toBe(false);
      return performance.now() - start;
    };
    await time(undefined);
    const [known, unknown] = [await time(hash), await time(undefined)];
    expect(unknown).toBeGreaterThan(known * 0.3);
  });

  it('refuses work beyond its queue and recovers', async () => {
    const hasher = createPasswordHasher();
    const results = await Promise.allSettled(Array.from({ length: 60 }, () => hasher.hash('a')));
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(6);
    await expect(hasher.hash('a')).resolves.toContain('$argon2id$');
  });
});
