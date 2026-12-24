import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { ContentLanguage } from '../../services/content-language';
import { Choices } from '../../three/Viewport';
import { ToolFigure } from './ToolFigure';

type Text = Record<ContentLanguage, string>;
export interface ChartItem {
  key: string;
  name: Text;
  meaning: Text;
  /** Centre and radius of the highlight on the drawing. */
  at: [x: number, y: number, r: number];
}

const TEXT = {
  fr: {
    choose: 'Élément de la carte',
    stamp: 'CARTE FICTIVE — EXERCICE',
    notice:
      'Carte fictive, dessinée par ATC-Learning avec des signes de l’Annexe 4. Ce n’est pas une carte officielle. Le cercle jaune est une annotation du cours.',
  },
  en: {
    choose: 'Chart item',
    stamp: 'FICTIONAL CHART — EXERCISE',
    notice:
      'Fictional chart, drawn by ATC-Learning with Annex 4 symbols. It is not an official chart. The yellow circle is a teaching note.',
  },
};

/** Fictional chart whose items are explained one at a time, outside the drawing. */
export function ChartFigure({
  language,
  label,
  items,
  viewBox,
  children,
}: {
  language: ContentLanguage;
  label: Text;
  items: ChartItem[];
  viewBox: [width: number, height: number];
  children: ReactNode;
}) {
  const text = TEXT[language];
  const [key, setKey] = useState(items[0]!.key);
  const item = items.find((i) => i.key === key)!;
  const [x, y, r] = item.at;
  const [width, height] = viewBox;
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On a narrow screen, bring the chosen item into the frame.
    const { current } = frame;
    if (current) current.scrollLeft = (x / width) * current.scrollWidth - current.clientWidth / 2;
  }, [x, width]);
  return (
    <ToolFigure language={language} notice={text.notice}>
      {/* On a phone the chart keeps a readable size and scrolls inside its frame. */}
      <div
        ref={frame}
        className="overflow-x-auto bg-white"
        tabIndex={0}
        role="region"
        aria-label={text.stamp}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={label[language]}
          className="w-full min-w-xl fill-none stroke-navy-900 font-sans [&_text]:fill-navy-900 [&_text]:stroke-none"
        >
          <circle cx={x} cy={y} r={r} className="fill-sign/40 stroke-sign" strokeWidth={4} />
          {children}
          <text x={12} y={height - 12} fontSize={13} fontWeight={700}>
            {text.stamp}
          </text>
          {items.map(({ key: other, at: [cx, cy] }) => (
            // Shortcut for the pointer; the choices below do the same with the keyboard.
            <circle
              key={other}
              cx={cx}
              cy={cy}
              r={16}
              className="cursor-pointer fill-transparent stroke-none"
              onClick={() => setKey(other)}
            />
          ))}
        </svg>
      </div>
      <p role="status" className="min-h-18 max-w-[72ch]">
        <strong className="text-sign">{item.name[language]}</strong> {item.meaning[language]}
      </p>
      <Choices
        legend={text.choose}
        options={items.map((i) => ({ value: i.key, label: i.name[language] }))}
        value={key}
        onChange={setKey}
      />
    </ToolFigure>
  );
}
