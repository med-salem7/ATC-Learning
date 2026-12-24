/**
 * Clips made in Blender (media/blender). Steps are the seconds at which something new can be
 * seen; their texts are in fr.json, in the same order. Change both when a clip is rendered again.
 */
export const VIDEOS = {
  circuit: { steps: [0, 4.2, 5.3, 8.5, 9.4, 10.5] },
  holding: { steps: [0, 3.2, 4.4, 9.4] },
  vertical: { steps: [0, 5.2, 7, 8.5] },
  wake: { steps: [0, 3, 6] },
  approach: { steps: [0, 2.8, 5.2, 8] },
} as const satisfies Record<string, { steps: readonly number[] }>;
export type VideoName = keyof typeof VIDEOS;

/** Index of the step under way at this time. */
export function stepAt(steps: readonly number[], seconds: number): number {
  // Seeking can land a few milliseconds early.
  return Math.max(
    steps.findLastIndex((start) => start <= seconds + 0.05),
    0,
  );
}
