import { errorResponseSchema } from '@atc/shared';
import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app.js';
import type { Database } from '../../src/database/client.js';
import { errorHandler } from '../../src/middleware/error-handler.js';
import { requestLogger } from '../../src/middleware/request-logger.js';
import { createAvatarStorage } from '../../src/services/avatar-storage.js';
import { createBackgroundTasks } from '../../src/services/background.js';
import { createLogger } from '../../src/utils/logger.js';
import { validate } from '../../src/utils/validate.js';
import { createTestHasher, ORIGIN, testEnv } from '../harness.js';

function build(output: string[] = []) {
  const logger = createLogger('info', { write: (line: string) => void output.push(line) });
  const db = {
    $queryRaw: () => Promise.reject(new Error('connect to 10.0.0.5 refused')),
  } as unknown as Database;
  return createApp({
    env: testEnv,
    logger,
    db,
    background: createBackgroundTasks(logger),
    sendMail: () => Promise.resolve(),
    hasher: createTestHasher(),
    avatars: createAvatarStorage('/nonexistent/atc-avatars'),
    emailDomainAcceptsMail: () => Promise.resolve(true),
    fetch,
  });
}

/** Mounts one handler behind the real logging, parsing and error middleware. */
function buildWith(handler: RequestHandler, output?: string[]) {
  const app = express();
  app.use(
    requestLogger(createLogger(output ? 'info' : 'silent', { write: (l) => void output?.push(l) })),
    express.json(),
  );
  app.post('/', handler);
  app.use(errorHandler);
  return app;
}

describe('application middleware', () => {
  it('sets security headers and hides the framework', async () => {
    const { headers } = await request(build()).get('/api/v1/health').expect(200, { status: 'ok' });
    expect(headers['content-security-policy']).toContain("default-src 'none'");
    expect(headers['strict-transport-security']).toBeDefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['cache-control']).toBe('no-store');
    expect(headers['x-powered-by']).toBeUndefined();
  });

  it('never grants CORS access to another origin', async () => {
    const { headers } = await request(build())
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example');
    expect(headers['access-control-allow-origin']).toBe('https://atc.example');
  });

  it('returns the standard error body for unknown routes', async () => {
    const response = await request(build()).get('/nope').expect(404);
    const { error } = errorResponseSchema.parse(response.body);
    expect(error.code).toBe('NOT_FOUND');
    expect(error.requestId).toBe(response.headers['x-request-id']);
  });

  it('ignores a client-supplied request id', async () => {
    const response = await request(build()).get('/api/v1/health').set('X-Request-Id', 'forged');
    expect(response.headers['x-request-id']).not.toBe('forged');
  });

  it('rejects malformed JSON and oversized bodies', async () => {
    const post = (body: string) =>
      request(build())
        .post('/api/v1/health')
        .set('Origin', ORIGIN)
        .type('application/json')
        .send(body);
    expect((await post('{bad')).body).toMatchObject({ error: { code: 'MALFORMED_REQUEST' } });
    const large = await post(JSON.stringify({ a: 'x'.repeat(110_000) })).expect(413);
    expect(large.body).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
  });

  it('reports a database failure without its details', async () => {
    const response = await request(build()).get('/api/v1/health/ready').expect(503);
    expect(response.body).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } });
    expect(response.text).not.toContain('10.0.0.5');
  });

  it('keeps query strings, cookies and authorization out of the logs', async () => {
    const output: string[] = [];
    await request(build(output))
      .get('/api/v1/health?token=q-secret')
      .set('Cookie', 'sid=c-secret')
      .set('Authorization', 'Bearer a-secret');
    expect(output.join('')).toContain('/api/v1/health');
    expect(output.join('')).not.toMatch(/[qca]-secret/);
  });
});

describe('errors and validation in handlers', () => {
  it('hides the message of an unexpected async error', async () => {
    const app = buildWith(() => Promise.reject(new Error('internal detail')));
    const response = await request(app).post('/').expect(500);
    expect(response.body).toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
    expect(response.text).not.toContain('internal detail');
  });

  it('keeps database messages and addresses of unexpected errors out of the logs', async () => {
    const output: string[] = [];
    const errors = [
      Object.assign(new Error('Invalid create({ data: secret-argument })'), {
        name: 'PrismaClientKnownRequestError',
        code: 'P2010',
        meta: 'secret-meta',
      }),
      new Error('refused for eleve@example.tn'),
    ];
    for (const error of errors) {
      await request(buildWith(() => Promise.reject(error), output))
        .post('/')
        .expect(500);
    }
    expect(output.join('')).toContain('P2010');
    expect(output.join('')).toContain('Unhandled error');
    expect(output.join('')).not.toMatch(/secret-|eleve/);
  });

  it('lists invalid fields by path', async () => {
    const schema = z.strictObject({ user: z.object({ age: z.number() }) });
    const app = buildWith((req, res) => void res.json(validate(schema, req.body)));
    const response = await request(app)
      .post('/')
      .send({ user: { age: 'x' } })
      .expect(400);
    const { error } = errorResponseSchema.parse(response.body);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(Object.keys(error.fields ?? {})).toEqual(['user.age']);
    await request(app)
      .post('/')
      .send({ user: { age: 3 } })
      .expect(200, { user: { age: 3 } });
  });
});
