import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">{t('notFound.title')}</h1>
      <Link to="/" className="text-aviation-700 underline">
        {t('notFound.back')}
      </Link>
    </div>
  );
}
