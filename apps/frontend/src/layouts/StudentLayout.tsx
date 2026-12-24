import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { Loading } from '../components/feedback';
import { useLogout } from '../features/auth/useLogout';
import { Shell } from './Shell';

const LINKS = [
  ['/tableau-de-bord', 'dashboard.title'],
  ['/lecons', 'lessons.title'],
  ['/documentation-tunisienne', 'documentation.nav'],
  ['/signets', 'bookmarks.title'],
  ['/quiz', 'history.title'],
  ['/compte', 'account.title'],
] as const;

export function StudentLayout() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const logout = useLogout();

  const navigation = (
    <>
      <button
        type="button"
        className="ms-auto min-h-11 px-2 font-bold lg:hidden"
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? t('nav.close') : t('nav.menu')}
      </button>
      <nav
        id="main-menu"
        aria-label={t('nav.main')}
        className={`${open ? 'flex' : 'hidden'} w-full flex-col pb-4 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:pb-0`}
      >
        {LINKS.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            // The current page looks like a taxiway location sign.
            className={({ isActive }) =>
              `px-3 py-3 lg:py-4 ${isActive ? 'bg-sign font-bold text-navy-950' : 'hover:bg-navy-700'}`
            }
          >
            {t(label)}
          </NavLink>
        ))}
        <button
          type="button"
          className="px-3 py-3 text-start hover:bg-navy-700 lg:ms-auto lg:py-4"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {t('nav.logout')}
        </button>
      </nav>
    </>
  );
  return (
    <Shell homePath="/tableau-de-bord" navigation={navigation}>
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    </Shell>
  );
}
