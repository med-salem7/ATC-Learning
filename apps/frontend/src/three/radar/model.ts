import type { Pose } from '../parts';

/** Distances in NM, time in minutes, altitude in feet. x is east, y is north. */
export interface Track {
  callsign: string;
  at: (time: number) => { x: number; y: number; heading: number; altitude: number };
}
export interface Scenario {
  duration: number;
  /** Half the width of the area shown, in NM. */
  range: number;
  /** Altitude at the bottom of the picture. */
  floor: number;
  tracks: [Track, Track];
}
export const SCENARIOS = {
  enRoute: ['crossing', 'opposite'],
  approach: ['final'],
} as const;
export type ScenarioName = 'crossing' | 'opposite' | 'final';

/** Values used in the lessons (Doc 4444). They are landmarks here, not minima to apply. */
export const LATERAL_NM = 5;
export const VERTICAL_FT = 1000;

const SPEED = 8; // 480 kt
/** The worked example of the lesson: A is 40 NM from the crossing point. */
const A_DISTANCE = 40;

export function buildScenario(name: ScenarioName, bDistance = 48): Scenario {
  if (name === 'crossing') {
    return {
      duration: 8,
      range: 50,
      floor: 33_000,
      tracks: [
        {
          callsign: 'ABC 123',
          at: (t) => ({ x: SPEED * t - A_DISTANCE, y: 0, heading: 90, altitude: 35_000 }),
        },
        {
          callsign: 'XYZ 456',
          at: (t) => ({ x: 0, y: SPEED * t - bDistance, heading: 0, altitude: 35_000 }),
        },
      ],
    };
  }
  if (name === 'opposite') {
    return {
      duration: 8,
      range: 40,
      floor: 33_000,
      tracks: [
        {
          callsign: 'ABC 123',
          at: (t) => ({ x: SPEED * t - 32, y: 0, heading: 90, altitude: 35_000 }),
        },
        {
          callsign: 'XYZ 456',
          at: (t) => ({ x: 32 - SPEED * t, y: 0, heading: 270, altitude: 34_000 }),
        },
      ],
    };
  }
  // Runway 09 threshold at the origin, 180 kt. The glide path loses about 318 ft per NM (3°).
  const altitudeAt = (x: number) => Math.min(3_000, Math.max(0, -x) * 318);
  const intercept = { time: 2, x: -14 };
  return {
    duration: 4,
    range: 20,
    floor: 0,
    tracks: [
      {
        callsign: 'ABC 123',
        at: (t) => ({ x: 3 * t - 12, y: 0, heading: 90, altitude: altitudeAt(3 * t - 12) }),
      },
      {
        callsign: 'XYZ 456',
        at: (t) => {
          const run = 3 * (t - intercept.time);
          if (run >= 0) {
            const x = intercept.x + run;
            return { x, y: 0, heading: 90, altitude: altitudeAt(x) };
          }
          // Heading 060, as in the lesson: 30° from the final course, coming from the south.
          const angle = Math.PI / 3;
          return {
            x: intercept.x + run * Math.sin(angle),
            y: run * Math.cos(angle),
            heading: 60,
            altitude: 3_000,
          };
        },
      },
    ],
  };
}

export function gapAt({ tracks: [a, b] }: Scenario, time: number) {
  const [p, q] = [a.at(time), b.at(time)];
  return {
    lateral: Math.hypot(p.x - q.x, p.y - q.y),
    vertical: Math.abs(p.altitude - q.altitude),
  };
}

/** Smallest lateral distance of the whole scenario, and when it happens. */
export function closestApproach(scenario: Scenario): { time: number; lateral: number } {
  let best = { time: 0, lateral: Infinity };
  for (let step = 0; step <= 2000; step += 1) {
    const time = (scenario.duration * step) / 2000;
    const { lateral } = gapAt(scenario, time);
    if (lateral < best.lateral) best = { time, lateral };
  }
  return best;
}

/**
 * Scene units: the picture is 10 wide each way; height is stretched to be visible. A radar
 * screen has no height, so its view leaves it out.
 */
export function poseOf(scenario: Scenario, track: Track, time: number, relief = true): Pose {
  const { x, y, heading, altitude } = track.at(time);
  const scale = 10 / scenario.range;
  return {
    position: [x * scale, relief ? (altitude - scenario.floor) / 1000 : 0, -y * scale],
    heading,
  };
}
