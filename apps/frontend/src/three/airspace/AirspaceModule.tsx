import { lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Choices, Viewport } from '../Viewport';
import { type AirspaceClass, CLASSES, PAIRS, SERVICES } from './model';

const Scene = lazy(() => import('./AirspaceScene'));

export function AirspaceModule() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<AirspaceClass>('D');
  const x = (CLASSES.indexOf(selected) - 3) * 2.6;
  return (
    <Viewport
      label={t('viz.airspace.label')}
      notice={t('viz.airspace.notice')}
      views={[
        { label: t('viz.airspace.all'), view: { position: [1.5, 4.5, 15.5], target: [0, 0, 0] } },
        { label: t('viz.airspace.one'), view: { position: [x + 2, 2, 7], target: [x, 0, 0] } },
      ]}
      scene={(props) => <Scene {...props} selected={selected} onSelect={setSelected} />}
      flat={
        <div className="grid h-full grid-cols-7 items-center gap-1 p-4">
          {CLASSES.map((name) => (
            <span
              key={name}
              className={`grid h-1/2 place-items-center text-2xl font-bold ${name === selected ? 'bg-sign text-navy-950' : 'bg-navy-700'}`}
            >
              {name}
            </span>
          ))}
        </div>
      }
    >
      <Choices
        legend={t('viz.airspace.choose')}
        options={CLASSES.map((name) => ({ value: name, label: name }))}
        value={selected}
        onChange={setSelected}
      />
      <div aria-live="polite" className="space-y-2">
        <p className="font-bold">
          {t('viz.airspace.class', { name: selected })}{' '}
          {'ABCDE'.includes(selected)
            ? t('viz.airspace.controlled')
            : t('viz.airspace.uncontrolled')}
        </p>
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
          {PAIRS.map((pair) => (
            <div key={pair} className="contents">
              <dt className="font-bold">{t(`viz.airspace.pair.${pair}`)}</dt>
              <dd>{t(`viz.airspace.service.${SERVICES[selected][pair]}`)}</dd>
            </div>
          ))}
        </dl>
        <p>
          {t(
            `viz.airspace.radio.${selected === 'A' ? 'ifrOnly' : 'BCD'.includes(selected) ? 'all' : 'ifr'}`,
          )}
        </p>
      </div>
      <p className="text-sm">{t('viz.airspace.legend')}</p>
    </Viewport>
  );
}
