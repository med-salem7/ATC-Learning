import type { AttemptResponse } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, ButtonLink } from '../components/Button';
import { ErrorNotice, QueryView } from '../components/feedback';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PageHeading } from '../components/PageHeading';
import { useAttempt, useStartAttempt } from '../features/learning/queries';
import { Question } from '../features/quiz/Question';
import { QuizPlayer } from '../features/quiz/QuizPlayer';
import { useContentLanguage } from '../services/content-language';
import { percentOf } from '../services/format';

export function QuizPage() {
  const { attemptId = '' } = useParams();
  return (
    <QueryView query={useAttempt(attemptId)}>
      {(attempt) =>
        attempt.status === 'SUBMITTED' ? (
          <QuizResult key={attempt.id} attempt={attempt} />
        ) : (
          <OpenQuiz key={attempt.id} attempt={attempt} />
        )
      }
    </QueryView>
  );
}

const hasEnglish = ({ questions }: AttemptResponse) => questions.some((q) => q.textEn !== null);

function OpenQuiz({ attempt }: { attempt: AttemptResponse }) {
  const { language, choose } = useContentLanguage(hasEnglish(attempt));
  return (
    <>
      <SubjectLink attempt={attempt} />
      <PageHeading title={attempt.quizTitle}>
        {hasEnglish(attempt) && <LanguageSwitch language={language} onChange={choose} />}
      </PageHeading>
      <QuizPlayer attempt={attempt} language={language} />
    </>
  );
}

function SubjectLink({ attempt }: { attempt: AttemptResponse }) {
  const { t } = useTranslation();
  return (
    <Link
      to={`/matieres/${attempt.yearNumber}/${attempt.subjectSlug}`}
      className="link mb-4 inline-block"
    >
      {t('lesson.backToSubject')}
    </Link>
  );
}

function QuizResult({ attempt }: { attempt: AttemptResponse }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const start = useStartAttempt();
  const { language, choose } = useContentLanguage(hasEnglish(attempt));
  const score = attempt.score ?? 0;
  return (
    <>
      <SubjectLink attempt={attempt} />
      <PageHeading title={t('quiz.resultTitle', { title: attempt.quizTitle })}>
        <p className="text-2xl font-bold">
          {t('quiz.score', {
            score,
            max: attempt.maxScore,
            percent: percentOf(score, attempt.maxScore),
          })}
        </p>
      </PageHeading>
      <div className="mb-10 flex flex-wrap gap-3">
        <Button
          disabled={start.isPending}
          onClick={() =>
            start.mutate(attempt.quizSlug, {
              onSuccess: ({ id }) => void navigate(`/quiz/${id}`),
            })
          }
        >
          {t('quiz.restart')}
        </Button>
        <ButtonLink variant="secondary" to="/quiz">
          {t('history.title')}
        </ButtonLink>
        {hasEnglish(attempt) && <LanguageSwitch language={language} onChange={choose} />}
      </div>
      {start.error && <ErrorNotice error={start.error} />}
      <h2 className="mb-6 text-2xl">{t('quiz.corrections')}</h2>
      <ol className="space-y-12">
        {attempt.questions.map((question) => (
          <li key={question.id}>
            <Question
              question={question}
              selected={question.selectedOptionIds}
              language={language}
            />
          </li>
        ))}
      </ol>
    </>
  );
}
