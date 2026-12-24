import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

export const SESSION_KEY = ['session'] as const;

/** Client errors (4xx) will not change on retry. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status !== undefined && error.status < 500) return false;
  return failureCount < 2;
}

export function createQueryClient(): QueryClient {
  /** The server no longer agrees with our idea of the session: ask it again. */
  const onError = (error: Error) => {
    if (!(error instanceof ApiError)) return;
    if (error.code === 'CSRF_REJECTED') {
      // Another tab changed the session, perhaps to another student: reload everything.
      void client.resetQueries();
    } else if (error.code === 'UNAUTHENTICATED' || error.code === 'TWO_FACTOR_REQUIRED') {
      void client.invalidateQueries({ queryKey: SESSION_KEY });
    }
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: { queries: { retry: shouldRetry } },
  });
  return client;
}
