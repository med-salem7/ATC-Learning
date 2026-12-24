import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { AerodromeChart } from '../features/home/AerodromeChart';
import { DEMO, DURATION } from './aerodrome/model';
import { usePlayback } from './playback';
import { type View, Viewport } from './Viewport';

const Scene = lazy(() => import('./aerodrome/AerodromeScene'));

const views: { label: string; view: View }[] = [
  { label: '', view: { position: [11, 3.6, 13], target: [0.5, 0.8, 0] } },
];

export function HeroModule() {
  const { t } = useTranslation();
  const playback = usePlayback(DURATION, { speed: 1, start: 3 });
  return (
    <Viewport
      label={t('home.chartAlt')}
      notice={t('home.chartCaption')}
      playback={playback}
      views={views}
      scene={(props) => (
        <Scene
          {...props}
          clock={playback.clock}
          orders={DEMO}
          apron={t('home.apron')}
          labels={false}
        />
      )}
      flat={<AerodromeChart />}
    />
  );
}
