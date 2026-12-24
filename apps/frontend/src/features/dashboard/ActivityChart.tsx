import type { ProgressResponse } from '@atc/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDay, lastDays } from '../../services/format';

const DAYS = 30;
const HEIGHT = 96;

/** Lessons finished and quizzes submitted per day. The table below holds the same figures. */
export function ActivityChart({ activity }: { activity: ProgressResponse['activity'] }) {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState<string>();
  if (activity.length === 0) return <p className="text-navy-700">{t('dashboard.noActivity')}</p>;

  const byDate = new Map(activity.map((day) => [day.date, day]));
  const days = lastDays(DAYS).map((date) => {
    const { lessonsCompleted = 0, quizzesSubmitted = 0 } = byDate.get(date) ?? {};
    return { date, lessonsCompleted, quizzesSubmitted, total: lessonsCompleted + quizzesSubmitted };
  });
  const highest = Math.max(1, ...days.map((day) => day.total));
  const describe = (day: (typeof days)[number]) =>
    `${formatDay(day.date)} : ${t('dashboard.lessonCount', { count: day.lessonsCompleted })}, ${t('dashboard.quizCount', { count: day.quizzesSubmitted })}`;
  const active = days.find((day) => day.date === hovered);
  const [first, last] = [days[0], days.at(-1)];

  return (
    <div>
      <p className="mb-2 min-h-6 text-sm text-navy-700">
        {active ? describe(active) : t('dashboard.activityHint', { count: highest })}
      </p>
      <div aria-hidden="true" onPointerLeave={() => setHovered(undefined)}>
        <div className="flex items-end border-b border-mist-400" style={{ height: HEIGHT }}>
          {days.map((day) => (
            <div
              key={day.date}
              className="flex h-full flex-1 items-end justify-center px-px hover:bg-mist-200"
              onPointerEnter={() => setHovered(day.date)}
              onPointerDown={() => setHovered(day.date)}
            >
              <div
                className="w-full max-w-6 rounded-t bg-aviation-600"
                style={{ height: `${(day.total / highest) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-sm text-navy-700">
          <span>{first && formatDay(first.date)}</span>
          <span>{last && formatDay(last.date)}</span>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="link cursor-pointer">{t('dashboard.activityTable')}</summary>
        <ul className="mt-2 space-y-1">
          {days
            .filter((day) => day.total > 0)
            .map((day) => (
              <li key={day.date}>{describe(day)}</li>
            ))}
        </ul>
      </details>
    </div>
  );
}
