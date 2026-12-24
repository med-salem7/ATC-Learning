import { useTranslation } from 'react-i18next';
import { ServiceStatus } from '../features/status/ServiceStatus';

export function HomePage() {
  const { t } = useTranslation();
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('home.title')}</h1>
      <p className="text-lg text-navy-700">{t('home.intro')}</p>
      <p className="border-s-4 border-aviation-600 bg-white px-4 py-3">{t('home.construction')}</p>
      <ServiceStatus />
    </div>
  );
}
