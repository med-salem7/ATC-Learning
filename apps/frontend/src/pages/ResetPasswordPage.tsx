import { resetPasswordSchema } from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '../components/Button';
import { Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { NewPasswordField } from '../features/auth/NewPasswordField';
import { useLinkToken } from '../features/auth/useLinkToken';
import { api, errorCodeOf, noContent } from '../services/api-client';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const token = useLinkToken();
  const reset = useMutation({
    mutationFn: (body: { token: string; newPassword: string }) =>
      api('/auth/password/reset', noContent, { method: 'POST', body }),
  });

  if (reset.isSuccess) {
    return (
      <>
        <PageHeading key="done" title={t('reset.doneTitle')}>
          <p>{t('reset.done')}</p>
        </PageHeading>
        <ButtonLink to="/connexion">{t('login.submit')}</ButtonLink>
      </>
    );
  }
  if (!token || errorCodeOf(reset.error) === 'TOKEN_INVALID') {
    return (
      <>
        <PageHeading key="invalid" title={t('reset.title')}>
          <p>{t('errors.TOKEN_INVALID')}</p>
        </PageHeading>
        <ButtonLink to="/mot-de-passe-oublie">{t('forgot.submit')}</ButtonLink>
      </>
    );
  }
  return (
    <>
      <PageHeading title={t('reset.title')} />
      <Form
        schema={resetPasswordSchema}
        extra={{ token }}
        submitLabel={t('reset.submit')}
        mutation={reset}
      >
        {(invalid) => <NewPasswordField name="newPassword" invalid={invalid('newPassword')} />}
      </Form>
    </>
  );
}
