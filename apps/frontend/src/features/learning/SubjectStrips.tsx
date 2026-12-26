import { useTranslation } from 'react-i18next';
import { QueryView } from '../../components/feedback';
import { ProgressBar } from '../../components/ProgressBar';
import { Strip, StripCell } from '../../components/Strip';
import { useSubjects } from './queries';

export function SubjectStrips({ year }: { year: number }) {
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
              <StripCell width="sm:w-60">
                <span className="mb-1.5 block">{t('dashboard.lessonsOf', { done, total })}</span>
                <ProgressBar value={done} max={total} />
              </StripCell>
            </Strip>
          ))}
        </ul>
      )}
    </QueryView>
  );
}
