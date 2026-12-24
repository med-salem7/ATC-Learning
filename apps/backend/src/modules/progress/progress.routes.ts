import type { ProgressResponse } from '@atc/shared';
import { Router } from 'express';
import type { Database } from '../../database/client.js';
import { authOf } from '../../middleware/auth.js';
import type { CatalogueService } from '../catalogue/catalogue.service.js';
import { lessonSummaryInclude, toLessonSummary } from '../catalogue/lesson-summaries.js';
import type { QuizService } from '../quizzes/quizzes.service.js';

const RECENT = 5;

/** Dashboard figures, all computed from the student's records at request time. */
export function progressRoutes(
  db: Database,
  catalogue: CatalogueService,
  quizzes: QuizService,
): Router {
  const router = Router();

  router.get('/progress', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    const [{ years }, statistics, recent, history, activity] = await Promise.all([
      catalogue.years(userId),
      quizzes.statistics(userId),
      db.userProgress.findMany({
        where: { userId, lesson: { published: true } },
        orderBy: { lastAccessedAt: 'desc' },
        take: RECENT,
        include: { lesson: { include: lessonSummaryInclude(userId) } },
      }),
      quizzes.history({ limit: RECENT }, userId),
      db.$queryRaw<ProgressResponse['activity']>`
        SELECT to_char(day, 'YYYY-MM-DD') AS date,
          sum(lesson)::int AS "lessonsCompleted", sum(quiz)::int AS "quizzesSubmitted"
        FROM (
          SELECT (completed_at AT TIME ZONE 'Africa/Tunis')::date AS day, 1 AS lesson, 0 AS quiz
          FROM lesson_completions WHERE user_id = ${userId}::uuid
          UNION ALL
          SELECT (submitted_at AT TIME ZONE 'Africa/Tunis')::date, 0, 1
          FROM quiz_attempts WHERE user_id = ${userId}::uuid AND status = 'SUBMITTED'
        ) events
        WHERE day > (now() AT TIME ZONE 'Africa/Tunis')::date - 30
        GROUP BY day ORDER BY day`,
    ]);
    const completedLessons = years.reduce((sum, year) => sum + year.completedLessons, 0);
    const totalLessons = years.reduce((sum, year) => sum + year.totalLessons, 0);
    const body: ProgressResponse = {
      overall: {
        completedLessons,
        totalLessons,
        percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
      },
      years,
      quizzes: statistics,
      recentLessons: recent.map(({ lesson }) => toLessonSummary(lesson)),
      recentAttempts: history.attempts,
      activity,
    };
    res.json(body);
  });

  return router;
}
