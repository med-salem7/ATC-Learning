import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';

export function PublicLayout() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:bg-white focus:px-3 focus:py-2"
      >
        {t('app.skipToContent')}
      </a>
      <header className="bg-navy-900 text-white">
        <div className="mx-auto max-w-5xl px-6 py-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            {t('app.name')}
          </Link>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
        <Outlet />
      </main>
      <footer className="border-t border-mist-200 bg-white">
        <div className="mx-auto max-w-5xl space-y-2 px-6 py-6 text-sm text-navy-700">
          <p>© {t('app.name')}</p>
          <p className="max-w-3xl">{t('footer.disclaimer')}</p>
        </div>
      </footer>
    </div>
  );
}
