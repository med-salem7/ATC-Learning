import type { Pose } from './parts';

export type Keyframe = [time: number, x: number, y: number, z: number];

const between = (a: number, b: number, share: number) => a + (b - a) * share;

/** Position on a path made of straight parts, still before the first and after the last. */
export function positionAt(path: Keyframe[], time: number): [number, number, number] {
  const next = path.findIndex(([t]) => t > time);
  const end = next === -1 ? path.at(-1)! : path[next]!;
  const start = path[next - 1] ?? end;
  const share = end === start ? 0 : (time - start[0]) / (end[0] - start[0]);
  return [
    between(start[1], end[1], share),
    between(start[2], end[2], share),
    between(start[3], end[3], share),
  ];
}

/** Compass heading of a move: east is +x, north is -z. */
export const headingOf = (dx: number, dz: number): number =>
  ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;

/**
 * Looks a little behind and ahead, which rounds the corners. While stopped, the aircraft keeps
 * the direction of its last move, or `rest` if it has not moved yet.
 */
export function headingAt(path: Keyframe[], time: number, rest: number, around = 0.6): number {
  for (let t = time; t >= path[0]![0] - around; t -= around) {
    const [x1, , z1] = positionAt(path, t - around);
    const [x2, , z2] = positionAt(path, t + around);
    if (Math.hypot(x2 - x1, z2 - z1) > 1e-3) return headingOf(x2 - x1, z2 - z1);
  }
  return rest;
}

export const poseAt = (path: Keyframe[], time: number, rest = 90): Pose => ({
  position: positionAt(path, time),
  heading: headingAt(path, time, rest),
});
