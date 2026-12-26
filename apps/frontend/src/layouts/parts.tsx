import { useTranslation } from 'react-i18next';

/** What public and private pages share around their content. */
export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-navy-900"
    >
      {t('app.skipToContent')}
    </a>
  );
}

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-mist-200 bg-white text-sm text-navy-700">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-3 px-4 py-8 sm:px-8 md:grid-cols-[auto_1fr]">
        <p className="font-bold">© {t('app.name')}</p>
        <div className="max-w-3xl space-y-2">
          <p>{t('footer.disclaimer')}</p>
          <p>{t('footer.usage')}</p>
        </div>
      </div>
    </footer>
  );
}
