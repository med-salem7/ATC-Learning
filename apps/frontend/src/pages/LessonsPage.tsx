import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ErrorNotice, Loading } from '../components/feedback';
import { LoadMore } from '../components/LoadMore';
import { PageHeading } from '../components/PageHeading';
import { LessonStrips } from '../components/Strip';
import { useLessonSearch } from '../features/learning/queries';

export function LessonsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const search = (params.get('recherche') ?? '').slice(0, 100);
  const [text, setText] = useState(search);
  const query = useLessonSearch(search);
  const lessons = query.data?.pages.flatMap((page) => page.lessons);

  // The address follows the text, so a search can be shared or reopened.
  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === search) return;
    const timer = setTimeout(
      () => setParams(trimmed ? { recherche: trimmed } : {}, { replace: true }),
      300,
    );
    return () => clearTimeout(timer);
  }, [text, search, setParams]);

  return (
    <>
      <PageHeading title={t('lessons.title')} />
      <form role="search" className="mb-6 max-w-xl" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="lesson-search" className="mb-1.5 block font-bold">
          {t('lessons.search')}
        </label>
        <input
          id="lesson-search"
          type="search"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-11 w-full border-2 border-navy-500 bg-white px-3 py-2"
        />
      </form>
      {query.error && <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />}
      {query.isPending && <Loading />}
      {lessons && (
        <>
          <p role="status" className="mb-4 text-navy-700">
            {lessons.length === 0
              ? t('lessons.none')
              : query.hasNextPage
                ? t('lessons.firstCount', { count: lessons.length })
                : t('lessons.count', { count: lessons.length })}
          </p>
          {lessons.length > 0 && <LessonStrips lessons={lessons} showSubject />}
          <LoadMore query={query} />
        </>
      )}
    </>
  );
}
