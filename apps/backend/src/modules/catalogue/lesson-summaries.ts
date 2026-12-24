import type { LessonSummary } from '@atc/shared';
import { CONTENT_LOCALE } from '../../content/seed.js';
import type { Prisma } from '../../generated/prisma/client.js';

const translated = { where: { locale: CONTENT_LOCALE }, select: { title: true } };

/** Everything a summary needs, with only this student's own records. */
export const lessonSummaryInclude = (userId: string) =>
  ({
    translations: translated,
    topic: { include: { subject: { include: { translations: translated, year: true } } } },
    progress: { where: { userId } },
    completions: { where: { userId } },
    bookmarks: { where: { userId } },
  }) satisfies Prisma.LessonInclude;

type LessonRow = Prisma.LessonGetPayload<{ include: ReturnType<typeof lessonSummaryInclude> }>;

/** A missing translation is a content error; the slug keeps the page usable. */
export const titleOf = (row: { slug: string; translations: { title: string }[] }) =>
  row.translations[0]?.title ?? row.slug;

export function toLessonSummary(lesson: LessonRow): LessonSummary {
  return {
    slug: lesson.slug,
    title: titleOf(lesson),
    subjectSlug: lesson.topic.subject.slug,
    subjectTitle: titleOf(lesson.topic.subject),
    yearNumber: lesson.topic.subject.year.number,
    topicSlug: lesson.topic.slug,
    estimatedMinutes: lesson.estimatedMinutes,
    reviewStatus: lesson.reviewStatus,
    percentRead: lesson.progress[0]?.percentRead ?? 0,
    completed: lesson.completions.length > 0,
    bookmarked: lesson.bookmarks.length > 0,
  };
}

/** Syllabus order. */
export const lessonOrder = [
  { topic: { subject: { year: { number: 'asc' } } } },
  { topic: { subject: { position: 'asc' } } },
  { topic: { position: 'asc' } },
  { position: 'asc' },
] satisfies Prisma.LessonOrderByWithRelationInput[];
