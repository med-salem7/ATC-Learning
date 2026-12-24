import { z } from 'zod';
import { lessonSummarySchema, yearSchema } from './catalogue.js';
import { attemptSummarySchema } from './quizzes.js';

export const progressResponseSchema = z.object({
  overall: z.object({
    completedLessons: z.number().int(),
    totalLessons: z.number().int(),
    percent: z.number().int(),
  }),
  years: z.array(yearSchema),
  quizzes: z.object({
    submittedAttempts: z.number().int(),
    /** Mean of submitted scores; null without any. */
    averagePercent: z.number().int().nullable(),
  }),
  recentLessons: z.array(lessonSummarySchema),
  recentAttempts: z.array(attemptSummarySchema),
  /** Days with activity among the last 30, in Tunis local dates. */
  activity: z.array(
    z.object({
      date: z.iso.date(),
      lessonsCompleted: z.number().int(),
      quizzesSubmitted: z.number().int(),
    }),
  ),
});
export type ProgressResponse = z.infer<typeof progressResponseSchema>;
