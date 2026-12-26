import type { LessonSummary } from '@atc/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export type StripState = 'todo' | 'started' | 'done';

/** A flight progress strip: one row of the board, with its state on the holder. */
export function Strip({
  to,
  title,
  detail,
  state,
  children,
}: {
  to: string;
  title: string;
  detail?: ReactNode;
  state: StripState;
  children?: ReactNode;
}) {
  return (
    <li className="strip" data-state={state}>
      <div className="min-w-0 flex-1 px-5 py-3">
        <Link to={to} className="text-lg leading-snug font-semibold hover:underline">
          {/* The whole strip is the target. */}
          <span className="absolute inset-0" aria-hidden="true" />
          {title}
        </Link>
        {detail && <div className="mt-0.5 text-base text-navy-700">{detail}</div>}
      </div>
      {children}
    </li>
  );
}

export const StripCell = ({ width, children }: { width: string; children: ReactNode }) => (
  <div className={`strip-cell last:pb-3 sm:last:pe-5 ${width}`}>{children}</div>
);

export const lessonState = ({ completed, percentRead }: LessonSummary): StripState =>
  completed ? 'done' : percentRead > 0 ? 'started' : 'todo';

export function LessonStrips({
  lessons,
  showSubject = false,
}: {
  lessons: LessonSummary[];
  showSubject?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <ul className="bay">
      {lessons.map((lesson) => {
        const state = lessonState(lesson);
        return (
          <Strip
            key={lesson.slug}
            to={`/lecons/${lesson.slug}`}
            title={lesson.title}
            detail={showSubject && lesson.subjectTitle}
            state={state}
          >
            {lesson.bookmarked && (
              <StripCell width="sm:w-24">{t('lesson.bookmarkedShort')}</StripCell>
            )}
            <StripCell width="sm:w-24">
              {t('lesson.minutes', { count: lesson.estimatedMinutes })}
            </StripCell>
            <StripCell width="sm:w-28">
              {state === 'started'
                ? t('lesson.percentRead', { percent: lesson.percentRead })
                : t(`lesson.state.${state}`)}
            </StripCell>
          </Strip>
        );
      })}
    </ul>
  );
}
