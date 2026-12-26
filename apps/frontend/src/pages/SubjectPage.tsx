import { DOCUMENTATION_MODULE, type QuizzesResponse } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { ErrorNotice, QueryView } from '../components/feedback';
import { PageHeading } from '../components/PageHeading';
import { LessonStrips } from '../components/Strip';
import {
  useStartAttempt,
  useSubjectLessons,
  useSubjectQuizzes,
  useSubjects,
} from '../features/learning/queries';
import { ApiError } from '../services/api-client';

export function SubjectPage() {
  const { t } = useTranslation();
  const { year = '', slug = '' } = useParams();
  const subjects = useSubjects(Number(year));
  const lessons = useSubjectLessons(slug);
  const quizzes = useSubjectQuizzes(slug);

  return (
    <QueryView query={subjects}>
      {(data) => {
        const subject = data.subjects.find((candidate) => candidate.slug === slug);
        if (!subject) return <ErrorNotice error={new ApiError('NOT_FOUND')} />;
        return (
          <>
            {Number(year) === DOCUMENTATION_MODULE ? (
              <Link to="/documentation-tunisienne" className="link mb-4 inline-block">
                {t('documentation.title')}
              </Link>
            ) : (
              <Link to={`/tableau-de-bord?annee=${year}`} className="link mb-4 inline-block">
                {t(`years.${year as '1' | '2' | '3'}`)}
              </Link>
            )}
            <PageHeading title={subject.title}>
              <p>
                {t('dashboard.lessonsOf', {
                  done: subject.completedLessons,
                  total: subject.totalLessons,
                })}
              </p>
            </PageHeading>
            <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
              <QueryView query={lessons}>
                {({ lessons: all }) => (
                  <div className="space-y-8">
                    {subject.topics.map((topic) => {
                      const own = all.filter((lesson) => lesson.topicSlug === topic.slug);
                      return (
                        <section key={topic.slug} aria-labelledby={topic.slug}>
                          <h2 id={topic.slug} className="mb-2 text-2xl">
                            {topic.title}
                          </h2>
                          {!topic.fromSyllabus && (
                            <p className="mb-2 text-sm text-navy-700">{t('subject.proposed')}</p>
                          )}
                          {own.length > 0 ? (
                            <LessonStrips lessons={own} />
                          ) : (
                            <p className="text-navy-700">{t('subject.noLesson')}</p>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
              </QueryView>
              <aside aria-labelledby="quizzes-title" className="space-y-4">
                <h2 id="quizzes-title" className="text-2xl">
                  {t('subject.quizzes')}
                </h2>
                <QueryView query={quizzes}>
                  {({ quizzes: all }) => (
                    <>
                      {all.map((quiz) => (
                        <QuizCard key={quiz.slug} quiz={quiz} />
                      ))}
                    </>
                  )}
                </QueryView>
              </aside>
            </div>
          </>
        );
      }}
    </QueryView>
  );
}

function QuizCard({ quiz }: { quiz: QuizzesResponse['quizzes'][number] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const start = useStartAttempt();
  return (
    <div className="panel space-y-3 p-5">
      <h3 className="text-xl">{quiz.title}</h3>
      <p>{t('quiz.questionCount', { count: quiz.questionCount })}</p>
      <p className="text-sm text-navy-700">{t(`quiz.mode.${quiz.feedbackMode}`)}</p>
      {quiz.bestPercent !== null && <p>{t('quiz.best', { percent: quiz.bestPercent })}</p>}
      {start.error && <ErrorNotice error={start.error} />}
      <Button
        disabled={start.isPending}
        onClick={() =>
          start.mutate(quiz.slug, { onSuccess: ({ id }) => void navigate(`/quiz/${id}`) })
        }
      >
        {t('quiz.start')}
      </Button>
    </div>
  );
}
