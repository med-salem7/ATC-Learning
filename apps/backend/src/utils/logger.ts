import { pino, stdSerializers, type DestinationStream, type Logger } from 'pino';

/**
 * Prisma messages can embed query arguments (emails, hashes), so only the error
 * class and code are logged for them.
 */
function serializeError(error: unknown): unknown {
  if (!(error instanceof Error)) return { type: typeof error };
  if (error.name.startsWith('PrismaClient')) {
    return { type: error.name, code: 'code' in error ? error.code : undefined };
  }
  return stdSerializers.err(error);
}

export function createLogger(level: string, destination?: DestinationStream): Logger {
  return pino(
    {
      level,
      serializers: { err: serializeError },
      hooks: {
        // Without an explicit message pino copies error.message into `msg`, bypassing serializeError.
        logMethod(args, method) {
          const [first, message] = args as unknown[];
          const error = first instanceof Error ? first : (first as { err?: unknown } | null)?.err;
          if (error instanceof Error && typeof message !== 'string') {
            const context = first instanceof Error ? { err: first } : first;
            method.apply(this, [context, 'Error'] as unknown as typeof args);
            return;
          }
          method.apply(this, args);
        },
      },
      // Second line of defence: callers must not log these in the first place.
      // Nested `code` is kept: it is the diagnostic code of errors.
      redact: {
        paths: [
          'code',
          'body.code',
          ...['password', 'token', 'secret', 'email', 'cookie', 'authorization'].flatMap((key) => [
            key,
            `*.${key}`,
          ]),
        ],
        censor: '[REDACTED]',
      },
    },
    destination,
  );
}
