import { lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Clock, useClock, usePlayback } from '../playback';
import { Choices, Viewport } from '../Viewport';
import {
  buildScenario,
  closestApproach,
  gapAt,
  LATERAL_NM,
  type Scenario,
  type ScenarioName,
  VERTICAL_FT,
} from './model';

const Scene = lazy(() => import('./RadarScene'));

const VIEWS = {
  screen: {
    position: [0, 28.5, 0.05] as [number, number, number],
    target: [0, 0, 0] as [number, number, number],
  },
  relief: {
    position: [7, 8, 15] as [number, number, number],
    target: [0, 0.5, 0] as [number, number, number],
  },
};

export function RadarModule({ names }: { names: readonly ScenarioName[] }) {
  const [name, setName] = useState<ScenarioName>(names[0]!);
  // A new scenario starts from the beginning, with its own clock.
  return <Radar key={name} name={name} names={names} onChange={setName} />;
}

function Radar({
  name,
  names,
  onChange,
}: {
  name: ScenarioName;
  names: readonly ScenarioName[];
  onChange: (name: ScenarioName) => void;
}) {
  const { t, i18n } = useTranslation();
  const [distance, setDistance] = useState(48);
  const scenario = buildScenario(name, distance);
  const playback = usePlayback(scenario.duration, { speed: scenario.duration / 16 });
  const closest = closestApproach(scenario);
  const format = (value: number) =>
    new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(value);

  return (
    <Viewport
      label={t(`viz.radar.label.${name}`)}
      notice={t('viz.radar.notice')}
      playback={playback}
      timeLabel={t('viz.radar.time')}
      views={[
        { label: t('viz.radar.screen'), view: VIEWS.screen },
        { label: t('viz.radar.relief'), view: VIEWS.relief },
      ]}
      scene={(props) => (
        <Scene
          {...props}
          clock={playback.clock}
          scenario={scenario}
          runway={name === 'final'}
          relief={props.view !== VIEWS.screen}
        />
      )}
      flat={<FlatRadar clock={playback.clock} scenario={scenario} />}
    >
      {names.length > 1 && (
        <Choices
          legend={t('viz.radar.choose')}
          options={names.map((value) => ({ value, label: t(`viz.radar.name.${value}`) }))}
          value={name}
          onChange={onChange}
        />
      )}
      <Readout clock={playback.clock} scenario={scenario} />
      <p>
        {t('viz.radar.closest', { distance: format(closest.lateral), time: format(closest.time) })}
      </p>
      {name === 'crossing' && (
        <label className="block max-w-md">
          <span className="font-bold">{t('viz.radar.distance', { distance })}</span>
          <input
            type="range"
            min={40}
            max={56}
            value={distance}
            onChange={(event) => setDistance(Number(event.target.value))}
            className="min-h-11 w-full accent-sign"
          />
        </label>
      )}
      <p className="max-w-[72ch]">{t(`viz.radar.text.${name}`)}</p>
    </Viewport>
  );
}

function Readout({ clock, scenario }: { clock: Clock; scenario: Scenario }) {
  const { t, i18n } = useTranslation();
  const time = useClock(clock, 0.05);
  const { lateral, vertical } = gapAt(scenario, time);
  const close = lateral < LATERAL_NM && vertical < VERTICAL_FT;
  const format = (value: number, digits = 0) =>
    new Intl.NumberFormat(i18n.language, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  return (
    <div>
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="text-sm">{t('viz.radar.lateral')}</dt>
          <dd className="text-xl font-bold">{format(lateral, 1)} NM</dd>
        </div>
        <div>
          <dt className="text-sm">{t('viz.radar.vertical')}</dt>
          <dd className="text-xl font-bold">{format(Math.round(vertical / 100) * 100)} ft</dd>
        </div>
      </dl>
      <p className={`mt-2 inline-block py-0.5 ${close ? 'bg-red-700 px-2 font-bold' : ''}`}>
        {close ? t('viz.radar.close') : t('viz.radar.apart')}
      </p>
    </div>
  );
}

function FlatRadar({ clock, scenario }: { clock: Clock; scenario: Scenario }) {
  const time = useClock(clock, scenario.duration / 400);
  const { range, tracks } = scenario;
  const ringStep = range > 20 ? 10 : 5;
  return (
    <svg
      viewBox={`${-range * 1.4} ${-range} ${range * 2.8} ${range * 2}`}
      className="h-full w-full"
      fontSize={range / 18}
    >
      {Array.from({ length: Math.floor(range / ringStep) }, (_, i) => (
        <circle
          key={i}
          r={(i + 1) * ringStep}
          className="fill-none stroke-navy-500"
          strokeWidth={range / 300}
        />
      ))}
      {tracks.map((track, index) => {
        const { x, y } = track.at(time);
        const [start, end] = [track.at(0), track.at(scenario.duration)];
        const middle = track.at(scenario.duration / 2);
        const color = index === 0 ? 'fill-white stroke-white' : 'fill-sky-400 stroke-sky-400';
        return (
          <g key={track.callsign} className={color} strokeWidth={range / 200}>
            <path
              d={`M${start.x} ${-start.y}L${middle.x} ${-middle.y}L${end.x} ${-end.y}`}
              fill="none"
              strokeDasharray={range / 40}
            />
            <circle cx={x} cy={-y} r={LATERAL_NM / 2} fill="none" />
            <circle cx={x} cy={-y} r={range / 70} />
            <text x={x + range / 25} y={-y - range / 25 - index * (range / 12)} stroke="none">
              {track.callsign}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
