import { useTranslation } from 'react-i18next';
import { ErrorNotice, Loading } from '../components/feedback';
import { LoadMore } from '../components/LoadMore';
import { PageHeading } from '../components/PageHeading';
import { useAttemptHistory } from '../features/learning/queries';
import { AttemptStrips } from '../features/quiz/AttemptStrips';

export function QuizHistoryPage() {
  const { t } = useTranslation();
  const history = useAttemptHistory();
  const attempts = history.data?.pages.flatMap((page) => page.attempts);
  return (
    <>
      <PageHeading title={t('history.title')}>
        <p>{t('history.intro')}</p>
      </PageHeading>
      {history.error && (
        <ErrorNotice error={history.error} onRetry={() => void history.refetch()} />
      )}
      {history.isPending && <Loading />}
      {attempts?.length === 0 && <p>{t('history.empty')}</p>}
      {!!attempts?.length && <AttemptStrips attempts={attempts} />}
      <LoadMore query={history} />
    </>
  );
}
