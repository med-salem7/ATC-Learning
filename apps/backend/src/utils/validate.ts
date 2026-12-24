import type { z } from 'zod';
import { AppError } from './app-error.js';

/** Validates external input (body, params or query) and returns the parsed value. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    (fields[issue.path.join('.') || '_'] ??= []).push(issue.message);
  }
  throw new AppError(400, 'VALIDATION_FAILED', 'The request is invalid.', fields);
}
