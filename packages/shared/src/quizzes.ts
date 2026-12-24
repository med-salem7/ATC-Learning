import { z } from 'zod';
import { slugSchema } from './catalogue.js';

export const feedbackModeSchema = z.enum(['IMMEDIATE', 'AFTER_SUBMIT']);

export const quizzesResponseSchema = z.object({
  quizzes: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      feedbackMode: feedbackModeSchema,
      questionCount: z.number().int(),
      /** Best submitted score of the current student, in percent. */
      bestPercent: z.number().int().nullable(),
    }),
  ),
});
export type QuizzesResponse = z.infer<typeof quizzesResponseSchema>;

export const startAttemptSchema = z.strictObject({ quizSlug: slugSchema });
export const answerSchema = z.strictObject({
  optionIds: z
    .array(z.uuid())
    .min(1)
    .max(10)
    .refine((ids) => new Set(ids).size === ids.length, 'must be unique'),
});

export const attemptQuestionSchema = z.object({
  id: z.uuid(),
  position: z.number().int(),
  kind: z.enum(['SINGLE', 'MULTIPLE']),
  text: z.string(),
  /** English versions are null when the question exists in French only. */
  textEn: z.string().nullable(),
  requiresVerification: z.boolean(),
  options: z.array(z.object({ id: z.uuid(), text: z.string(), textEn: z.string().nullable() })),
  selectedOptionIds: z.array(z.uuid()),
  /** Absent until the server is allowed to reveal the answer. */
  correction: z
    .object({
      isCorrect: z.boolean(),
      correctOptionIds: z.array(z.uuid()),
      explanation: z.string(),
      explanationEn: z.string().nullable(),
    })
    .optional(),
});
export type AttemptQuestion = z.infer<typeof attemptQuestionSchema>;

export const attemptSummarySchema = z.object({
  id: z.uuid(),
  quizSlug: z.string(),
  quizTitle: z.string(),
  subjectSlug: z.string(),
  yearNumber: z.number().int(),
  status: z.enum(['IN_PROGRESS', 'SUBMITTED']),
  feedbackMode: feedbackModeSchema,
  score: z.number().int().nullable(),
  maxScore: z.number().int(),
  startedAt: z.iso.datetime(),
  submittedAt: z.iso.datetime().nullable(),
});
export type AttemptSummary = z.infer<typeof attemptSummarySchema>;

export const attemptResponseSchema = attemptSummarySchema.extend({
  questions: z.array(attemptQuestionSchema),
});
export type AttemptResponse = z.infer<typeof attemptResponseSchema>;

export const attemptHistoryQuerySchema = z.strictObject({
  quizSlug: slugSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.uuid().optional(),
});
export const attemptHistoryResponseSchema = z.object({
  attempts: z.array(attemptSummarySchema),
  nextCursor: z.uuid().nullable(),
});
export type AttemptHistoryResponse = z.infer<typeof attemptHistoryResponseSchema>;
