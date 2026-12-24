import { errorResponseSchema, type ErrorCode } from '@atc/shared';
import type { z } from 'zod';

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

/** Single entry point to the API: every failure surfaces as an ApiError. */
export async function apiGet<T extends z.ZodType>(
  path: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      ...(signal && { signal }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('NETWORK_ERROR');
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = errorResponseSchema.safeParse(body);
    if (parsed.success) {
      throw new ApiError(parsed.data.error.code, response.status, parsed.data.error.fields);
    }
    // For example a proxy's own HTML page when the API is down.
    throw new ApiError(
      response.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'INVALID_RESPONSE',
      response.status,
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError('INVALID_RESPONSE', response.status);
  return parsed.data;
}
