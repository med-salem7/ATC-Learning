import { AerodromeModule } from './aerodrome/AerodromeModule';
import { TowerModule } from './aerodrome/TowerModule';
import { AirspaceModule } from './airspace/AirspaceModule';
import { ForcesModule } from './forces/ForcesModule';
import { PhasesModule } from './phases/PhasesModule';
import { SCENARIOS } from './radar/model';
import { RadarModule } from './radar/RadarModule';
import type { VisualizationKey } from '@atc/shared';
import type { ReactNode } from 'react';

const MODULES: Record<VisualizationKey, () => ReactNode> = {
  airspace: () => <AirspaceModule />,
  aerodrome: () => <AerodromeModule />,
  tower: () => <TowerModule />,
  forces: () => <ForcesModule />,
  'radar-en-route': () => <RadarModule names={SCENARIOS.enRoute} />,
  'radar-approach': () => <RadarModule names={SCENARIOS.approach} />,
  'flight-phases': () => <PhasesModule />,
};

/** The key comes from the lesson. The content check refuses keys that are not in the list. */
export default function Visualization({ name }: { name: VisualizationKey }) {
  return MODULES[name]();
}
