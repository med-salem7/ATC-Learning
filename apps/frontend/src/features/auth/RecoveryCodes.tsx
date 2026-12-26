import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Notice } from '../../components/feedback';

/** The only time the codes are visible: the student confirms having kept them. */
export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([codes.join('\n')], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = t('recovery.fileName');
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Notice tone="caution">
        <p>{t('recovery.once')}</p>
      </Notice>
      <ul
        aria-label={t('recovery.listLabel')}
        className="grid max-w-xl gap-x-8 gap-y-2 rounded-lg bg-navy-900 p-5 text-lg text-white sm:grid-cols-2"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={download}>
          {t('recovery.download')}
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            void navigator.clipboard.writeText(codes.join('\n')).then(() => setCopied(true))
          }
        >
          {t('recovery.copy')}
        </Button>
        <span role="status">{copied && t('recovery.copied')}</span>
      </div>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-5 accent-aviation-600"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
        />
        {t('recovery.confirm')}
      </label>
      <Button disabled={!saved} onClick={onDone}>
        {t('common.continue')}
      </Button>
    </div>
  );
}
