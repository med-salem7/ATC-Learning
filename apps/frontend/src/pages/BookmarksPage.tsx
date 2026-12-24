import { useTranslation } from 'react-i18next';
import { QueryView } from '../components/feedback';
import { PageHeading } from '../components/PageHeading';
import { LessonStrips } from '../components/Strip';
import { useBookmarks } from '../features/learning/queries';

export function BookmarksPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeading title={t('bookmarks.title')} />
      <QueryView query={useBookmarks()}>
        {({ lessons }) =>
          lessons.length > 0 ? (
            <LessonStrips lessons={lessons} showSubject />
          ) : (
            <p>{t('bookmarks.empty')}</p>
          )
        }
      </QueryView>
    </>
  );
}
