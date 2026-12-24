import { loginSchema, sessionResponseSchema } from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Field, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { useAdoptSession } from '../features/auth/session';
import { api, errorCodeOf } from '../services/api-client';

export function LoginPage() {
  const { t } = useTranslation();
  const adoptSession = useAdoptSession();
  const login = useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      api('/auth/login', sessionResponseSchema, { method: 'POST', body }),
    onSuccess: adoptSession,
  });

  return (
    <>
      <PageHeading title={t('login.title')} />
      <Form schema={loginSchema} submitLabel={t('login.submit')} mutation={login}>
        {(invalid) => (
          <>
            <Field
              name="email"
              type="email"
              label={t('auth.email')}
              invalid={invalid('email')}
              autoComplete="username"
              required
            />
            <Field
              name="password"
              type="password"
              label={t('auth.password')}
              invalid={invalid('password')}
              autoComplete="current-password"
              required
            />
          </>
        )}
      </Form>
      <ul className="mt-8 space-y-2">
        {errorCodeOf(login.error) === 'EMAIL_NOT_VERIFIED' && (
          <li>
            <Link to="/verification-email" className="link">
              {t('verifyEmail.resend')}
            </Link>
          </li>
        )}
        <li>
          <Link to="/mot-de-passe-oublie" className="link">
            {t('forgot.title')}
          </Link>
        </li>
        <li>
          {t('login.noAccount')}{' '}
          <Link to="/inscription" className="link">
            {t('register.title')}
          </Link>
        </li>
      </ul>
    </>
  );
}
