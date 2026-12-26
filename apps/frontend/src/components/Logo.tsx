import { useTranslation } from 'react-i18next';

/** The mark is a taxiway location sign, yellow on black: "you are on T". */
export function Logo() {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl font-bold">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
        <rect width="32" height="32" rx="5" className="fill-navy-950" />
        <rect
          x="3"
          y="3"
          width="26"
          height="26"
          rx="2.5"
          className="fill-none stroke-sign"
          strokeWidth="2"
        />
        <path d="M9 9.5h14v3.8h-5V23.5h-4V13.3H9z" className="fill-sign" />
      </svg>
      {t('app.name')}
    </span>
  );
}
