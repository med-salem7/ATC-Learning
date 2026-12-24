import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

/** Frame shared by public and private pages. */
export function Shell({
  homePath,
  navigation,
  children,
}: {
  homePath: string;
  navigation?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:bg-white focus:px-3 focus:py-2"
      >
        {t('app.skipToContent')}
      </a>
      <header className="on-dark bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <Link to={homePath} className="py-4 text-lg font-bold">
            {t('app.name')}
          </Link>
          {navigation}
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-mist-200 bg-white">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-6 text-sm text-navy-700 sm:px-6">
          <p>© {t('app.name')}</p>
          <p className="max-w-3xl">{t('footer.disclaimer')}</p>
          <p className="max-w-3xl">{t('footer.usage')}</p>
        </div>
      </footer>
    </div>
  );
}
