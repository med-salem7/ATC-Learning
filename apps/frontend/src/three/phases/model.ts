import { headingAt, type Keyframe, positionAt } from '../keyframes';
import type { Pose } from '../parts';

export const PHASES = [
  'taxi',
  'takeoff',
  'climb',
  'cruise',
  'descent',
  'approach',
  'landing',
] as const;
export type Phase = (typeof PHASES)[number];

/** When each phase starts. Durations are chosen to be readable, not realistic. */
export const STARTS: Record<Phase, number> = {
  taxi: 0,
  takeoff: 6,
  climb: 10,
  cruise: 16,
  descent: 21,
  approach: 27,
  landing: 31,
};
export const DURATION = 36;
export const DEPARTURE_X = -11;
export const ARRIVAL_X = 11;

export const PATH: Keyframe[] = [
  [0, -9.5, 0, 1.6],
  [3.5, -12.5, 0, 1.6],
  [5, -12.5, 0, 0],
  [6, -12.2, 0, 0],
  [8.5, -10, 0, 0],
  [10, -8.4, 0.5, 0],
  [16, -3.5, 4, 0],
  [21, 2, 4, 0],
  [27, 6.5, 1.5, 0],
  [31, 9.8, 0.25, 0],
  [32, 10.4, 0, 0],
  [36, 12.4, 0, 0],
];

export const phaseAt = (time: number): Phase =>
  PHASES.findLast((phase) => time >= STARTS[phase]) ?? 'taxi';

export function flightPose(time: number): Pose {
  const pitch: Partial<Record<Phase, number>> = { climb: 14, approach: 3, landing: 3 };
  const [, y] = positionAt(PATH, time);
  const phase = phaseAt(time);
  return {
    position: positionAt(PATH, time),
    heading: headingAt(PATH, time, 270),
    pitch: phase === 'takeoff' && y > 0 ? 10 : y > 0 ? (pitch[phase] ?? 0) : 0,
  };
}
