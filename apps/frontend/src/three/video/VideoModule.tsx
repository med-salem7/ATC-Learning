import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { controlClass } from '../Viewport';
import { stepAt, type VideoName, VIDEOS } from './model';

const files = import.meta.glob<string>('./assets/*', {
  eager: true,
  import: 'default',
  query: '?url',
});

/**
 * A silent clip with its written steps. Nothing is downloaded but the poster until the student
 * starts it, and it never starts alone. The steps say everything the picture shows.
 */
export function VideoModule({ name }: { name: VideoName }) {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const { steps } = VIDEOS[name];
  const texts = t(`viz.video.${name}.steps`, { returnObjects: true });

  function show(seconds: number) {
    if (!video.current) return;
    video.current.currentTime = seconds;
    video.current.play().catch(() => undefined); // The browser may refuse; the controls remain.
  }

  return (
    <figure className="on-dark overflow-hidden rounded-lg bg-navy-900 text-white">
      <video
        ref={video}
        controls
        muted
        playsInline
        preload="none"
        width={1024}
        height={576}
        poster={files[`./assets/${name}.jpg`]}
        aria-label={t(`viz.video.${name}.label`)}
        className="h-auto w-full"
        onTimeUpdate={(event) => setStep(stepAt(steps, event.currentTarget.currentTime))}
      >
        <source src={files[`./assets/${name}.webm`]} type="video/webm" />
        <source
          src={files[`./assets/${name}.mp4`]}
          type="video/mp4"
          onError={() => setFailed(true)}
        />
      </video>
      <div className="space-y-4 p-4">
        {failed && <p role="alert">{t('viz.video.failed')}</p>}
        <p className="font-bold">{t('viz.video.steps')}</p>
        <ol className="max-w-[72ch] space-y-2">
          {steps.map((start, index) => (
            <li key={start}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                className={`${controlClass} w-full text-start`}
                onClick={() => show(start)}
              >
                {texts[index]}
              </button>
            </li>
          ))}
        </ol>
        <figcaption className="text-sm">
          {t('viz.video.notice')} {t(`viz.video.${name}.notice`)}
        </figcaption>
      </div>
    </figure>
  );
}
