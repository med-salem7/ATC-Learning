import { z } from 'zod';
import { referenceDocumentSchema } from './documents.js';

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
/** Subjects outside the three years: the Tunisian aeronautical documentation. */
export const DOCUMENTATION_MODULE = 0;
export const yearNumberSchema = z.coerce.number().int().min(DOCUMENTATION_MODULE).max(3);

const completionCountSchema = z.object({
  completedLessons: z.number().int(),
  totalLessons: z.number().int(),
});

export const yearSchema = completionCountSchema.extend({
  number: z.number().int(),
  title: z.string(),
});
export const yearsResponseSchema = z.object({ years: z.array(yearSchema) });
export type YearsResponse = z.infer<typeof yearsResponseSchema>;

export const subjectSummarySchema = completionCountSchema.extend({
  slug: z.string(),
  title: z.string(),
  topics: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      /** False for topics proposed by the authors because the syllabus outline names none. */
      fromSyllabus: z.boolean(),
      lessonCount: z.number().int(),
    }),
  ),
});
export const subjectsResponseSchema = z.object({ subjects: z.array(subjectSummarySchema) });
export type SubjectsResponse = z.infer<typeof subjectsResponseSchema>;

export const reviewStatusSchema = z.enum(['DRAFT_UNREVIEWED', 'EXPERT_REVIEWED']);
export const lessonSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  subjectSlug: z.string(),
  subjectTitle: z.string(),
  yearNumber: z.number().int(),
  topicSlug: z.string(),
  estimatedMinutes: z.number().int(),
  reviewStatus: reviewStatusSchema,
  percentRead: z.number().int(),
  completed: z.boolean(),
  bookmarked: z.boolean(),
});
export type LessonSummary = z.infer<typeof lessonSummarySchema>;

export const lessonListResponseSchema = z.object({ lessons: z.array(lessonSummarySchema) });
export type LessonListResponse = z.infer<typeof lessonListResponseSchema>;

export const lessonSearchQuerySchema = z.strictObject({
  search: z
    .string()
    .max(100)
    // PostgreSQL refuses a null character; no control character is worth searching for.
    .transform((value) => value.replace(/\p{Cc}/gu, ' ').trim())
    .default(''),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  /** Slug of the last lesson received. */
  cursor: slugSchema.optional(),
});
export const lessonSearchResponseSchema = lessonListResponseSchema.extend({
  nextCursor: z.string().nullable(),
});
export type LessonSearchResponse = z.infer<typeof lessonSearchResponseSchema>;

export const sectionKindSchema = z.enum([
  'OBJECTIVES',
  'INTRODUCTION',
  'EXPLANATION',
  'TERMINOLOGY',
  'DIAGRAM',
  'EXAMPLE',
  'SUMMARY',
  'REVISION_QUESTIONS',
]);
/** Interactive modules a lesson section can show (`3d=` or `tool=` in the content files). */
export const visualizationKeySchema = z.enum([
  'airspace',
  'aerodrome',
  'tower',
  'forces',
  'radar-en-route',
  'radar-approach',
  'flight-phases',
  'video-circuit',
  'video-holding',
  'video-vertical',
  'video-wake',
  'video-approach',
  'notam',
  'airac',
  'chart-en-route',
  'chart-aerodrome',
]);
export type VisualizationKey = z.infer<typeof visualizationKeySchema>;
export const lessonResponseSchema = lessonSummarySchema.extend({
  reviewedBy: z.string().nullable(),
  reviewedOn: z.iso.date().nullable(),
  lastSectionPosition: z.number().int().nullable(),
  /** Null when the lesson exists in French only. */
  titleEn: z.string().nullable(),
  sections: z.array(
    z.object({
      position: z.number().int(),
      kind: sectionKindSchema,
      title: z.string(),
      /** Markdown without raw HTML. Render it with a sanitising renderer all the same. */
      bodyMarkdown: z.string(),
      requiresVerification: z.boolean(),
      visualizationKey: z.string().nullable(),
      english: z.object({ title: z.string(), bodyMarkdown: z.string() }).nullable(),
    }),
  ),
  resources: z.array(
    z.object({
      kind: z.enum(['REFERENCE', 'FURTHER_READING']),
      scope: z.enum(['ICAO', 'NATIONAL', 'OTHER']),
      citation: z.string(),
      edition: z.string().nullable(),
      url: z.string().nullable(),
      verifiedOn: z.iso.date().nullable(),
      /** Set when the source is in the document register. */
      document: referenceDocumentSchema.nullable(),
    }),
  ),
});
export type LessonResponse = z.infer<typeof lessonResponseSchema>;

export const updateProgressSchema = z.strictObject({
  sectionPosition: z.number().int().min(1).max(200),
  percentRead: z.number().int().min(0).max(100),
});
