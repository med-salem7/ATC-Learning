import { headingAt, type Keyframe, positionAt, poseAt } from '../keyframes';
import type { Pose } from '../parts';

/**
 * A made-up aerodrome: runway 09/27, parallel taxiway to the south, holding points A, B and C.
 * One unit is about the length of the aircraft drawn; times are shortened.
 */
export const RUNWAY_HALF = 10;
export const HOLDING_Z = 1.2;
export const TAXIWAY_Z = 3;
export const POINTS = { A: -9, B: 0, C: 9 } as const;
export const TOWER: [number, number] = [6, 6];
export const DURATION = 40;
/** The exercise leaves time to hesitate. */
export const EXERCISE_DURATION = 120;

/** ABC 123: final, landing, exit at C, then the apron. */
const ARRIVAL: Keyframe[] = [
  [0, -30, 3.6, 0],
  [8, -10, 0.35, 0],
  [9, -7.5, 0, 0],
  [13, 3, 0, 0],
  [17, 9, 0, 0],
  [21, 9, 0, 3],
  [29, 1.5, 0, 3],
  [32, 1.5, 0, 5.2],
];
export const THRESHOLD = 8;
/** Rolling well past point A: the next departure may line up behind. */
export const PASSED_A = 10;
/** The whole aircraft is beyond the holding line. */
export const VACATED = 19;

/** When XYZ 456 was told to line up and to take off. */
export interface Orders {
  lineUp?: number;
  takeOff?: number;
}
export const DEMO: Required<Orders> = { lineUp: 11, takeOff: 21 };

export const arrivalPose = (time: number): Pose => poseAt(ARRIVAL, time);

const REST: Keyframe = [0, POINTS.A, 0, 1.9];

function departurePath({ lineUp, takeOff }: Orders): Keyframe[] {
  const entry = lineUp ?? takeOff;
  if (entry === undefined) return [REST];
  const path: Keyframe[] = [
    [entry, POINTS.A, 0, 1.9],
    [entry + 2.5, POINTS.A, 0, 0],
    [entry + 3.5, POINTS.A + 0.6, 0, 0],
  ];
  if (takeOff === undefined) return path;
  const roll = Math.max(takeOff, entry + 3.5);
  if (roll > entry + 3.5) path.push([roll, POINTS.A + 0.6, 0, 0]);
  path.push(
    [roll + 2, -7, 0, 0],
    [roll + 4, -2.5, 0, 0],
    [roll + 6, 4, 0, 0],
    [roll + 8, 12, 1.6, 0],
    [roll + 12, 30, 6, 0],
  );
  return path;
}

export function departurePose(time: number, orders: Orders): Pose {
  const path = departurePath(orders);
  const position = positionAt(path, time);
  return {
    position,
    heading: headingAt(path, time, 0),
    pitch: position[1] > 0 ? 10 : 0,
  };
}

/** Past the end of the runway in use, the general rule lets the next one go. */
export const departureGone = (time: number, orders: Orders): boolean =>
  departurePose(time, orders).position[0] > RUNWAY_HALF;

export type Step = 'final' | 'landed' | 'vacated' | 'departing' | 'done';

export function stepAt(time: number, orders: Orders): Step {
  if (time < THRESHOLD) return 'final';
  if (time < VACATED) return 'landed';
  if (orders.takeOff === undefined || time < orders.takeOff) return 'vacated';
  return departureGone(time, orders) ? 'done' : 'departing';
}

export type Order = 'lineUp' | 'takeOff';
export type Answer = 'lineUpOk' | 'lineUpEarly' | 'takeOffOk' | 'takeOffEarly';

/** Judges an order with the general rule of the lesson only (Doc 4444, § 7.9.2). */
export function judge(order: Order, time: number): Answer {
  if (order === 'lineUp') return time >= PASSED_A ? 'lineUpOk' : 'lineUpEarly';
  return time >= VACATED ? 'takeOffOk' : 'takeOffEarly';
}
