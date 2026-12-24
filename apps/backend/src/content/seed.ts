import { createHash } from 'node:crypto';
import type { Database } from '../database/client.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { Content, LessonSource, QuizSource } from './load.js';
import type { DocumentSource } from './schema.js';

export const CONTENT_LOCALE = 'fr';
export const ENGLISH = 'en';
const locale = CONTENT_LOCALE;

type Tx = Prisma.TransactionClient;
type Documents = Map<string, { id: string; scope: DocumentSource['scope']; title: string }>;
const day = (value: string | undefined) => (value ? new Date(`${value}T00:00:00Z`) : null);

async function seedStructure(tx: Tx, { structure }: Content): Promise<Map<string, string>> {
  // Moves existing rows below zero, so reordering cannot hit the unique positions. Rows no longer
  // in the files stay there, which hides them from the API.
  for (const table of ['subjects', 'topics', 'lessons']) {
    await tx.$executeRawUnsafe(`
      UPDATE ${table} t SET position = parked.position FROM (
        SELECT id, (SELECT least(0, min(position)) FROM ${table})
          - row_number() OVER (ORDER BY id) AS position
        FROM ${table} WHERE position > 0
      ) parked WHERE parked.id = t.id`);
  }
  const topicIds = new Map<string, string>();
  for (const { number, title, subjects } of structure.years) {
    const year = await tx.year.upsert({ where: { number }, create: { number }, update: {} });
    await tx.yearTranslation.upsert({
      where: { yearId_locale: { yearId: year.id, locale } },
      create: { yearId: year.id, locale, title },
      update: { title },
    });
    for (const [subjectIndex, { slug, title, topics }] of subjects.entries()) {
      const data = { yearId: year.id, position: subjectIndex + 1 };
      const subject = await tx.subject.upsert({
        where: { slug },
        create: { slug, ...data },
        update: data,
      });
      await tx.subjectTranslation.upsert({
        where: { subjectId_locale: { subjectId: subject.id, locale } },
        create: { subjectId: subject.id, locale, title },
        update: { title },
      });
      for (const [topicIndex, topic] of topics.entries()) {
        const values = {
          subjectId: subject.id,
          position: topicIndex + 1,
          origin: topic.proposed ? ('PROPOSED' as const) : ('SPECIFIED' as const),
        };
        const { id } = await tx.topic.upsert({
          where: { slug: topic.slug },
          create: { slug: topic.slug, ...values },
          update: values,
        });
        await tx.topicTranslation.upsert({
          where: { topicId_locale: { topicId: id, locale } },
          create: { topicId: id, locale, title: topic.title },
          update: { title: topic.title },
        });
        topicIds.set(topic.slug, id);
      }
    }
  }
  return topicIds;
}

async function seedDocuments(tx: Tx, { documents }: Content): Promise<Documents> {
  const ids: Documents = new Map();
  for (const [index, { key, ...document }] of documents.entries()) {
    const values = {
      position: index + 1,
      title: document.title,
      source: document.source,
      scope: document.scope,
      part: document.part,
      publishedOn: day(document.publishedOn),
      revision: document.revision ?? null,
      effectiveOn: day(document.effectiveOn),
      followsAirac: document.followsAirac,
      verifiedOn: day(document.verifiedOn),
      withdrawnOn: day(document.withdrawnOn),
      url: document.url ?? null,
      permission: document.permission,
      permissionReference: document.permissionReference ?? null,
    };
    const { id } = await tx.referenceDocument.upsert({
      where: { key },
      create: { key, ...values },
      update: values,
    });
    ids.set(key, { id, scope: document.scope, title: document.title });
  }
  await tx.referenceDocument.deleteMany({ where: { key: { notIn: [...ids.keys()] } } });
  return ids;
}

async function seedLesson(
  tx: Tx,
  topicId: string,
  lesson: LessonSource,
  documents: Documents,
): Promise<void> {
  const data = {
    topicId,
    position: lesson.position,
    estimatedMinutes: lesson.minutes,
    published: lesson.published,
    reviewStatus: lesson.review ? ('EXPERT_REVIEWED' as const) : ('DRAFT_UNREVIEWED' as const),
    reviewedBy: lesson.review?.by ?? null,
    reviewedOn: day(lesson.review?.on),
  };
  const { id: lessonId } = await tx.lesson.upsert({
    where: { slug: lesson.slug },
    create: { slug: lesson.slug, ...data },
    update: data,
  });
  // Nothing refers to translations, sections or resources by id, so they are simply replaced.
  await tx.lessonTranslation.deleteMany({ where: { lessonId } });
  await tx.lessonSection.deleteMany({ where: { lessonId } });
  for (const { language, title, sections } of [
    { language: locale, ...lesson },
    ...(lesson.english ? [{ language: ENGLISH, ...lesson.english }] : []),
  ]) {
    await tx.lessonTranslation.create({ data: { lessonId, locale: language, title } });
    await tx.lessonSection.createMany({
      data: sections.map(({ body, ...section }, index) => ({
        lessonId,
        locale: language,
        position: index + 1,
        bodyMarkdown: body,
        ...section,
      })),
    });
  }
  await tx.learningResource.deleteMany({ where: { lessonId } });
  await tx.learningResource.createMany({
    data: lesson.resources.map((resource, index) => {
      const common = { lessonId, position: index + 1 };
      if (!('document' in resource)) {
        const { verifiedOn, ...rest } = resource;
        return { ...common, ...rest, verifiedOn: day(verifiedOn) };
      }
      const { id, scope, title } = documents.get(resource.document)!;
      const citation = [title, resource.detail].filter(Boolean).join(', ');
      return { ...common, documentId: id, scope, citation, kind: resource.kind };
    }),
  });
}

async function seedQuiz(tx: Tx, quiz: QuizSource): Promise<void> {
  const subject = await tx.subject.findUniqueOrThrow({ where: { slug: quiz.subject } });
  const data = {
    subjectId: subject.id,
    feedbackMode: quiz.feedback,
    questionCount: quiz.draw,
    published: true,
  };
  const { id: quizId } = await tx.quiz.upsert({
    where: { slug: quiz.slug },
    create: { slug: quiz.slug, ...data },
    update: data,
  });
  await tx.quizTranslation.upsert({
    where: { quizId_locale: { quizId, locale } },
    create: { quizId, locale, title: quiz.title },
    update: { title: quiz.title },
  });

  const activeIds: string[] = [];
  for (const { key, ...question } of quiz.questions) {
    const contentKey = `${quiz.slug}/${key}`;
    const contentHash = createHash('sha256').update(JSON.stringify(question)).digest('hex');
    const latest = await tx.quizQuestion.findFirst({
      where: { contentKey },
      orderBy: { revision: 'desc' },
    });
    if (latest?.contentHash === contentHash) {
      activeIds.push(latest.id);
      continue;
    }
    const { en } = question;
    const options = [
      ...question.correct.map((text, i) => ({ text, textEn: en?.correct[i], isCorrect: true })),
      ...question.wrong.map((text, i) => ({ text, textEn: en?.wrong[i], isCorrect: false })),
    ];
    const created = await tx.quizQuestion.create({
      data: {
        quizId,
        contentKey,
        contentHash,
        revision: (latest?.revision ?? 0) + 1,
        kind: question.correct.length > 1 ? 'MULTIPLE' : 'SINGLE',
        requiresVerification: question.verify,
        translations: {
          create: [
            { locale, text: question.text, explanation: question.explanation },
            ...(en ? [{ locale: ENGLISH, text: en.text, explanation: en.explanation }] : []),
          ],
        },
        options: {
          create: options.map(({ text, textEn, isCorrect }, index) => ({
            position: index + 1,
            isCorrect,
            translations: {
              create: [{ locale, text }, ...(textEn ? [{ locale: ENGLISH, text: textEn }] : [])],
            },
          })),
        },
      },
    });
    activeIds.push(created.id);
  }
  await tx.quizQuestion.updateMany({ where: { quizId }, data: { active: false } });
  await tx.quizQuestion.updateMany({ where: { id: { in: activeIds } }, data: { active: true } });
}

/**
 * Brings the database in line with the content files. Safe to repeat. Removed lessons and quizzes
 * are unpublished, never deleted, because students' records refer to them.
 */
export async function seedContent(db: Database, content: Content): Promise<void> {
  await db.$transaction(
    async (tx) => {
      // Two deployments must not seed at the same time.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(4207001)`;
      const topicIds = await seedStructure(tx, content);
      const documents = await seedDocuments(tx, content);
      for (const lesson of content.lessons) {
        await seedLesson(tx, topicIds.get(lesson.topic)!, lesson, documents);
      }
      await tx.lesson.updateMany({
        where: { slug: { notIn: content.lessons.map((l) => l.slug) } },
        data: { published: false },
      });
      for (const quiz of content.quizzes) await seedQuiz(tx, quiz);
      await tx.quiz.updateMany({
        where: { slug: { notIn: content.quizzes.map((q) => q.slug) } },
        data: { published: false },
      });
    },
    { timeout: 120_000 },
  );
}
