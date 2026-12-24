import { slugSchema } from '@atc/shared';
import { z } from 'zod';

const text = z.string().trim().min(1);
const isoDate = z.iso.date();

export const structureSchema = z.strictObject({
  years: z.array(
    z.strictObject({
      number: z.number().int().min(1).max(3),
      title: text,
      subjects: z.array(
        z.strictObject({
          slug: slugSchema,
          title: text,
          topics: z
            .array(
              z.strictObject({
                slug: slugSchema,
                title: text,
                proposed: z.boolean().default(false),
              }),
            )
            .min(1),
        }),
      ),
    }),
  ),
});
export type Structure = z.infer<typeof structureSchema>;

const resourceSchema = z.strictObject({
  citation: text,
  scope: z.enum(['ICAO', 'NATIONAL', 'OTHER']),
  kind: z.enum(['REFERENCE', 'FURTHER_READING']).default('REFERENCE'),
  /** Edition actually consulted, with the date. Leave both out when nobody checked. */
  edition: text.optional(),
  verifiedOn: isoDate.optional(),
  url: z.url({ protocol: /^https$/ }).optional(),
});

export const lessonHeaderSchema = z.strictObject({
  topic: slugSchema,
  title: text,
  position: z.number().int().min(1).default(1),
  minutes: z.number().int().min(5).max(120),
  published: z.boolean().default(true),
  review: z.strictObject({ by: text, on: isoDate }).optional(),
  resources: z.array(resourceSchema).min(1),
});

export const quizFileSchema = z.strictObject({
  subject: slugSchema,
  title: text,
  feedback: z.enum(['IMMEDIATE', 'AFTER_SUBMIT']),
  draw: z.number().int().min(1),
  questions: z.array(
    z.strictObject({
      key: slugSchema,
      text,
      /** Regulatory content not yet confirmed by a qualified person. */
      verify: z.boolean().default(false),
      correct: z.array(text).min(1),
      wrong: z.array(text).min(1),
      explanation: text,
    }),
  ),
});
export type QuizFile = z.infer<typeof quizFileSchema>;
