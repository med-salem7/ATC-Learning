import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { useClock, usePlayback } from '../playback';
import { type View, Viewport } from '../Viewport';
import { FlatAerodrome } from './FlatAerodrome';
import { DEMO, DURATION, stepAt } from './model';

const Scene = lazy(() => import('./AerodromeScene'));

export const TOWER_VIEW: View = { position: [6, 2.4, 6.6], target: [-1.5, 0, 0] };
export const OVERVIEW: View = { position: [-5, 10, 18], target: [0, 0, 1.5] };

export function AerodromeModule() {
  const { t } = useTranslation();
  const playback = usePlayback(DURATION, { speed: 1.2 });
  const { clock } = playback;
  const step = stepAt(useClock(clock, 0.25), DEMO);
  return (
    <Viewport
      label={t('viz.aerodrome.label')}
      notice={t('viz.aerodrome.notice')}
      playback={playback}
      timeLabel={t('viz.aerodrome.time')}
      views={[
        { label: t('viz.view.overview'), view: OVERVIEW },
        { label: t('viz.view.top'), view: { position: [0, 21, 2.3], target: [0, 0, 2] } },
      ]}
      scene={(props) => <Scene {...props} clock={clock} orders={DEMO} apron={t('home.apron')} />}
      flat={<FlatAerodrome clock={clock} orders={DEMO} />}
    >
      <p className="min-h-12 max-w-[72ch]">{t(`viz.aerodrome.step.${step}`)}</p>
    </Viewport>
  );
}
