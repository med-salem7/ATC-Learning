import type { ProgressResponse } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ButtonLink } from '../components/Button';
import { QueryView } from '../components/feedback';
import { PageHeading } from '../components/PageHeading';
import { ProgressBar } from '../components/ProgressBar';
import { LessonStrips, Strip, StripCell } from '../components/Strip';
import { ActivityChart } from '../features/dashboard/ActivityChart';
import { useProgress, useSubjects } from '../features/learning/queries';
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
  const year =
    years.find((y) => y.number === requested)?.number ?? recentLessons[0]?.yearNumber ?? 1;
  const next = recentLessons.find((lesson) => !lesson.completed);

  return (
    <div className="space-y-12">
      <section
        aria-label={t('dashboard.overall')}
        className="on-dark grid gap-8 bg-navy-900 p-6 text-white md:grid-cols-2 md:p-8"
      >
        <div className="space-y-4">
          <p className="text-2xl font-bold">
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
        <div className="space-y-4 md:border-s md:border-navy-700 md:ps-8">
          {next ? (
            <>
              <p>{t('dashboard.continueWith')}</p>
              <p className="text-xl font-bold">{next.title}</p>
              <ButtonLink variant="sign" to={`/lecons/${next.slug}`}>
                {t('dashboard.continue')}
              </ButtonLink>
            </>
          ) : (
            <p>{t('dashboard.chooseSubject')}</p>
          )}
        </div>
      </section>

      <section aria-labelledby="years-title" className="space-y-5">
        <h2 id="years-title" className="text-2xl">
          {t('dashboard.subjects')}
        </h2>
        <nav aria-label={t('dashboard.years')} className="grid gap-2 sm:grid-cols-3">
          {years.map(({ number, title, completedLessons, totalLessons }) => (
            <Link
              key={number}
              to={`?annee=${number}`}
              replace
              preventScrollReset
              aria-current={number === year ? 'true' : undefined}
              className="space-y-2 border-2 border-mist-400 bg-white p-4 hover:border-aviation-600 current:border-navy-900 current:bg-sign"
            >
              <span className="block font-bold">{title}</span>
              <span className="block text-sm">
                {t('dashboard.lessonsOf', { done: completedLessons, total: totalLessons })}
              </span>
            </Link>
          ))}
        </nav>
        <YearSubjects year={year} />
      </section>

      {recentLessons.length > 0 && (
        <section aria-labelledby="recent-title" className="space-y-5">
          <h2 id="recent-title" className="text-2xl">
            {t('dashboard.recentLessons')}
          </h2>
          <LessonStrips lessons={recentLessons} showSubject />
        </section>
      )}

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="quiz-title" className="space-y-5">
          <h2 id="quiz-title" className="text-2xl">
            {t('dashboard.recentQuizzes')}
          </h2>
          {recentAttempts.length > 0 ? (
            <AttemptStrips attempts={recentAttempts} />
          ) : (
            <p className="text-navy-700">{t('dashboard.noQuizHint')}</p>
          )}
        </section>
        <section aria-labelledby="activity-title" className="space-y-5">
          <h2 id="activity-title" className="text-2xl">
            {t('dashboard.activity')}
          </h2>
          <ActivityChart activity={activity} />
        </section>
      </div>
    </div>
  );
}

function YearSubjects({ year }: { year: number }) {
  const { t } = useTranslation();
  return (
    <QueryView query={useSubjects(year)}>
      {({ subjects }) => (
        <ul className="bay">
          {subjects.map(({ slug, title, topics, completedLessons: done, totalLessons: total }) => (
            <Strip
              key={slug}
              to={`/matieres/${year}/${slug}`}
              title={title}
              detail={t('subject.topicCount', { count: topics.length })}
              state={total > 0 && done === total ? 'done' : done > 0 ? 'started' : 'todo'}
            >
              <StripCell width="sm:w-52">{t('dashboard.lessonsOf', { done, total })}</StripCell>
            </Strip>
          ))}
        </ul>
      )}
    </QueryView>
  );
}
