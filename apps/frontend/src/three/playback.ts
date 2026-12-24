import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** Time of an animation, in its own unit. Shared by the 3D scene, the 2D drawing and the text. */
export interface Clock {
  readonly duration: number;
  get: () => number;
  set: (time: number) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createClock(duration: number, start = 0): Clock {
  let time = start;
  const listeners = new Set<() => void>();
  return {
    duration,
    get: () => time,
    set: (next) => {
      time = Math.min(duration, Math.max(0, next));
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Clock value rounded to `step`, so that text does not re-render on every frame. */
export const useClock = (clock: Clock, step: number): number =>
  useSyncExternalStore(clock.subscribe, () => Math.round(clock.get() / step) * step);

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Playback {
  clock: Clock;
  playing: boolean;
  setPlaying: (playing: boolean) => void;
  setInView: (inView: boolean) => void;
}

/**
 * Runs the clock while the scene is on screen. Starts by itself only when `autoPlay` is set and
 * the student has not asked the system for less motion.
 */
export function usePlayback(
  duration: number,
  { speed = 1, loop = true, autoPlay = true, start = 0 } = {},
): Playback {
  const [clock] = useState(() => createClock(duration, start));
  const [playing, setPlaying] = useState(() => autoPlay && !prefersReducedMotion());
  const [inView, setInView] = useState(false);
  const previous = useRef<number>(undefined);

  useEffect(() => {
    if (!playing || !inView) return;
    let frame = requestAnimationFrame(function tick(now) {
      // A long gap (hidden tab, slow device) must not make the scene jump.
      const elapsed = Math.min(0.1, (now - (previous.current ?? now)) / 1000);
      previous.current = now;
      const next = clock.get() + elapsed * speed;
      if (next >= clock.duration && !loop) {
        clock.set(clock.duration);
        setPlaying(false);
        return;
      }
      clock.set(next % clock.duration);
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      previous.current = undefined;
    };
  }, [clock, playing, inView, speed, loop]);

  const play = useCallback(
    (next: boolean) => {
      if (next && clock.get() >= clock.duration) clock.set(0);
      setPlaying(next);
    },
    [clock],
  );
  return { clock, playing, setPlaying: play, setInView };
}
