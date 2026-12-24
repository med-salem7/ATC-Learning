import {
  documentPartSchema,
  documentPermissionSchema,
  DOCUMENTATION_MODULE,
  isAiracDate,
  slugSchema,
} from '@atc/shared';
import { z } from 'zod';

const text = z.string().trim().min(1);
const isoDate = z.iso.date();

export const structureSchema = z.strictObject({
  years: z.array(
    z.strictObject({
      number: z.number().int().min(DOCUMENTATION_MODULE).max(3),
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

const url = z.url({ protocol: /^https$/ });
const scope = z.enum(['ICAO', 'NATIONAL', 'OTHER']);

/** `documents.yaml`: what is known about each publication. Leave out whatever nobody checked. */
export const documentsFileSchema = z.array(
  z
    .strictObject({
      key: slugSchema,
      title: text,
      source: text,
      scope,
      part: documentPartSchema,
      publishedOn: isoDate.optional(),
      revision: text.optional(),
      effectiveOn: isoDate.refine(isAiracDate, 'is not an AIRAC date').optional(),
      followsAirac: z.boolean().default(false),
      verifiedOn: isoDate.optional(),
      withdrawnOn: isoDate.optional(),
      url: url.optional(),
      permission: documentPermissionSchema.default('UNKNOWN'),
      /** Letter, licence or page that grants the permission. */
      permissionReference: text.optional(),
    })
    .refine((d) => !d.verifiedOn || d.revision, 'verifiedOn needs the revision that was read')
    .refine(
      (d) => d.permission !== 'REDISTRIBUTE' || d.permissionReference,
      'REDISTRIBUTE needs permissionReference',
    )
    .refine((d) => d.permission === 'UNKNOWN' || d.url, 'a link needs a url'),
);
export type DocumentSource = z.infer<typeof documentsFileSchema>[number];

/** `reviews.yaml`: what qualified reviewers said. Never published to students. */
export const reviewsFileSchema = z.array(
  z
    .strictObject({
      lesson: slugSchema,
      on: isoDate,
      by: text,
      kind: z.enum(['COMPARISON', 'ERROR', 'SUGGESTION', 'VALIDATION']),
      section: text.optional(),
      comment: text,
      comparedWith: text.optional(),
      /** How the compared material was obtained. */
      authorization: text.optional(),
      resolvedOn: isoDate.optional(),
      resolution: text.optional(),
    })
    .refine((r) => !r.comparedWith || r.authorization, 'comparedWith needs authorization')
    .refine((r) => r.kind !== 'COMPARISON' || r.comparedWith, 'COMPARISON needs comparedWith')
    .refine((r) => !r.resolvedOn === !r.resolution, 'resolvedOn and resolution go together'),
);
export type ReviewEntry = z.infer<typeof reviewsFileSchema>[number];

const resourceSchema = z.strictObject({
  citation: text,
  scope,
  kind: z.enum(['REFERENCE', 'FURTHER_READING']).default('REFERENCE'),
  /** Edition actually consulted, with the date. Leave both out when nobody checked. */
  edition: text.optional(),
  verifiedOn: isoDate.optional(),
  url: url.optional(),
});
/** Points to the register, which supplies the source, edition and dates. */
const registeredResourceSchema = z.strictObject({
  document: slugSchema,
  /** Paragraphs used. */
  detail: text.optional(),
  kind: z.enum(['REFERENCE', 'FURTHER_READING']).default('REFERENCE'),
});

export const lessonHeaderSchema = z.strictObject({
  topic: slugSchema,
  title: text,
  position: z.number().int().min(1).default(1),
  minutes: z.number().int().min(5).max(120),
  published: z.boolean().default(true),
  review: z.strictObject({ by: text, on: isoDate }).optional(),
  resources: z.array(z.union([registeredResourceSchema, resourceSchema])).min(1),
});
export const translationHeaderSchema = z.strictObject({ title: text });

const answers = z.array(text).min(1);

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
      correct: answers,
      wrong: answers,
      explanation: text,
      /** Answers in the same order as in French. */
      en: z.strictObject({ text, correct: answers, wrong: answers, explanation: text }).optional(),
    }),
  ),
});
export type QuizFile = z.infer<typeof quizFileSchema>;
