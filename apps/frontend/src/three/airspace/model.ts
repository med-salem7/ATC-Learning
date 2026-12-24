export const CLASSES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export type AirspaceClass = (typeof CLASSES)[number];

/** What the service gives a pair of flights. `limited` means "as far as practical". */
export type Service = 'separated' | 'limited' | 'traffic' | 'limitedTraffic' | 'none' | 'excluded';

/** Annex 11, appendix 4, as in the lesson « Les classes d'espace aérien ». */
export const SERVICES: Record<AirspaceClass, Record<'ifrIfr' | 'ifrVfr' | 'vfrVfr', Service>> = {
  A: { ifrIfr: 'separated', ifrVfr: 'excluded', vfrVfr: 'excluded' },
  B: { ifrIfr: 'separated', ifrVfr: 'separated', vfrVfr: 'separated' },
  C: { ifrIfr: 'separated', ifrVfr: 'separated', vfrVfr: 'traffic' },
  D: { ifrIfr: 'separated', ifrVfr: 'traffic', vfrVfr: 'traffic' },
  E: { ifrIfr: 'separated', ifrVfr: 'limitedTraffic', vfrVfr: 'limitedTraffic' },
  F: { ifrIfr: 'limited', ifrVfr: 'none', vfrVfr: 'none' },
  G: { ifrIfr: 'none', ifrVfr: 'none', vfrVfr: 'none' },
};
export const PAIRS = ['ifrIfr', 'ifrVfr', 'vfrVfr'] as const;
