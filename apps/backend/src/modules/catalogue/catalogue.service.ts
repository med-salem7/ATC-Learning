import type {
  DocumentsResponse,
  LessonResponse,
  ReferenceDocument,
  LessonSearchResponse,
  LessonSummary,
  SubjectsResponse,
  YearsResponse,
} from '@atc/shared';
import { DOCUMENTATION_MODULE, documentStatus } from '@atc/shared';
import { CONTENT_LOCALE, ENGLISH } from '../../content/seed.js';
import type { Database } from '../../database/client.js';
import type { ReferenceDocument as DocumentRow } from '../../generated/prisma/client.js';
import { AppError } from '../../utils/app-error.js';
import { lessonOrder, lessonSummaryInclude, titleOf, toLessonSummary } from './lesson-summaries.js';

const locale = CONTENT_LOCALE;
const notFound = () => new AppError(404, 'NOT_FOUND', 'Resource not found.');
const isoDay = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;

function toDocument(row: DocumentRow): ReferenceDocument {
  const verifiedOn = isoDay(row.verifiedOn);
  return {
    key: row.key,
    title: row.title,
    source: row.source,
    scope: row.scope,
    part: row.part,
    publishedOn: isoDay(row.publishedOn),
    revision: row.revision,
    effectiveOn: isoDay(row.effectiveOn),
    verifiedOn,
    // Without a known right to point to it, a document is only named.
    url: row.permission === 'UNKNOWN' ? null : row.url,
    permission: row.permission,
    status: documentStatus(
      { verifiedOn, followsAirac: row.followsAirac, withdrawnOn: isoDay(row.withdrawnOn) },
      new Date().toISOString().slice(0, 10),
    ),
  };
}

export type CatalogueService = ReturnType<typeof createCatalogueService>;

export function createCatalogueService(db: Database) {
  async function publishedLessonId(slug: string): Promise<string> {
    const lesson = await db.lesson.findUnique({ where: { slug, published: true } });
    if (!lesson) throw notFound();
    return lesson.id;
  }

  return {
    async years(userId: string): Promise<YearsResponse> {
      const years = await db.$queryRaw<YearsResponse['years']>`
        SELECT y.number, coalesce(t.title, y.number::text) AS title,
          count(c.lesson_id)::int AS "completedLessons", count(l.id)::int AS "totalLessons"
        FROM years y
        LEFT JOIN year_translations t ON t.year_id = y.id AND t.locale = ${locale}
        LEFT JOIN subjects s ON s.year_id = y.id
        LEFT JOIN topics p ON p.subject_id = s.id
        LEFT JOIN lessons l ON l.topic_id = p.id AND l.published
        LEFT JOIN lesson_completions c ON c.lesson_id = l.id AND c.user_id = ${userId}::uuid
        WHERE y.number <> ${DOCUMENTATION_MODULE}
        GROUP BY y.number, t.title ORDER BY y.number`;
      return { years };
    },

    async subjects(yearNumber: number, userId: string): Promise<SubjectsResponse> {
      const year = await db.year.findUnique({
        where: { number: yearNumber },
        include: {
          subjects: {
            where: { position: { gt: 0 } },
            orderBy: { position: 'asc' },
            include: {
              translations: { where: { locale } },
              topics: {
                where: { position: { gt: 0 } },
                orderBy: { position: 'asc' },
                include: {
                  translations: { where: { locale } },
                  lessons: {
                    where: { published: true },
                    select: { completions: { where: { userId }, select: { lessonId: true } } },
                  },
                },
              },
            },
          },
        },
      });
      if (!year) throw notFound();
      return {
        subjects: year.subjects.map((subject) => {
          const lessons = subject.topics.flatMap((topic) => topic.lessons);
          return {
            slug: subject.slug,
            title: titleOf(subject),
            totalLessons: lessons.length,
            completedLessons: lessons.filter((l) => l.completions.length > 0).length,
            topics: subject.topics.map((topic) => ({
              slug: topic.slug,
              title: titleOf(topic),
              fromSyllabus: topic.origin === 'SPECIFIED',
              lessonCount: topic.lessons.length,
            })),
          };
        }),
      };
    },

    async lessonsOf(subjectSlug: string, userId: string): Promise<LessonSummary[]> {
      const subject = await db.subject.findUnique({ where: { slug: subjectSlug } });
      if (!subject) throw notFound();
      const lessons = await db.lesson.findMany({
        where: { published: true, topic: { subjectId: subject.id } },
        orderBy: lessonOrder,
        include: lessonSummaryInclude(userId),
      });
      return lessons.map(toLessonSummary);
    },

    /** Matches titles, ignoring case and accents. */
    async search(
      query: { search: string; limit: number; cursor?: string | undefined },
      userId: string,
    ): Promise<LessonSearchResponse> {
      const pattern = `%${query.search.replace(/[\\%_]/g, '\\$&')}%`;
      const matches = await db.$queryRaw<{ id: string; slug: string }[]>`
        SELECT l.id, l.slug FROM lessons l
        JOIN lesson_translations t ON t.lesson_id = l.id AND t.locale = ${locale}
        WHERE l.published AND unaccent(t.title) ILIKE unaccent(${pattern})
          AND l.slug > ${query.cursor ?? ''}
        ORDER BY l.slug LIMIT ${query.limit + 1}`;
      const page = matches.slice(0, query.limit);
      const lessons = await db.lesson.findMany({
        where: { id: { in: page.map(({ id }) => id) } },
        orderBy: { slug: 'asc' },
        include: lessonSummaryInclude(userId),
      });
      return {
        lessons: lessons.map(toLessonSummary),
        nextCursor: matches.length > query.limit ? (page.at(-1)?.slug ?? null) : null,
      };
    },

    async lesson(slug: string, userId: string): Promise<LessonResponse> {
      const lesson = await db.lesson.findUnique({
        where: { slug, published: true },
        include: {
          ...lessonSummaryInclude(userId),
          translations: true,
          sections: { orderBy: { position: 'asc' } },
          resources: { orderBy: { position: 'asc' }, include: { document: true } },
        },
      });
      if (!lesson) throw notFound();
      const french = lesson.translations.filter((t) => t.locale === locale);
      const english = new Map(
        lesson.sections.filter((s) => s.locale === ENGLISH).map((s) => [s.position, s]),
      );
      return {
        ...toLessonSummary({ ...lesson, translations: french }),
        titleEn: lesson.translations.find((t) => t.locale === ENGLISH)?.title ?? null,
        reviewedBy: lesson.reviewedBy,
        reviewedOn: isoDay(lesson.reviewedOn),
        lastSectionPosition: lesson.progress[0]?.lastSectionPosition ?? null,
        sections: lesson.sections
          .filter((s) => s.locale === locale)
          .map((s) => {
            const translation = english.get(s.position);
            return {
              position: s.position,
              kind: s.kind,
              title: s.title,
              bodyMarkdown: s.bodyMarkdown,
              requiresVerification: s.requiresVerification,
              visualizationKey: s.visualizationKey,
              english: translation
                ? { title: translation.title, bodyMarkdown: translation.bodyMarkdown }
                : null,
            };
          }),
        resources: lesson.resources.map((r) => ({
          kind: r.kind,
          scope: r.scope,
          citation: r.citation,
          edition: r.edition,
          url: r.url,
          verifiedOn: isoDay(r.verifiedOn),
          document: r.document && toDocument(r.document),
        })),
      };
    },

    async documents(): Promise<DocumentsResponse> {
      const rows = await db.referenceDocument.findMany({ orderBy: { position: 'asc' } });
      return { documents: rows.map(toDocument) };
    },

    async saveProgress(
      slug: string,
      userId: string,
      input: { sectionPosition: number; percentRead: number },
    ): Promise<void> {
      const lessonId = await publishedLessonId(slug);
      const section = await db.lessonSection.findUnique({
        where: {
          lessonId_locale_position: { lessonId, locale, position: input.sectionPosition },
        },
      });
      if (!section) {
        throw new AppError(400, 'VALIDATION_FAILED', 'The request is invalid.', {
          sectionPosition: ['does not exist in this lesson'],
        });
      }
      // Reading an earlier section again must not lower the percentage.
      await db.$executeRaw`
        INSERT INTO user_progress AS p
          (user_id, lesson_id, last_section_position, percent_read, last_accessed_at)
        VALUES (${userId}::uuid, ${lessonId}::uuid, ${input.sectionPosition}, ${input.percentRead}, now())
        ON CONFLICT (user_id, lesson_id) DO UPDATE SET
          last_section_position = excluded.last_section_position,
          percent_read = greatest(p.percent_read, excluded.percent_read),
          last_accessed_at = excluded.last_accessed_at`;
    },

    async setCompleted(slug: string, userId: string, completed: boolean): Promise<void> {
      const lessonId = await publishedLessonId(slug);
      if (completed) {
        await db.lessonCompletion.createMany({ data: { userId, lessonId }, skipDuplicates: true });
      } else {
        await db.lessonCompletion.deleteMany({ where: { userId, lessonId } });
      }
    },

    async setBookmarked(slug: string, userId: string, bookmarked: boolean): Promise<void> {
      const lessonId = await publishedLessonId(slug);
      if (bookmarked) {
        await db.userBookmark.createMany({ data: { userId, lessonId }, skipDuplicates: true });
      } else {
        await db.userBookmark.deleteMany({ where: { userId, lessonId } });
      }
    },

    async bookmarks(userId: string): Promise<LessonSummary[]> {
      const rows = await db.userBookmark.findMany({
        where: { userId, lesson: { published: true } },
        orderBy: { createdAt: 'desc' },
        include: { lesson: { include: lessonSummaryInclude(userId) } },
      });
      return rows.map(({ lesson }) => toLessonSummary(lesson));
    },
  };
}
