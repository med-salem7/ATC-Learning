import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation } from 'react-router';
import { DuskPicture } from '../components/DuskPicture';
import { Logo } from '../components/Logo';
import { useSession } from '../features/auth/session';
import { useLogout } from '../features/auth/useLogout';
import { Footer, SkipLink } from './parts';

const LINK = 'rounded-md px-3 py-2.5 font-semibold hover:bg-navy-700';

export function PublicLayout() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const logout = useLogout();
  const isHome = useLocation().pathname === '/';
  const pending = session?.stage === 'PENDING_2FA' || session?.stage === 'PENDING_2FA_SETUP';

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="on-dark bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-3 sm:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <nav aria-label={t('nav.account')} className="-me-3 ms-auto flex">
            {session?.stage === 'FULL' && (
              <Link to="/tableau-de-bord" className={LINK}>
                {t('dashboard.title')}
              </Link>
            )}
            {pending && (
              <button
                type="button"
                className={LINK}
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                {t('nav.cancelLogin')}
              </button>
            )}
            {session?.stage === 'ANONYMOUS' && (
              <Link to="/connexion" className={LINK}>
                {t('login.title')}
              </Link>
            )}
          </nav>
        </div>
      </header>
      {isHome ? (
        <main id="content" className="flex-1">
          <Outlet />
        </main>
      ) : (
        <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,42%)]">
          <main id="content" className="px-4 py-12 sm:px-8 lg:py-16">
            <div className="mx-auto max-w-xl">
              <Outlet />
            </div>
          </main>
          <div className="relative hidden bg-navy-900 lg:block">
            <DuskPicture
              className="absolute inset-0 h-full w-full object-[72%_50%]"
              sizes="(min-width: 64rem) 100vw, 1px"
            />
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}
