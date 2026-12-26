import { useTranslation } from 'react-i18next';
import type { ContentLanguage } from '../services/content-language';

const NAMES: Record<ContentLanguage, string> = { fr: 'Français', en: 'English' };

export function LanguageSwitch({
  language,
  onChange,
}: {
  language: ContentLanguage;
  onChange: (language: ContentLanguage) => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('common.contentLanguage')} className="flex">
      {(['fr', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={language === code}
          onClick={() => onChange(code)}
          className="min-h-11 border border-navy-500 bg-white px-4 not-first:border-s-0 first:rounded-s-md last:rounded-e-md hover:bg-aviation-50 aria-pressed:bg-navy-900 aria-pressed:font-bold aria-pressed:text-white"
        >
          {NAMES[code]}
        </button>
      ))}
    </div>
  );
}
