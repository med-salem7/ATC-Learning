import { healthResponseSchema } from '@atc/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiGet } from '../src/services/api-client';
import { shouldRetry } from '../src/services/query-client';

const respond = (body: BodyInit, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));
const call = () => apiGet('/health', healthResponseSchema);

afterEach(() => vi.unstubAllGlobals());

describe('apiGet', () => {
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

describe('shouldRetry', () => {
  it('retries server and network failures only, twice at most', () => {
    expect(shouldRetry(0, new ApiError('NOT_FOUND', 404))).toBe(false);
    expect(shouldRetry(0, new ApiError('SERVICE_UNAVAILABLE', 503))).toBe(true);
    expect(shouldRetry(0, new ApiError('NETWORK_ERROR'))).toBe(true);
    expect(shouldRetry(2, new ApiError('NETWORK_ERROR'))).toBe(false);
  });
});
