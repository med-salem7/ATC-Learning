import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router';
import { useSession } from '../features/auth/session';
import { useLogout } from '../features/auth/useLogout';
import { Shell } from './Shell';

export function PublicLayout() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const logout = useLogout();
  const pending = session?.stage === 'PENDING_2FA' || session?.stage === 'PENDING_2FA_SETUP';

  const navigation = (
    <nav aria-label={t('nav.account')} className="ms-auto flex gap-6 py-4">
      {session?.stage === 'FULL' && (
        <Link to="/tableau-de-bord" className="hover:underline">
          {t('dashboard.title')}
        </Link>
      )}
      {pending && (
        <button
          type="button"
          className="hover:underline"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {t('nav.cancelLogin')}
        </button>
      )}
      {session?.stage === 'ANONYMOUS' && (
        <Link to="/connexion" className="hover:underline">
          {t('login.title')}
        </Link>
      )}
    </nav>
  );
  return (
    <Shell homePath="/" navigation={navigation}>
      <Outlet />
    </Shell>
  );
}
