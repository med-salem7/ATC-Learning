import { lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Choices, Viewport } from '../Viewport';
import { forcesIn, SITUATIONS, type Situation } from './model';

const Scene = lazy(() => import('./ForcesScene'));

export function ForcesModule() {
  const { t } = useTranslation();
  const [situation, setSituation] = useState<Situation>('level');
  const forces = forcesIn(situation);
  const names = {
    lift: t('viz.forces.lift'),
    weight: t('viz.forces.weight'),
    thrust: t('viz.forces.thrust'),
    drag: t('viz.forces.drag'),
  };
  return (
    <Viewport
      label={t('viz.forces.label')}
      notice={t('viz.forces.notice')}
      views={[
        { label: t('viz.view.angle'), view: { position: [3.5, 2.2, 7.5], target: [0, 0, 0] } },
        { label: t('viz.view.side'), view: { position: [0, 0.2, 8.5], target: [0, 0, 0] } },
        { label: t('viz.view.behind'), view: { position: [-8.5, 0.8, 0], target: [0, 0, 0] } },
      ]}
      scene={(props) => <Scene {...props} forces={forces} names={names} />}
      flat={<FlatForces forces={forces} names={names} />}
    >
      <Choices
        legend={t('viz.forces.choose')}
        options={SITUATIONS.map((value) => ({ value, label: t(`viz.forces.name.${value}`) }))}
        value={situation}
        onChange={setSituation}
      />
      <p aria-live="polite" className="max-w-[72ch]">
        {t(`viz.forces.text.${situation}`)}
      </p>
    </Viewport>
  );
}

/** Side view, or a view from behind for the turn. */
function FlatForces({
  forces,
  names,
}: {
  forces: ReturnType<typeof forcesIn>;
  names: Record<'lift' | 'weight' | 'thrust' | 'drag', string>;
}) {
  const { lift, weight, thrust, drag, climb, bank } = forces;
  const attitude = bank || -climb;
  const arrow = (
    length: number,
    turn: number,
    name: string,
    className: string,
    tilt = attitude,
  ) => (
    <g transform={`rotate(${turn})`}>
      <path d={`M0 0V${-length * 80}`} className={className} strokeWidth="5" />
      <path
        d={`M-8 ${-length * 80}h16l-8 -14z`}
        className={className}
        fill="currentColor"
        strokeWidth="1"
      />
      <text
        transform={`translate(0 ${-length * 80 - 28}) rotate(${-turn - tilt})`}
        textAnchor="middle"
        dominantBaseline="middle"
        className="fill-white"
        fontSize="14"
      >
        {name}
      </text>
    </g>
  );
  return (
    <svg viewBox="-240 -165 480 330" className="h-full w-full">
      <g transform={`rotate(${attitude})`}>
        <rect
          x={bank ? -90 : -60}
          y={bank ? -4 : -9}
          width={bank ? 180 : 120}
          height={bank ? 8 : 18}
          rx={bank ? 3 : 9}
          className="fill-white"
        />
        {arrow(lift, 0, names.lift, 'stroke-emerald-400 text-emerald-400')}
        {!bank && (
          <>
            <g transform="translate(60 0)">
              {arrow(thrust, 90, names.thrust, 'stroke-sky-400 text-sky-400')}
            </g>
            <g transform="translate(-60 0)">
              {arrow(drag, -90, names.drag, 'stroke-red-400 text-red-400')}
            </g>
          </>
        )}
      </g>
      {arrow(weight, 180, names.weight, 'stroke-sign text-sign', 0)}
    </svg>
  );
}
