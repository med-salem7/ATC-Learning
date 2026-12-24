import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { positionAt } from '../keyframes';
import { type Clock, useClock, usePlayback } from '../playback';
import { Choices, Viewport } from '../Viewport';
import { DURATION, PATH, type Phase, phaseAt, PHASES, STARTS } from './model';

const Scene = lazy(() => import('./PhasesScene'));

export function PhasesModule() {
  const { t } = useTranslation();
  const playback = usePlayback(DURATION);
  const { clock, setPlaying } = playback;
  const phase = phaseAt(useClock(clock, 0.25));
  const names = Object.fromEntries(
    PHASES.map((name) => [name, t(`viz.phases.name.${name}`)]),
  ) as Record<Phase, string>;
  return (
    <Viewport
      label={t('viz.phases.label')}
      notice={t('viz.phases.notice')}
      playback={playback}
      timeLabel={t('viz.phases.time')}
      views={[
        { label: t('viz.view.angle'), view: { position: [-4, 7, 23], target: [0, 1.5, 0] } },
        { label: t('viz.view.side'), view: { position: [0, 2, 24], target: [0, 2, 0] } },
      ]}
      scene={(props) => <Scene {...props} clock={clock} phase={phase} names={names} />}
      flat={<FlatPhases clock={clock} />}
    >
      <Choices
        legend={t('viz.phases.choose')}
        options={PHASES.map((value) => ({ value, label: names[value] }))}
        value={phase}
        onChange={(next) => {
          setPlaying(false);
          clock.set(STARTS[next] + 1);
        }}
      />
      <p className="min-h-12 max-w-[72ch]">{t(`viz.phases.text.${phase}`)}</p>
    </Viewport>
  );
}

function FlatPhases({ clock }: { clock: Clock }) {
  const [x, y] = positionAt(PATH, useClock(clock, 0.1));
  return (
    <svg viewBox="-14 -7 28 9" className="h-full w-full">
      <path d="M-14 0.2H14" className="stroke-navy-500" strokeWidth="0.1" />
      <path d="M-13 0.2h4M9 0.2h4" className="stroke-white" strokeWidth="0.25" />
      <path
        d={`M${PATH.map(([, px, py]) => `${px} ${-py}`).join('L')}`}
        className="fill-none stroke-mist-400"
        strokeWidth="0.08"
      />
      <circle cx={x} cy={-y} r="0.3" className="fill-sign" />
    </svg>
  );
}
