import type { ReferenceDocument } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../../services/format';

const TONES: Record<ReferenceDocument['status'], string> = {
  VERIFIED: 'bg-emerald-50 border-emerald-700',
  UNVERIFIED: 'bg-sign border-sign',
  RECHECK: 'bg-sign-soft border-sign',
  OUTDATED: 'bg-red-50 border-red-700',
};

/** Source, dates and verification status of a document. What nobody recorded is said as such. */
export function DocumentDetails({ document }: { document: ReferenceDocument }) {
  const { t } = useTranslation();
  const unknown = t('documentation.unknown');
  const facts = [
    ['source', document.source],
    ['revision', document.revision ?? unknown],
    ['publishedOn', document.publishedOn ? formatDate(document.publishedOn) : unknown],
    ...(document.effectiveOn ? [['effectiveOn', formatDate(document.effectiveOn)] as const] : []),
    [
      'verifiedOn',
      document.verifiedOn ? formatDate(document.verifiedOn) : t('documentation.never'),
    ],
  ] as const;
  return (
    <div className="space-y-2 text-sm">
      <p>
        <strong className={`inline-block border-2 px-2 py-0.5 ${TONES[document.status]}`}>
          {t(`documentation.status.${document.status}`)}
        </strong>
      </p>
      <dl className="grid gap-x-4 sm:grid-cols-[12rem_1fr]">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-navy-700">{t(`documentation.${name}`)}</dt>
            <dd className="mb-2 sm:mb-0">{value}</dd>
          </div>
        ))}
      </dl>
      {document.url && (
        <a href={document.url} className="link inline-block" rel="noreferrer">
          {t('lesson.openSource')}
        </a>
      )}
    </div>
  );
}
