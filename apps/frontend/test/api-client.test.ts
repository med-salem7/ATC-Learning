import { healthResponseSchema } from '@atc/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, noContent, setCsrfToken } from '../src/services/api-client';
import { shouldRetry } from '../src/services/query-client';

const respond = (body: BodyInit, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));
const call = () => api('/health', healthResponseSchema);

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('returns the validated body', async () => {
    respond('{"status":"ok"}');
    await expect(call()).resolves.toEqual({ status: 'ok' });
  });

  it('surfaces the API error code and fields', async () => {
    respond(
      JSON.stringify({
        error: { code: 'VALIDATION_FAILED', message: 'm', fields: { a: ['b'] }, requestId: '1' },
      }),
      400,
    );
    await expect(call()).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      status: 400,
      fields: { a: ['b'] },
    });
  });

  it.each([
    ['a proxy error page', '<html>', 502, 'SERVICE_UNAVAILABLE'],
    ['a body that breaks the contract', '{"status":"weird"}', 200, 'INVALID_RESPONSE'],
  ])('handles %s', async (_name, body, status, code) => {
    respond(body, status);
    await expect(call()).rejects.toMatchObject({ code });
  });

  it('maps a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));
    await expect(call()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('requests that change data', () => {
  const sent = () => vi.mocked(fetch).mock.calls[0]?.[1];

  it('carry the CSRF token and a JSON body, and accept an empty answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    setCsrfToken('jeton');
    await expect(api('/x', noContent, { method: 'PUT', body: { a: 1 } })).resolves.toBeUndefined();
    expect(sent()).toMatchObject({
      method: 'PUT',
      body: '{"a":1}',
      headers: { 'X-CSRF-Token': 'jeton', 'Content-Type': 'application/json' },
    });
  });

  it('send a file unchanged', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const file = new Blob(['x'], { type: 'image/png' });
    await api('/x', noContent, { method: 'POST', body: file });
    expect(sent()?.body).toBe(file);
    expect(sent()?.headers).not.toHaveProperty('Content-Type');
  });

  it('reads never carry the token', async () => {
    setCsrfToken('jeton');
    respond('{"status":"ok"}');
    await call();
    expect(sent()?.headers).not.toHaveProperty('X-CSRF-Token');
  });
});

describe('shouldRetry', () => {
  it('retries server and network failures only, twice at most', () => {
    expect(shouldRetry(0, new ApiError('NOT_FOUND', 404))).toBe(false);
    expect(shouldRetry(0, new ApiError('SERVICE_UNAVAILABLE', 503))).toBe(true);
    expect(shouldRetry(0, new ApiError('NETWORK_ERROR'))).toBe(true);
    expect(shouldRetry(2, new ApiError('NETWORK_ERROR'))).toBe(false);
  });
});
