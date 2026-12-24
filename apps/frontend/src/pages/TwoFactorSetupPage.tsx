import {
  totpSchema,
  totpSetupResponseSchema,
  type TotpVerifyResponse,
  totpVerifyResponseSchema,
} from '@atc/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryView } from '../components/feedback';
import { CodeField, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { RecoveryCodes } from '../features/auth/RecoveryCodes';
import { useAdoptSession } from '../features/auth/session';
import { api, setCsrfToken } from '../services/api-client';

export function TwoFactorSetupPage() {
  const { t } = useTranslation();
  const adoptSession = useAdoptSession();
  const [activated, setActivated] = useState<TotpVerifyResponse>();
  const setup = useQuery({
    queryKey: ['2fa-setup'],
    queryFn: ({ signal }) =>
      api('/auth/2fa/setup', totpSetupResponseSchema, { method: 'POST', signal }),
    // One secret per visit, and none left in memory afterwards.
    staleTime: Infinity,
    gcTime: 0,
  });
  const activate = useMutation({
    mutationFn: (body: { code: string }) =>
      api('/auth/2fa/verify', totpVerifyResponseSchema, { method: 'POST', body }),
    onSuccess: (session) => {
      setCsrfToken(session.csrfToken);
      setActivated(session);
    },
  });

  if (activated) {
    return (
      <>
        <PageHeading key="codes" title={t('recovery.title')} />
        {/* The session is adopted only now: doing it earlier would leave this page. */}
        <RecoveryCodes
          codes={activated.recoveryCodes ?? []}
          onDone={() => adoptSession(activated)}
        />
      </>
    );
  }
  return (
    <>
      <PageHeading title={t('setup.title')}>
        <p>{t('setup.intro')}</p>
      </PageHeading>
      <QueryView query={setup}>
        {({ qrCodeDataUrl, manualKey }) => (
          <ol className="list-decimal space-y-8 ps-6">
            <li className="space-y-4 ps-2">
              <p>{t('setup.scan')}</p>
              <img src={qrCodeDataUrl} alt={t('setup.qrAlt')} className="size-52 bg-white" />
              <details>
                <summary className="link cursor-pointer">{t('setup.manual')}</summary>
                <p className="mt-3 max-w-md break-all bg-mist-200 p-3">
                  <code className="font-sans">{manualKey}</code>
                </p>
              </details>
            </li>
            <li className="space-y-4 ps-2">
              <p>{t('setup.enter')}</p>
              <Form schema={totpSchema} submitLabel={t('setup.submit')} mutation={activate}>
                {(invalid) => <CodeField invalid={invalid('code')} />}
              </Form>
            </li>
          </ol>
        )}
      </QueryView>
    </>
  );
}
