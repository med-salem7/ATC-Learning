import { AerodromeChart } from '../features/documentation/AerodromeChart';
import { AiracCalendar } from '../features/documentation/AiracCalendar';
import { EnRouteChart } from '../features/documentation/EnRouteChart';
import { NotamReader } from '../features/documentation/NotamReader';
import type { ContentLanguage } from '../services/content-language';
import { AerodromeModule } from './aerodrome/AerodromeModule';
import { TowerModule } from './aerodrome/TowerModule';
import { AirspaceModule } from './airspace/AirspaceModule';
import { ForcesModule } from './forces/ForcesModule';
import { PhasesModule } from './phases/PhasesModule';
import { SCENARIOS } from './radar/model';
import { RadarModule } from './radar/RadarModule';
import { VideoModule } from './video/VideoModule';
import type { VisualizationKey } from '@atc/shared';
import type { ReactNode } from 'react';

const MODULES: Record<VisualizationKey, (language: ContentLanguage) => ReactNode> = {
  airspace: () => <AirspaceModule />,
  aerodrome: () => <AerodromeModule />,
  tower: () => <TowerModule />,
  forces: () => <ForcesModule />,
  'radar-en-route': () => <RadarModule names={SCENARIOS.enRoute} />,
  'radar-approach': () => <RadarModule names={SCENARIOS.approach} />,
  'flight-phases': () => <PhasesModule />,
  'video-circuit': () => <VideoModule name="circuit" />,
  'video-holding': () => <VideoModule name="holding" />,
  'video-vertical': () => <VideoModule name="vertical" />,
  'video-wake': () => <VideoModule name="wake" />,
  'video-approach': () => <VideoModule name="approach" />,
  notam: (language) => <NotamReader language={language} />,
  airac: (language) => <AiracCalendar language={language} />,
  'chart-en-route': (language) => <EnRouteChart language={language} />,
  'chart-aerodrome': (language) => <AerodromeChart language={language} />,
};

/** The key comes from the lesson. The content check refuses keys that are not in the list. */
export default function Visualization({
  name,
  language,
}: {
  name: VisualizationKey;
  language: ContentLanguage;
}) {
  return MODULES[name](language);
}
