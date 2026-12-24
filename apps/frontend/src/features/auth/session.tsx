import { type SessionResponse, sessionResponseSchema } from '@atc/shared';
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ErrorNotice, Loading } from '../../components/feedback';
import { api, setCsrfToken } from '../../services/api-client';
import { SESSION_KEY } from '../../services/query-client';

type Stage = SessionResponse['stage'];

const HOME_OF: Record<Stage, string> = {
  ANONYMOUS: '/connexion',
  PENDING_2FA_SETUP: '/configuration-2fa',
  PENDING_2FA: '/verification',
  FULL: '/tableau-de-bord',
};

export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: async ({ signal }) => {
      const session = await api('/auth/session', sessionResponseSchema, { signal });
      setCsrfToken(session.csrfToken);
      return session;
    },
    staleTime: Infinity,
  });
}

/** Adopts a session the server just issued. Nothing of a previous student may remain. */
function adoptSession(client: QueryClient, { stage, csrfToken }: SessionResponse): void {
  setCsrfToken(csrfToken);
  client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== SESSION_KEY[0] });
  client.setQueryData(SESSION_KEY, { stage, csrfToken });
}

export function useAdoptSession() {
  const client = useQueryClient();
  return (session: SessionResponse) => adoptSession(client, session);
}

const requestedPath = (state: unknown): string | undefined =>
  typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string'
    ? state.from
    : undefined;

/**
 * Shows the child routes at one session stage and otherwise sends the student to the page of
 * their stage. This is navigation only: the server refuses private data by itself.
 */
export function StageGate({ stage }: { stage: Stage }) {
  const location = useLocation();
  const { data: session, error, refetch } = useSession();
  if (error && !session) return <ErrorNotice error={error} onRetry={() => void refetch()} />;
  if (!session) return <Loading />;
  if (session.stage === stage) return <Outlet />;

  const from =
    stage === 'FULL' ? location.pathname + location.search : requestedPath(location.state);
  const target = session.stage === 'FULL' ? (from ?? HOME_OF.FULL) : HOME_OF[session.stage];
  return <Navigate to={target} replace state={{ from }} />;
}
