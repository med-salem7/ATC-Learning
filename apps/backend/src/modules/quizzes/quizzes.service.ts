import { randomInt } from 'node:crypto';
import type {
  AttemptHistoryResponse,
  AttemptQuestion,
  AttemptResponse,
  AttemptSummary,
  QuizzesResponse,
} from '@atc/shared';
import { CONTENT_LOCALE, ENGLISH } from '../../content/seed.js';
import type { Database } from '../../database/client.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { RateLimiter } from '../../services/rate-limiter.js';
import { AppError } from '../../utils/app-error.js';
import { titleOf } from '../catalogue/lesson-summaries.js';

const locale = CONTENT_LOCALE;
type Tx = Prisma.TransactionClient;

const notFound = () => new AppError(404, 'NOT_FOUND', 'Resource not found.');
const conflict = (message: string) => new AppError(409, 'CONFLICT', message);

const summaryInclude = {
  quiz: {
    include: {
      translations: { where: { locale } },
      subject: { select: { slug: true, year: { select: { number: true } } } },
    },
  },
} satisfies Prisma.QuizAttemptInclude;

const attemptInclude = {
  ...summaryInclude,
  questions: {
    orderBy: { position: 'asc' },
    include: {
      answers: true,
      question: {
        include: {
          translations: true,
          options: { include: { translations: true } },
        },
      },
    },
  },
} satisfies Prisma.QuizAttemptInclude;

type AttemptRow = Prisma.QuizAttemptGetPayload<{ include: typeof attemptInclude }>;

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export const toAttemptSummary = (
  attempt: Prisma.QuizAttemptGetPayload<{ include: typeof summaryInclude }>,
): AttemptSummary => ({
  id: attempt.id,
  quizSlug: attempt.quiz.slug,
  quizTitle: titleOf(attempt.quiz),
  subjectSlug: attempt.quiz.subject.slug,
  yearNumber: attempt.quiz.subject.year.number,
  status: attempt.status,
  feedbackMode: attempt.feedbackMode,
  score: attempt.score,
  maxScore: attempt.maxScore,
  startedAt: attempt.startedAt.toISOString(),
  submittedAt: attempt.submittedAt?.toISOString() ?? null,
});

const inLanguage = <T extends { locale: string }>(
  translations: T[] | undefined,
  language: string,
) => translations?.find((translation) => translation.locale === language);

/** The only place that decides whether an answer may be revealed. */
function toAttemptQuestion(attempt: AttemptRow, row: AttemptRow['questions'][number]) {
  const { question } = row;
  const french = inLanguage(question.translations, locale);
  const english = inLanguage(question.translations, ENGLISH);
  const optionsById = new Map(question.options.map((option) => [option.id, option]));
  const revealed =
    attempt.status === 'SUBMITTED' ||
    (attempt.feedbackMode === 'IMMEDIATE' && row.answeredAt !== null);
  const result: AttemptQuestion = {
    id: row.id,
    position: row.position,
    kind: question.kind,
    text: french?.text ?? '',
    textEn: english?.text ?? null,
    requiresVerification: question.requiresVerification,
    options: row.optionOrder.map((id) => {
      const translations = optionsById.get(id)?.translations;
      return {
        id,
        text: inLanguage(translations, locale)?.text ?? '',
        textEn: inLanguage(translations, ENGLISH)?.text ?? null,
      };
    }),
    selectedOptionIds: row.answers.map((answer) => answer.optionId),
  };
  if (revealed) {
    result.correction = {
      isCorrect: row.isCorrect ?? false,
      correctOptionIds: question.options.filter((o) => o.isCorrect).map((o) => o.id),
      explanation: french?.explanation ?? '',
      explanationEn: english?.explanation ?? null,
    };
  }
  return result;
}

const toAttemptResponse = (attempt: AttemptRow): AttemptResponse => ({
  ...toAttemptSummary(attempt),
  questions: attempt.questions.map((row) => toAttemptQuestion(attempt, row)),
});

export type QuizService = ReturnType<typeof createQuizService>;

export function createQuizService(db: Database, limiter: RateLimiter) {
  /** Ownership is part of the query, so another student's attempt simply does not exist. */
  async function ownAttempt(client: Tx, id: string, userId: string): Promise<AttemptRow> {
    const attempt = await client.quizAttempt.findUnique({
      where: { id, userId },
      include: attemptInclude,
    });
    if (!attempt) throw notFound();
    return attempt;
  }

  /** Serialises answers and submission of one attempt. */
  async function lockOpenAttempt(tx: Tx, id: string, userId: string): Promise<AttemptRow> {
    await tx.$queryRaw`
      SELECT id FROM quiz_attempts WHERE id = ${id}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    const attempt = await ownAttempt(tx, id, userId);
    if (attempt.status !== 'IN_PROGRESS') throw conflict('The attempt is already submitted.');
    return attempt;
  }

  return {
    async quizzesOf(subjectSlug: string, userId: string): Promise<QuizzesResponse> {
      const subject = await db.subject.findUnique({
        where: { slug: subjectSlug },
        include: {
          quizzes: {
            where: { published: true },
            orderBy: { slug: 'asc' },
            include: {
              translations: { where: { locale } },
              attempts: { where: { userId, status: 'SUBMITTED' } },
            },
          },
        },
      });
      if (!subject) throw notFound();
      return {
        quizzes: subject.quizzes.map((quiz) => ({
          slug: quiz.slug,
          title: titleOf(quiz),
          feedbackMode: quiz.feedbackMode,
          questionCount: quiz.questionCount,
          bestPercent: quiz.attempts.length
            ? Math.max(...quiz.attempts.map((a) => Math.round(((a.score ?? 0) / a.maxScore) * 100)))
            : null,
        })),
      };
    },

    /** Starts an attempt, or returns the one already in progress. */
    async start(
      quizSlug: string,
      userId: string,
    ): Promise<{ created: boolean; attempt: AttemptResponse }> {
      const quiz = await db.quiz.findUnique({ where: { slug: quizSlug, published: true } });
      if (!quiz) throw notFound();
      const findOpen = () =>
        db.quizAttempt.findFirst({
          where: { quizId: quiz.id, userId, status: 'IN_PROGRESS' },
          include: attemptInclude,
        });

      const open = await findOpen();
      if (open) return { created: false, attempt: toAttemptResponse(open) };

      // Attempts are kept as history, so a script could otherwise fill the database.
      await limiter.consume('quiz-start:user', userId);
      const questions = await db.quizQuestion.findMany({
        where: { quizId: quiz.id, active: true },
        select: { id: true, options: { select: { id: true } } },
      });
      const drawn = shuffled(questions).slice(0, quiz.questionCount);
      try {
        const attempt = await db.quizAttempt.create({
          data: {
            userId,
            quizId: quiz.id,
            feedbackMode: quiz.feedbackMode,
            maxScore: drawn.length,
            questions: {
              create: drawn.map(({ id, options }, index) => ({
                questionId: id,
                position: index + 1,
                optionOrder: shuffled(options.map((option) => option.id)),
              })),
            },
          },
          include: attemptInclude,
        });
        return { created: true, attempt: toAttemptResponse(attempt) };
      } catch (error) {
        // A simultaneous request created it first (partial unique index).
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const winner = await findOpen();
          if (winner) return { created: false, attempt: toAttemptResponse(winner) };
        }
        throw error;
      }
    },

    async answer(
      attemptId: string,
      attemptQuestionId: string,
      optionIds: string[],
      userId: string,
    ): Promise<AttemptQuestion> {
      return db.$transaction(async (tx) => {
        const attempt = await lockOpenAttempt(tx, attemptId, userId);
        const row = attempt.questions.find(({ id }) => id === attemptQuestionId);
        if (!row) throw notFound();
        if (attempt.feedbackMode === 'IMMEDIATE' && row.answeredAt) {
          throw conflict('The question is already answered.');
        }
        const { kind, options } = row.question;
        if (
          (kind === 'SINGLE' && optionIds.length !== 1) ||
          !optionIds.every((id) => options.some((option) => option.id === id))
        ) {
          throw new AppError(400, 'VALIDATION_FAILED', 'The request is invalid.', {
            optionIds: ['do not match the question'],
          });
        }
        const correct = options.filter((option) => option.isCorrect).map((option) => option.id);
        const isCorrect =
          correct.length === optionIds.length && correct.every((id) => optionIds.includes(id));

        await tx.quizAnswer.deleteMany({ where: { attemptQuestionId } });
        await tx.quizAnswer.createMany({
          data: optionIds.map((optionId) => ({ attemptQuestionId, optionId })),
        });
        await tx.quizAttemptQuestion.update({
          where: { id: attemptQuestionId },
          data: { answeredAt: new Date(), isCorrect },
        });
        const updated = await ownAttempt(tx, attemptId, userId);
        return toAttemptQuestion(
          updated,
          updated.questions.find(({ id }) => id === row.id)!,
        );
      });
    },

    /** Unanswered questions count as wrong. */
    async submit(attemptId: string, userId: string): Promise<AttemptResponse> {
      return db.$transaction(async (tx) => {
        const attempt = await lockOpenAttempt(tx, attemptId, userId);
        const score = attempt.questions.filter((question) => question.isCorrect).length;
        await tx.quizAttempt.update({
          where: { id: attempt.id },
          data: { status: 'SUBMITTED', score, submittedAt: new Date() },
        });
        return toAttemptResponse(await ownAttempt(tx, attemptId, userId));
      });
    },

    attempt: async (attemptId: string, userId: string): Promise<AttemptResponse> =>
      toAttemptResponse(await ownAttempt(db, attemptId, userId)),

    async history(
      query: { quizSlug?: string | undefined; limit: number; cursor?: string | undefined },
      userId: string,
    ): Promise<AttemptHistoryResponse> {
      if (query.cursor) await ownAttempt(db, query.cursor, userId);
      const rows = await db.quizAttempt.findMany({
        where: { userId, ...(query.quizSlug && { quiz: { slug: query.quizSlug } }) },
        orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
        ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
        include: summaryInclude,
      });
      const page = rows.slice(0, query.limit);
      return {
        attempts: page.map(toAttemptSummary),
        nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
      };
    },

    async statistics(userId: string) {
      const [totals] = await db.$queryRaw<{ submitted: number; average: number | null }[]>`
        SELECT count(*)::int AS submitted,
          round(avg(score * 100.0 / nullif(max_score, 0)))::int AS average
        FROM quiz_attempts WHERE user_id = ${userId}::uuid AND status = 'SUBMITTED'`;
      return {
        submittedAttempts: totals?.submitted ?? 0,
        averagePercent: totals?.average ?? null,
      };
    },
  };
}
