import {
  type RecoveryResponse,
  recoveryResponseSchema,
  recoverySchema,
  sessionResponseSchema,
  totpSchema,
} from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { CodeField, Field, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { useAdoptSession } from '../features/auth/session';
import { api, setCsrfToken } from '../services/api-client';

export function TwoFactorPage() {
  const { t } = useTranslation();
  const adoptSession = useAdoptSession();
  const [useRecovery, setUseRecovery] = useState(false);
  const [recovered, setRecovered] = useState<RecoveryResponse>();
  const verify = useMutation({
    mutationFn: (body: { code: string }) =>
      api('/auth/2fa/verify', sessionResponseSchema, { method: 'POST', body }),
    onSuccess: adoptSession,
  });
  const recover = useMutation({
    mutationFn: (body: { recoveryCode: string }) =>
      api('/auth/recovery', recoveryResponseSchema, { method: 'POST', body }),
    onSuccess: (session) => {
      setCsrfToken(session.csrfToken);
      setRecovered(session);
    },
  });

  if (recovered) {
    return (
      <>
        <PageHeading key="used" title={t('recovery.usedTitle')}>
          <p>{t('recovery.remaining', { count: recovered.remainingRecoveryCodes })}</p>
          <p>{t('recovery.renewAdvice')}</p>
        </PageHeading>
        <Button onClick={() => adoptSession(recovered)}>{t('common.continue')}</Button>
      </>
    );
  }
  return (
    <>
      <PageHeading title={t('twoFactor.title')}>
        <p>{useRecovery ? t('twoFactor.recoveryIntro') : t('twoFactor.intro')}</p>
      </PageHeading>
      {useRecovery ? (
        <Form
          key="recovery"
          schema={recoverySchema}
          submitLabel={t('login.submit')}
          mutation={recover}
        >
          {(invalid) => (
            <Field
              name="recoveryCode"
              label={t('twoFactor.recoveryCode')}
              invalid={invalid('recoveryCode')}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          )}
        </Form>
      ) : (
        <Form key="code" schema={totpSchema} submitLabel={t('login.submit')} mutation={verify}>
          {(invalid) => <CodeField invalid={invalid('code')} />}
        </Form>
      )}
      <button type="button" className="link mt-8" onClick={() => setUseRecovery(!useRecovery)}>
        {useRecovery ? t('twoFactor.useApp') : t('twoFactor.useRecovery')}
      </button>
    </>
  );
}
