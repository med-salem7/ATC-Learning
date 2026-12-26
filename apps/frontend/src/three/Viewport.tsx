import { Component, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Playback } from './playback';
import { savesData, webGlSupport } from './webgl';

export interface View {
  position: [number, number, number];
  target: [number, number, number];
}
export interface SceneProps {
  view: View;
  /** The graphics card took the scene away: show the drawing again. */
  onLost: () => void;
}

/** A failed download or a graphics error brings the drawing back, never a broken page. */
class SceneBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export const controlClass =
  'min-h-11 rounded-md border border-mist-400 px-3 py-1.5 text-white hover:bg-navy-700 current:border-sign current:bg-sign current:font-bold current:text-navy-950';

/**
 * Frame of a 3D module. `flat` is the 2D version: shown while loading, without WebGL, or when
 * the student prefers it. The facts themselves are HTML around the picture, never in it alone.
 */
export function Viewport({
  label,
  flat,
  scene,
  views,
  playback,
  timeLabel,
  children,
  notice,
}: {
  label: string;
  flat: ReactNode;
  scene: (props: SceneProps) => ReactNode;
  views: { label: string; view: View }[];
  playback?: Playback;
  /** Describes the time slider. Without it, only play and pause are offered. */
  timeLabel?: string;
  children?: ReactNode;
  notice?: string;
}) {
  const { t } = useTranslation();
  const [support] = useState(webGlSupport);
  const [wants3d, setWants3d] = useState(() => support === 'good' && !savesData());
  const [near, setNear] = useState(false);
  const [viewIndex, setViewIndex] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const setInView = playback?.setInView;

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView?.(!!entry?.isIntersecting);
      if (entry?.isIntersecting) setNear(true);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [setInView]);

  const show3d = wants3d && near;
  const view = views[viewIndex]?.view ?? views[0]!.view;
  return (
    <figure className="on-dark overflow-hidden rounded-lg bg-navy-900 text-white">
      <div
        ref={box}
        role="img"
        aria-label={label}
        className="relative aspect-4/3 overflow-hidden sm:aspect-video [&_canvas]:touch-pan-y!"
      >
        {show3d ? (
          <SceneBoundary fallback={flat}>
            <Suspense fallback={flat}>{scene({ view, onLost: () => setWants3d(false) })}</Suspense>
          </SceneBoundary>
        ) : (
          flat
        )}
      </div>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {playback && (
            <button
              type="button"
              className={controlClass}
              onClick={() => playback.setPlaying(!playback.playing)}
            >
              {playback.playing ? t('viz.pause') : t('viz.play')}
            </button>
          )}
          {playback && timeLabel && <TimeSlider playback={playback} label={timeLabel} />}
          {wants3d &&
            views.length > 1 &&
            views.map(({ label: name }, index) => (
              <button
                key={name}
                type="button"
                aria-current={index === viewIndex ? 'true' : undefined}
                className={controlClass}
                onClick={() => setViewIndex(index)}
              >
                {name}
              </button>
            ))}
          {support !== 'none' && (
            <button type="button" className={controlClass} onClick={() => setWants3d(!wants3d)}>
              {wants3d ? t('viz.show2d') : t('viz.show3d')}
            </button>
          )}
        </div>
        {children}
        <figcaption className="text-sm">
          {support === 'none' && `${t('viz.unsupported')} `}
          {notice}
        </figcaption>
      </div>
    </figure>
  );
}

function TimeSlider({
  playback: { clock, setPlaying },
  label,
}: {
  playback: Playback;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(
    () =>
      clock.subscribe(() => {
        if (input.current) input.current.value = String(clock.get());
      }),
    [clock],
  );
  return (
    <input
      ref={input}
      type="range"
      aria-label={label}
      min={0}
      max={clock.duration}
      step={clock.duration / 100}
      defaultValue={clock.get()}
      className="min-h-11 min-w-32 flex-1 accent-sign"
      onChange={(event) => {
        setPlaying(false);
        clock.set(Number(event.target.value));
      }}
    />
  );
}

/** One choice among several, as a radio group: arrow keys move between options. */
export function Choices<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-mist-400 px-3 py-1.5 hover:bg-navy-700 has-checked:border-sign has-checked:bg-sign has-checked:font-bold has-checked:text-navy-950 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sign"
          >
            <input
              type="radio"
              className="sr-only"
              name={legend}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
