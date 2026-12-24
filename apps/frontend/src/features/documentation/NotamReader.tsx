import { useState } from 'react';
import type { ContentLanguage } from '../../services/content-language';
import { Choices } from '../../three/Viewport';
import { NOTAMS } from './notams';
import { ToolFigure } from './ToolFigure';

const TEXT = {
  fr: {
    choose: 'NOTAM simulé',
    simulated: 'Messages simulés pour l’exercice. Ne jamais les utiliser pour préparer un vol.',
  },
  en: {
    choose: 'Simulated NOTAM',
    simulated: 'Messages simulated for the exercise. Never use them to prepare a flight.',
  },
};

export function NotamReader({ language }: { language: ContentLanguage }) {
  const text = TEXT[language];
  const [id, setId] = useState(NOTAMS[0]!.id);
  const [item, setItem] = useState('N');
  const notam = NOTAMS.find((n) => n.id === id)!;
  const line = notam.lines.find((l) => l.item === item) ?? notam.lines[0]!;
  return (
    <ToolFigure language={language} notice={text.simulated}>
      <Choices
        legend={text.choose}
        options={NOTAMS.map((n) => ({ value: n.id, label: n.id }))}
        value={id}
        onChange={(next) => {
          setId(next);
          setItem('N');
        }}
      />
      <ul className="border border-mist-400 font-mono">
        {notam.lines.map((l) => (
          <li key={l.item}>
            <button
              type="button"
              aria-current={l === line ? 'true' : undefined}
              onClick={() => setItem(l.item)}
              className="flex min-h-11 w-full gap-3 px-3 py-2.5 text-start hover:bg-navy-700 current:bg-sign current:font-bold current:text-navy-950"
            >
              {l.item !== 'N' && <span>{l.item})</span>}
              <span className="min-w-0 wrap-anywhere">{l.code}</span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-20 max-w-[72ch]">
        {line.meaning[language]}
      </p>
    </ToolFigure>
  );
}
