import { z } from 'zod';

/** Stable machine-readable codes. The frontend translates them; it never displays `message`. */
export const errorCodeSchema = z.enum([
  'VALIDATION_FAILED',
  'MALFORMED_REQUEST',
  'PAYLOAD_TOO_LARGE',
  'NOT_FOUND',
  'UNAUTHENTICATED',
  'TWO_FACTOR_REQUIRED',
  'FORBIDDEN',
  'CSRF_REJECTED',
  'INVALID_CREDENTIALS',
  'EMAIL_NOT_VERIFIED',
  'TOTP_INVALID',
  'TOKEN_INVALID',
  'CONFLICT',
  'RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const errorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    /** Field path → validation messages. */
    fields: z.record(z.string(), z.array(z.string())).optional(),
    requestId: z.string(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
