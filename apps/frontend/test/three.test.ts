import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  arrivalPose,
  DEMO,
  departurePose,
  HOLDING_Z,
  judge,
  PASSED_A,
  RUNWAY_HALF,
  stepAt,
  VACATED,
} from '../src/three/aerodrome/model';
import { CLASSES, SERVICES } from '../src/three/airspace/model';
import { forcesIn } from '../src/three/forces/model';
import { flightPose, PATH, phaseAt, PHASES, STARTS } from '../src/three/phases/model';
import { createClock } from '../src/three/playback';
import { buildScenario, closestApproach, gapAt } from '../src/three/radar/model';
import { stepAt as videoStepAt, type VideoName, VIDEOS } from '../src/three/video/model';
import fr from '../src/i18n/locales/fr.json';

const lesson = (slug: string) =>
  readFileSync(new URL(`../../../content/fr/lessons/${slug}.md`, `file://${__filename}`), 'utf8');

describe('airspace', () => {
  it('shows the same services as the table of the lesson', () => {
    const text = lesson('classes-d-espace-aerien');
    const expected = {
      'Tous les aéronefs': ['separated', 'separated', 'separated'],
      'IFR avec IFR et VFR ; VFR avec IFR': ['separated', 'separated', 'traffic'],
      'IFR avec IFR': ['separated', null, null],
      'IFR avec IFR, autant que possible': ['limited', 'none', 'none'],
      Aucune: ['none', 'none', 'none'],
    } as Record<string, (string | null)[]>;
    for (const name of CLASSES) {
      const [, admitted, separation] =
        new RegExp(`^\\| ${name} \\| ([^|]+?) +\\| ([^|]+?) +\\|`, 'm').exec(text) ?? [];
      const { ifrIfr, ifrVfr, vfrVfr } = SERVICES[name];
      if (admitted === 'IFR') {
        expect([ifrIfr, ifrVfr, vfrVfr]).toEqual(['separated', 'excluded', 'excluded']);
        continue;
      }
      const row = expected[separation ?? ''];
      expect(row, `class ${name}: ${separation}`).toBeDefined();
      [ifrIfr, ifrVfr, vfrVfr].forEach((service, index) => {
        if (row![index] !== null) expect(service).toBe(row![index]);
        else expect(['traffic', 'limitedTraffic']).toContain(service);
      });
    }
  });
});

describe('radar scenarios', () => {
  it('reproduce the worked example: 8/√2 NM', () => {
    const scenario = buildScenario('crossing');
    expect(closestApproach(scenario).lateral).toBeCloseTo(8 / Math.SQRT2, 2);
    // When A reaches the crossing point, after 5 minutes, B is still 8 NM away.
    expect(gapAt(scenario, 5).lateral).toBeCloseTo(8, 6);
  });

  it('collide on the screen when both start at the same distance', () => {
    expect(closestApproach(buildScenario('crossing', 40)).lateral).toBeCloseTo(0, 6);
  });

  it('keep 1000 ft face to face, and 5 NM on final', () => {
    const opposite = buildScenario('opposite');
    expect(gapAt(opposite, 4)).toEqual({ lateral: 0, vertical: 1000 });
    expect(closestApproach(buildScenario('final')).lateral).toBeGreaterThan(5);
  });

  it('intercept the final course level, then the glide path from below', () => {
    const [, follower] = buildScenario('final').tracks;
    const before = follower.at(2 - 1e-9);
    const after = follower.at(2);
    expect(before.x).toBeCloseTo(after.x, 6);
    expect(before.y).toBeCloseTo(after.y, 6);
    expect(before.y).toBeLessThan(0);
    expect(after.altitude).toBe(3000);
    expect(-after.x * 318).toBeGreaterThan(after.altitude);
  });
});

describe('forces, in multiples of the weight', () => {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  it('balance in steady flight', () => {
    for (const situation of ['level', 'climb'] as const) {
      const { lift, weight, thrust, drag, climb } = forcesIn(situation);
      expect(thrust - drag - weight * Math.sin(rad(climb))).toBeCloseTo(0, 9);
      expect(lift - weight * Math.cos(rad(climb))).toBeCloseTo(0, 9);
    }
  });
  it('keep the turn level and match the load factor of the lesson', () => {
    const { lift, bank } = forcesIn('turn');
    expect(lift * Math.cos(rad(bank))).toBeCloseTo(1, 9);
    expect(lift).toBeCloseTo(1.41, 2);
  });
  it('have more thrust than drag only when accelerating or climbing', () => {
    expect(forcesIn('accelerating').thrust).toBeGreaterThan(forcesIn('accelerating').drag);
  });
});

describe('aerodrome', () => {
  it('never puts XYZ 456 past the holding line before ABC 123 has landed and passed it', () => {
    for (let time = 0; time <= DEMO.lineUp; time += 0.1) {
      expect(departurePose(time, DEMO).position[2]).toBeGreaterThan(HOLDING_Z);
    }
    expect(DEMO.lineUp).toBeGreaterThanOrEqual(PASSED_A);
    expect(arrivalPose(PASSED_A).position[0]).toBeGreaterThan(-7.5);
  });

  it('starts the take-off only once the arrival is entirely clear of the runway', () => {
    // The aircraft is one unit long: its tail is half a unit behind.
    expect(arrivalPose(VACATED).position[2] - 0.5).toBeGreaterThanOrEqual(0.7);
    expect(judge('takeOff', VACATED - 0.1)).toBe('takeOffEarly');
    expect(judge('takeOff', VACATED)).toBe('takeOffOk');
    expect(DEMO.takeOff).toBeGreaterThanOrEqual(VACATED);
  });

  it('refuses to line up in front of an arrival', () => {
    expect(judge('lineUp', 5)).toBe('lineUpEarly');
    expect(judge('lineUp', PASSED_A)).toBe('lineUpOk');
  });

  it('is done once the departure is past the end of the runway', () => {
    expect(stepAt(22, DEMO)).toBe('departing');
    expect(departurePose(35, DEMO).position[0]).toBeGreaterThan(RUNWAY_HALF);
    expect(stepAt(35, DEMO)).toBe('done');
  });

  it('lines up first when take-off is given from the holding point', () => {
    expect(departurePose(23, { takeOff: 20 }).position).toEqual([expect.any(Number), 0, 0]);
    expect(departurePose(40, { takeOff: 20 }).position[1]).toBeGreaterThan(1);
  });
});

describe('flight phases', () => {
  it('follow the order of a flight', () => {
    expect(PHASES.map((phase) => phaseAt(STARTS[phase]))).toEqual([...PHASES]);
  });
  it('climb, stay level, then go down to the ground', () => {
    const height = (time: number) => flightPose(time).position[1];
    expect(height(STARTS.takeoff)).toBe(0);
    expect(height(STARTS.cruise)).toBe(height(STARTS.descent));
    expect(height(STARTS.approach)).toBeLessThan(height(STARTS.descent));
    expect(height(PATH.at(-1)![0])).toBe(0);
  });
});

it('a clock stays within its duration and tells its listeners', () => {
  const clock = createClock(10);
  const listener = vi.fn();
  const stop = clock.subscribe(listener);
  clock.set(50);
  expect(clock.get()).toBe(10);
  stop();
  clock.set(1);
  expect(listener).toHaveBeenCalledOnce();
});

describe('videos', () => {
  it('has one text per step, and finds the step under way', () => {
    for (const [name, { steps }] of Object.entries(VIDEOS)) {
      expect(fr.viz.video[name as VideoName].steps).toHaveLength(steps.length);
      expect(steps.toSorted((a, b) => a - b)).toEqual(steps);
      expect(videoStepAt(steps, 0)).toBe(0);
      steps.forEach((start, index) => {
        expect(videoStepAt(steps, start)).toBe(index);
        if (index > 0) expect(videoStepAt(steps, start - 0.2)).toBe(index - 1);
      });
    }
  });
});
