export const SITUATIONS = ['level', 'accelerating', 'climb', 'turn'] as const;
export type Situation = (typeof SITUATIONS)[number];

export interface Forces {
  /** All in multiples of the weight. */
  lift: number;
  weight: number;
  thrust: number;
  drag: number;
  /** Degrees. */
  climb: number;
  bank: number;
}

/** Far more than on a real airliner, so that the arrow can be seen. The notice says so. */
const DRAG = 0.35;
const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180);

export function forcesIn(situation: Situation): Forces {
  const climb = situation === 'climb' ? 12 : 0;
  const bank = situation === 'turn' ? 45 : 0;
  return {
    lift: cos(climb) / cos(bank),
    weight: 1,
    thrust: DRAG + sin(climb) + (situation === 'accelerating' ? 0.3 : 0),
    drag: DRAG,
    climb,
    bank,
  };
}
