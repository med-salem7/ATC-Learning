import { verifyEmailSchema } from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '../components/Button';
import { Field, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { LinkRequestForm } from '../features/auth/LinkRequestForm';
import { useLinkToken } from '../features/auth/useLinkToken';
import { api, errorCodeOf, noContent } from '../services/api-client';

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const token = useLinkToken();
  const verify = useMutation({
    mutationFn: (body: { token: string; password: string }) =>
      api('/auth/verify-email', noContent, { method: 'POST', body }),
  });

  if (verify.isSuccess) {
    return (
      <>
        <PageHeading key="done" title={t('verifyEmail.doneTitle')}>
          <p>{t('verifyEmail.done')}</p>
        </PageHeading>
        <ButtonLink to="/connexion">{t('login.submit')}</ButtonLink>
      </>
    );
  }
  if (!token || errorCodeOf(verify.error) === 'TOKEN_INVALID') {
    return (
      <>
        <PageHeading key="resend" title={t('verifyEmail.resend')}>
          <p>{token ? t('errors.TOKEN_INVALID') : t('verifyEmail.resendIntro')}</p>
        </PageHeading>
        <LinkRequestForm
          path="/auth/resend-verification"
          submitLabel={t('verifyEmail.resend')}
          sentMessage={t('verifyEmail.resent')}
        />
      </>
    );
  }
  return (
    <>
      <PageHeading title={t('verifyEmail.title')}>
        <p>{t('verifyEmail.intro')}</p>
      </PageHeading>
      <Form
        schema={verifyEmailSchema}
        extra={{ token }}
        submitLabel={t('verifyEmail.submit')}
        mutation={verify}
      >
        {(invalid) => (
          <Field
            name="password"
            type="password"
            label={t('auth.password')}
            invalid={invalid('password')}
            autoComplete="current-password"
            required
          />
        )}
      </Form>
    </>
  );
}
