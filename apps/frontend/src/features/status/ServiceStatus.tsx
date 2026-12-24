import { healthResponseSchema } from '@atc/shared';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ApiError, apiGet } from '../../services/api-client';

export function ServiceStatus() {
  const { t } = useTranslation();
  const { isPending, isFetching, error, refetch } = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: ({ signal }) => apiGet('/health/ready', healthResponseSchema, signal),
  });

  const code = error instanceof ApiError ? error.code : 'INTERNAL_ERROR';
  const message = isPending
    ? t('status.checking')
    : error
      ? t(`errors.${code}`)
      : t('status.ready');
  const dot = isPending ? 'bg-slate-400' : error ? 'bg-red-600' : 'bg-emerald-600';

  return (
    <section aria-label={t('status.label')} className="flex flex-wrap items-center gap-3">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
      <p role="status">{message}</p>
      {error && (
        <button
          type="button"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="rounded bg-aviation-600 px-3 py-1 text-white hover:bg-aviation-700 disabled:opacity-60"
        >
          {t('status.retry')}
        </button>
      )}
    </section>
  );
}
