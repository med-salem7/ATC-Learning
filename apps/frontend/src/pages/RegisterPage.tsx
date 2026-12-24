import { registerSchema } from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Field, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { NewPasswordField } from '../features/auth/NewPasswordField';
import { api, noContent } from '../services/api-client';

export function RegisterPage() {
  const { t } = useTranslation();
  const register = useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      api('/auth/register', noContent, { method: 'POST', body }),
  });

  if (register.isSuccess) {
    return (
      <PageHeading key="sent" title={t('register.sentTitle')}>
        <p>{t('register.sent', { email: register.variables.email })}</p>
        <p>
          {t('register.notReceived')}{' '}
          <Link to="/verification-email" className="link">
            {t('verifyEmail.resend')}
          </Link>
        </p>
      </PageHeading>
    );
  }
  return (
    <>
      <PageHeading title={t('register.title')}>
        <p>{t('register.intro')}</p>
      </PageHeading>
      <Form schema={registerSchema} submitLabel={t('register.submit')} mutation={register}>
        {(invalid) => (
          <>
            <Field
              name="email"
              type="email"
              label={t('auth.email')}
              invalid={invalid('email')}
              autoComplete="email"
              required
            />
            <NewPasswordField name="password" invalid={invalid('password')} />
          </>
        )}
      </Form>
      <p className="mt-8">
        {t('register.haveAccount')}{' '}
        <Link to="/connexion" className="link">
          {t('login.title')}
        </Link>
      </p>
    </>
  );
}
