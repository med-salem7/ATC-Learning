import { addDays, airacDate } from '@atc/shared';
import { useState } from 'react';
import type { ContentLanguage } from '../../services/content-language';
import { lastDays } from '../../services/format';
import { controlClass } from '../../three/Viewport';
import { ToolFigure } from './ToolFigure';

const TEXT = {
  fr: {
    title: (date: string) => `Changement prévu le ${date}`,
    previous: 'Date précédente',
    next: 'Date suivante',
    today: 'Aujourd’hui',
    day: (offset: number) =>
      offset === 0 ? 'Jour J' : `J ${offset < 0 ? '−' : '+'} ${Math.abs(offset)}`,
    past: 'passé',
    notice:
      'Dates calculées tous les 28 jours à partir du 8 novembre 2018, cité par l’Annexe 15. Le tableau publié par chaque État fait foi.',
    events: {
      '-56': 'Pour un changement majeur, information reçue (recommandation).',
      '-42': 'Dernier jour pour la distribution par l’AIS.',
      '-28': 'Dernier jour pour la réception par les usagers.',
      '0': 'Date AIRAC : le changement entre en vigueur.',
      '14': 'Fin des 14 jours du NOTAM déclencheur.',
      '28': 'Date AIRAC suivante : l’information peut changer de nouveau.',
    },
  },
  en: {
    title: (date: string) => `Change planned for ${date}`,
    previous: 'Previous date',
    next: 'Next date',
    today: 'Today',
    day: (offset: number) =>
      offset === 0 ? 'D-day' : `D ${offset < 0 ? '−' : '+'} ${Math.abs(offset)}`,
    past: 'past',
    notice:
      'Dates calculated every 28 days from 8 November 2018, given by Annex 15. The table published by each State prevails.',
    events: {
      '-56': 'For a major change, information received (recommendation).',
      '-42': 'Last day for distribution by the AIS.',
      '-28': 'Last day for reception by users.',
      '0': 'AIRAC date: the change takes effect.',
      '14': 'End of the 14 days of the Trigger NOTAM.',
      '28': 'Next AIRAC date: the information may change again.',
    },
  },
};
const OFFSETS = [-56, -42, -28, 0, 14, 28] as const;
/** Place on the bar, which goes from D − 56 to D + 28. */
const place = (offset: number) => `${((offset + 56) / 84) * 100}%`;

export function AiracCalendar({ language }: { language: ContentLanguage }) {
  const text = TEXT[language];
  const [today] = useState(() => lastDays(1)[0]!);
  const [cycle, setCycle] = useState(2);
  const effective = airacDate(today, cycle);
  const format = (day: string) =>
    new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
  const todayOffset = (Date.parse(today) - Date.parse(effective)) / 86_400_000;

  return (
    <ToolFigure language={language} notice={text.notice}>
      <p role="status" className="text-xl font-bold">
        {text.title(format(effective))}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={controlClass} onClick={() => setCycle(cycle - 1)}>
          {text.previous}
        </button>
        <button type="button" className={controlClass} onClick={() => setCycle(cycle + 1)}>
          {text.next}
        </button>
      </div>
      {/* The list below says the same in words. */}
      <div aria-hidden="true" className="relative mx-3 h-12 text-sm">
        <div className="absolute inset-x-0 top-8 h-1 bg-mist-400" />
        {OFFSETS.map((offset) => (
          <span
            key={offset}
            style={{ insetInlineStart: place(offset) }}
            className={`absolute top-6.5 -ms-2 size-4 rounded-full border-2 border-white ${offset === 0 ? 'bg-sign' : 'bg-navy-900'}`}
          />
        ))}
        {todayOffset >= -56 && todayOffset <= 28 && (
          <span
            style={{ insetInlineStart: place(todayOffset) }}
            className="absolute top-0 h-12 border-s-2 border-sign"
          >
            <span
              className={`absolute top-0 whitespace-nowrap px-1.5 ${todayOffset > -14 ? 'end-0' : 'start-0'}`}
            >
              {text.today}
            </span>
          </span>
        )}
      </div>
      <ol>
        {OFFSETS.map((offset) => {
          const day = addDays(effective, offset);
          return (
            <li
              key={offset}
              className={`grid gap-x-4 border-t border-navy-500 py-2.5 sm:grid-cols-[4.5rem_13rem_1fr] ${offset === 0 ? 'font-bold' : ''}`}
            >
              <span className={offset === 0 ? 'text-sign' : ''}>{text.day(offset)}</span>
              <span>
                <time dateTime={day}>{format(day)}</time>
                {day < today && <span className="font-normal"> ({text.past})</span>}
              </span>
              <span>{text.events[offset]}</span>
            </li>
          );
        })}
      </ol>
    </ToolFigure>
  );
}
