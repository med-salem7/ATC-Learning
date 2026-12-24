import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.js';

const valid = {
  NODE_ENV: 'production',
  APP_ORIGIN: 'https://atc.example',
  DATABASE_URL: 'postgresql://atc_app:hunter2-secret@db:5432/atc',
};

describe('loadEnv', () => {
  it('applies defaults and coerces numbers', () => {
    expect(loadEnv({ ...valid, PORT: '8080' })).toMatchObject({ PORT: 8080, TRUST_PROXY_HOPS: 0 });
  });

  it.each([
    ['missing NODE_ENV', { NODE_ENV: undefined }, 'NODE_ENV'],
    ['http origin in production', { APP_ORIGIN: 'http://atc.example' }, 'APP_ORIGIN'],
    ['origin with a path', { APP_ORIGIN: 'https://atc.example/app' }, 'APP_ORIGIN'],
    ['malformed origin', { APP_ORIGIN: 'nope' }, 'APP_ORIGIN'],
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
