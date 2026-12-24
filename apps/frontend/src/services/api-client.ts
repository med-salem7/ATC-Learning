import { errorResponseSchema, type ErrorCode } from '@atc/shared';
import { z } from 'zod';

export type ApiErrorCode = ErrorCode | 'NETWORK_ERROR' | 'INVALID_RESPONSE';

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status?: number,
    readonly fields?: Record<string, string[]>,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

export const errorCodeOf = (error: unknown): ApiErrorCode =>
  error instanceof ApiError ? error.code : 'INTERNAL_ERROR';

/** For answers without a body (202, 204). */
export const noContent = z.undefined();

let csrfToken: string | null = null;
/** Kept in memory only; the session feature updates it. */
export const setCsrfToken = (token: string | null) => {
  csrfToken = token;
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Sent as JSON, or unchanged when it is a file. */
  body?: unknown;
  signal?: AbortSignal;
}

/** Single entry point to the API: every failure surfaces as an ApiError. */
export async function api<T extends z.ZodType>(
  path: string,
  schema: T,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<z.output<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;
  const isFile = body instanceof Blob;
  if (body !== undefined && !isFile) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      ...(body !== undefined && { body: isFile ? body : JSON.stringify(body) }),
      ...(signal && { signal }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('NETWORK_ERROR');
  }

  const answer: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = errorResponseSchema.safeParse(answer);
    if (parsed.success) {
      throw new ApiError(parsed.data.error.code, response.status, parsed.data.error.fields);
    }
    // For example a proxy's own HTML page when the API is down.
    throw new ApiError(
      response.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'INVALID_RESPONSE',
      response.status,
    );
  }
  const parsed = schema.safeParse(answer);
  if (!parsed.success) throw new ApiError('INVALID_RESPONSE', response.status);
  return parsed.data;
}
