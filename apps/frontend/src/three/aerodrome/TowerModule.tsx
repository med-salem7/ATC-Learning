import { lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useClock, usePlayback } from '../playback';
import { controlClass, Viewport } from '../Viewport';
import { OVERVIEW, TOWER_VIEW } from './AerodromeModule';
import { FlatAerodrome } from './FlatAerodrome';
import { type Answer, EXERCISE_DURATION, judge, type Order, type Orders, stepAt } from './model';

const Scene = lazy(() => import('./AerodromeScene'));

/** The student decides when XYZ 456 may enter the runway and take off. */
export function TowerModule() {
  const { t } = useTranslation();
  // The exercise waits for the student to press play.
  const playback = usePlayback(EXERCISE_DURATION, { loop: false, autoPlay: false });
  const { clock, playing, setPlaying } = playback;
  const [orders, setOrders] = useState<Orders>({});
  const [answers, setAnswers] = useState<Answer[]>([]);
  const time = useClock(clock, 0.25);
  const started = playing || time > 0;

  const give = (order: Order) => {
    const answer = judge(order, clock.get());
    setAnswers((given) => [...given, answer]);
    if (answer.endsWith('Ok')) setOrders((given) => ({ ...given, [order]: clock.get() }));
  };
  const restart = () => {
    setOrders({});
    setAnswers([]);
    clock.set(0);
    setPlaying(true);
  };
  const early = answers.filter((answer) => answer.endsWith('Early')).length;
  const finished = orders.takeOff !== undefined && stepAt(time, orders) === 'done';
  const last = answers.at(-1);

  return (
    <Viewport
      label={t('viz.tower.label')}
      notice={t('viz.tower.notice')}
      playback={playback}
      views={[
        { label: t('viz.view.tower'), view: TOWER_VIEW },
        { label: t('viz.view.overview'), view: OVERVIEW },
      ]}
      scene={(props) => (
        <Scene
          {...props}
          clock={clock}
          orders={orders}
          apron={t('home.apron')}
          inTower={props.view === TOWER_VIEW}
        />
      )}
      flat={<FlatAerodrome clock={clock} orders={orders} />}
    >
      <p className="max-w-[72ch]">{t('viz.tower.goal')}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${controlClass} disabled:opacity-50`}
          disabled={!started || orders.lineUp !== undefined || orders.takeOff !== undefined}
          onClick={() => give('lineUp')}
        >
          {t('viz.tower.lineUp')}
        </button>
        <button
          type="button"
          className={`${controlClass} disabled:opacity-50`}
          disabled={!started || orders.takeOff !== undefined}
          onClick={() => give('takeOff')}
        >
          {t('viz.tower.takeOff')}
        </button>
        <button type="button" className={controlClass} onClick={restart}>
          {started ? t('viz.tower.restart') : t('viz.tower.start')}
        </button>
      </div>
      <div role="status" className="min-h-12 max-w-[72ch] space-y-2">
        {last && <p>{t(`viz.tower.answer.${last}`)}</p>}
        {finished && <p className="font-bold">{t('viz.tower.result', { count: early })}</p>}
      </div>
    </Viewport>
  );
}
