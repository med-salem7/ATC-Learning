import type { AttemptSummary } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Strip, StripCell } from '../../components/Strip';
import { formatDate, percentOf } from '../../services/format';

export function AttemptStrips({ attempts }: { attempts: AttemptSummary[] }) {
  const { t } = useTranslation();
  return (
    <ul className="bay">
      {attempts.map((attempt) => (
        <Strip
          key={attempt.id}
          to={`/quiz/${attempt.id}`}
          title={attempt.quizTitle}
          detail={formatDate(attempt.submittedAt ?? attempt.startedAt)}
          state={attempt.status === 'SUBMITTED' ? 'done' : 'started'}
        >
          <StripCell width="sm:w-44">
            {attempt.score === null
              ? t('quiz.inProgress')
              : t('quiz.scoreShort', {
                  score: attempt.score,
                  max: attempt.maxScore,
                  percent: percentOf(attempt.score, attempt.maxScore),
                })}
          </StripCell>
        </Strip>
      ))}
    </ul>
  );
}
