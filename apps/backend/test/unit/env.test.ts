import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.js';

const key = (byte: number) => Buffer.alloc(32, byte).toString('base64');

const valid = {
  TOTP_ENCRYPTION_KEYS: `k1:${key(1)}`,
  HMAC_KEY: key(2),
  SMTP_URL: 'smtps://mail.example',
  MAIL_FROM: 'ATC <a@atc.example>',
  UPLOAD_DIR: '/var/lib/atc/uploads',
  NODE_ENV: 'production',
  TRUST_PROXY_HOPS: '1',
  APP_ORIGIN: 'https://atc.example',
  DATABASE_URL: 'postgresql://atc_app:hunter2-secret@db:5432/atc',
};

describe('loadEnv', () => {
  it('applies defaults and coerces numbers', () => {
    expect(loadEnv({ ...valid, PORT: '8080' })).toMatchObject({ PORT: 8080, TRUST_PROXY_HOPS: 1 });
    const development = { ...valid, NODE_ENV: 'development', TRUST_PROXY_HOPS: undefined };
    expect(loadEnv(development).TRUST_PROXY_HOPS).toBe(0);
  });

  it('accepts smtp:// in production only when TLS is mandatory', () => {
    const SMTP_URL = 'smtp://mail.example:587?requireTLS=true';
    expect(loadEnv({ ...valid, SMTP_URL }).SMTP_URL).toBe(SMTP_URL);
  });

  it.each([
    ['missing NODE_ENV', { NODE_ENV: undefined }, 'NODE_ENV'],
    ['http origin in production', { APP_ORIGIN: 'http://atc.example' }, 'APP_ORIGIN'],
    ['origin with a path', { APP_ORIGIN: 'https://atc.example/app' }, 'APP_ORIGIN'],
    ['malformed origin', { APP_ORIGIN: 'nope' }, 'APP_ORIGIN'],
    ['short encryption key', { TOTP_ENCRYPTION_KEYS: 'k1:YWJj' }, 'TOTP_ENCRYPTION_KEYS'],
    ['placeholder key', { HMAC_KEY: 'CHANGE_ME_BASE64_32_BYTES' }, 'HMAC_KEY'],
    ['one key for two purposes', { HMAC_KEY: key(1) }, 'HMAC_KEY'],
    ['missing encryption key', { TOTP_ENCRYPTION_KEYS: undefined }, 'TOTP_ENCRYPTION_KEYS'],
    ['relative upload directory', { UPLOAD_DIR: 'uploads' }, 'UPLOAD_DIR'],
    ['no proxy in production', { TRUST_PROXY_HOPS: '0' }, 'TRUST_PROXY_HOPS'],
    ['mail without TLS', { SMTP_URL: 'smtp://mail.example:587' }, 'SMTP_URL'],
    [
      'mail with TLS checks off',
      { SMTP_URL: 'smtps://mail.example?tls.rejectUnauthorized=false' },
      'SMTP_URL',
    ],
    ['port out of range', { PORT: '99999' }, 'PORT'],
  ])('rejects %s', (_name, override, variable) => {
    expect(() => loadEnv({ ...valid, ...override })).toThrow(variable);
  });

  it('never echoes values in the error', () => {
    const load = () => loadEnv({ ...valid, DATABASE_URL: 'mysql://root:hunter2-secret@db/x' });
    expect(load).toThrow(/DATABASE_URL/);
    expect(load).not.toThrow(/hunter2-secret/);
  });
});
