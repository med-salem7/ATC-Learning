import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router';
import { Loading } from '../components/feedback';
import { Logo } from '../components/Logo';
import { useLogout } from '../features/auth/useLogout';
import { Footer, SkipLink } from './parts';

/** Path, label and the outline of the icon in a 24-unit square. */
const LINKS = [
  ['/tableau-de-bord', 'dashboard.title', 'M4 13h7V4H4zM13 20h7v-9h-7zM4 20h7v-4H4zM13 8h7V4h-7z'],
  [
    '/lecons',
    'lessons.title',
    'M12 6.5C10 5 7 4.5 4 5v13.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V20',
  ],
  [
    '/documentation-tunisienne',
    'documentation.nav',
    'M4 6.5 9.5 4l5 2.5L20 4v13.5L14.5 20l-5-2.5L4 20zM9.5 4v13.5M14.5 6.5V20',
  ],
  ['/signets', 'bookmarks.title', 'M7 4h10v16l-5-4-5 4z'],
  ['/quiz', 'history.title', 'M5 4h14v16H5zM8.5 9.5l1.5 1.5 2.5-3M14.5 9.5H16M8.5 15H16'],
  [
    '/compte',
    'account.title',
    'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
  ],
] as const;
const LOGOUT = 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9.5';

const ITEM = 'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-start';

const Icon = ({ path }: { path: string }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="size-5 shrink-0 fill-none stroke-current"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={path} />
  </svg>
);

export function StudentLayout() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const logout = useLogout();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SkipLink />
      <header className="on-dark bg-navy-900 text-white">
        <div className="flex flex-wrap items-center px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:py-6">
          <Link to="/tableau-de-bord" className="lg:mb-8 lg:px-2">
            <Logo />
          </Link>
          <button
            type="button"
            className="ms-auto min-h-11 rounded-md px-3 font-bold hover:bg-navy-700 lg:hidden"
            aria-expanded={open}
            aria-controls="main-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? t('nav.close') : t('nav.menu')}
          </button>
          <nav
            id="main-menu"
            aria-label={t('nav.main')}
            className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 pt-3 lg:flex lg:flex-1 lg:pt-0`}
          >
            {LINKS.map(([to, label, icon]) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                // The current page looks like a taxiway location sign.
                className={({ isActive }) =>
                  `${ITEM} ${isActive ? 'bg-sign font-bold text-navy-950' : 'hover:bg-navy-700'}`
                }
              >
                <Icon path={icon} />
                {t(label)}
              </NavLink>
            ))}
            <button
              type="button"
              className={`${ITEM} hover:bg-navy-700 lg:mt-auto`}
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <Icon path={LOGOUT} />
              {t('nav.logout')}
            </button>
          </nav>
        </div>
      </header>
      <div className="flex min-w-0 flex-col">
        <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:py-12">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
      </div>
    </div>
  );
}
