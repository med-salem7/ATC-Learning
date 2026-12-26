import type { ProgressResponse } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ButtonLink } from '../components/Button';
import { QueryView } from '../components/feedback';
import { PageHeading } from '../components/PageHeading';
import { ProgressBar } from '../components/ProgressBar';
import { LessonStrips } from '../components/Strip';
import { ActivityChart } from '../features/dashboard/ActivityChart';
import { useProgress } from '../features/learning/queries';
import { SubjectStrips } from '../features/learning/SubjectStrips';
import { AttemptStrips } from '../features/quiz/AttemptStrips';

export function DashboardPage() {
  const { t } = useTranslation();
  const progress = useProgress();
  return (
    <>
      <PageHeading title={t('dashboard.title')} />
      <QueryView query={progress}>{(data) => <Dashboard progress={data} />}</QueryView>
    </>
  );
}

function Dashboard({ progress }: { progress: ProgressResponse }) {
  const { t } = useTranslation();
  const { overall, years, quizzes, recentLessons, recentAttempts, activity } = progress;
  const [params] = useSearchParams();
  const requested = Number(params.get('annee'));
  // The documentation module is not one of the years.
  const lastYear = recentLessons[0]?.yearNumber;
  const year = [requested, lastYear].find((n) => years.some((y) => y.number === n)) ?? 1;
  const next = recentLessons.find((lesson) => !lesson.completed);

  return (
    <div className="space-y-12">
      <section
        aria-label={t('dashboard.overall')}
        className="on-dark grid overflow-hidden rounded-lg bg-navy-900 text-white md:grid-cols-[3fr_2fr]"
      >
        <div className="flex flex-col items-start justify-center gap-4 p-6 md:p-8">
          {next ? (
            <>
              <p>{t('dashboard.continueWith')}</p>
              <p className="font-display text-3xl leading-tight font-semibold text-balance">
                {next.title}
              </p>
              <ButtonLink variant="sign" to={`/lecons/${next.slug}`}>
                {t('dashboard.continue')}
              </ButtonLink>
            </>
          ) : (
            <p className="font-display text-3xl leading-tight font-semibold text-balance">
              {t('dashboard.chooseSubject')}
            </p>
          )}
        </div>
        <div className="space-y-3 bg-navy-800 p-6 md:p-8">
          <p className="font-display text-2xl font-semibold">
            {t('dashboard.completed', { count: overall.completedLessons })}
          </p>
          <ProgressBar
            onDark
            label={t('dashboard.overall')}
            value={overall.completedLessons}
            max={overall.totalLessons}
          />
          <p>
            {t('dashboard.pending', { count: overall.totalLessons - overall.completedLessons })}
          </p>
          <p>
            {quizzes.averagePercent === null
              ? t('dashboard.noQuiz')
              : t('dashboard.quizAverage', {
                  count: quizzes.submittedAttempts,
                  percent: quizzes.averagePercent,
                })}
          </p>
        </div>
      </section>

      <section aria-labelledby="years-title" className="space-y-5">
        <h2 id="years-title" className="text-3xl">
          {t('dashboard.subjects')}
        </h2>
        <nav aria-label={t('dashboard.years')} className="grid gap-3 md:grid-cols-3">
          {years.map(({ number, title, completedLessons, totalLessons }) => (
            <Link
              key={number}
              to={`?annee=${number}`}
              replace
              preventScrollReset
              aria-current={number === year ? 'true' : undefined}
              className="panel relative flex flex-col gap-2 overflow-hidden p-4 pt-5 before:absolute before:inset-x-0 before:top-0 before:h-1 hover:border-aviation-600 current:border-navy-900 current:before:bg-sign"
            >
              <span className="flex-1 font-display text-xl leading-snug font-semibold">
                {title}
              </span>
              <span className="text-base text-navy-700">
                {t('dashboard.lessonsOf', { done: completedLessons, total: totalLessons })}
              </span>
              <ProgressBar value={completedLessons} max={totalLessons} />
            </Link>
          ))}
        </nav>
        <SubjectStrips year={year} />
      </section>

      {recentLessons.length > 0 && (
        <section aria-labelledby="recent-title" className="space-y-5">
          <h2 id="recent-title" className="text-3xl">
            {t('dashboard.recentLessons')}
          </h2>
          <LessonStrips lessons={recentLessons} showSubject />
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="quiz-title" className="space-y-5">
          <h2 id="quiz-title" className="text-3xl">
            {t('dashboard.recentQuizzes')}
          </h2>
          {recentAttempts.length > 0 ? (
            <AttemptStrips attempts={recentAttempts} />
          ) : (
            <p className="text-navy-700">{t('dashboard.noQuizHint')}</p>
          )}
        </section>
        <section aria-labelledby="activity-title" className="space-y-5">
          <h2 id="activity-title" className="text-3xl">
            {t('dashboard.activity')}
          </h2>
          <ActivityChart activity={activity} />
        </section>
      </div>
    </div>
  );
}
