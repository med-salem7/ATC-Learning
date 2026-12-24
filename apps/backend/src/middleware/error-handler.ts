import type { ErrorResponse } from '@atc/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/app-error.js';

export const notFoundHandler: RequestHandler = () => {
  throw new AppError(404, 'NOT_FOUND', 'Resource not found.');
};

/** Maps errors raised by Express itself (body parser, URL decoding) to safe responses. */
function fromHttpError(error: unknown): AppError | undefined {
  if (!(error instanceof Error) || !('status' in error)) return undefined;
  if (error.status === 413) {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  }
  if (typeof error.status === 'number' && error.status >= 400 && error.status < 500) {
    return new AppError(400, 'MALFORMED_REQUEST', 'The request could not be read.');
  }
  return undefined;
}

// Express recognises error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const known = error instanceof AppError ? error : fromHttpError(error);
  if (!known) req.log.error({ err: error }, 'Unhandled error');

  if (known?.retryAfterSeconds) res.setHeader('Retry-After', known.retryAfterSeconds);
  const { status, code, message, fields } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
  const body: ErrorResponse = {
    error: {
      code,
      message,
      ...(fields && { fields }),
      requestId: String(res.getHeader('X-Request-Id')),
    },
  };
  res.status(status).json(body);
};
