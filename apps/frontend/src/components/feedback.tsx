import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorCodeOf } from '../services/api-client';
import { Button } from './Button';

export function Loading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="py-8 text-navy-500">
      {t('common.loading')}
    </p>
  );
}

const TONES = {
  error: 'border-red-700 bg-red-50',
  success: 'border-emerald-700 bg-emerald-50',
  caution: 'border-sign bg-sign-soft',
  info: 'border-aviation-600 bg-aviation-100',
};

export function Notice({
  tone,
  role,
  children,
}: {
  tone: keyof typeof TONES;
  role?: 'alert' | 'status';
  children: ReactNode;
}) {
  return (
    <div
      role={role}
      className={`max-w-[72ch] space-y-3 rounded-md border-s-4 px-4 py-3 ${TONES[tone]}`}
    >
      {children}
    </div>
  );
}

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <Notice tone="error" role="alert">
      <p>{t(`errors.${errorCodeOf(error)}`)}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </Notice>
  );
}

/** Loading and error states of a query, so that pages only describe the data. */
export function QueryView<T>({
  query,
  children,
}: {
  query: { data: T | undefined; error: Error | null; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) return <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />;
  return <Loading />;
}
