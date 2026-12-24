import { emailOnlySchema } from '@atc/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Notice } from '../../components/feedback';
import { Field, Form } from '../../components/form';
import { api, noContent } from '../../services/api-client';

/** Asks for a new emailed link. The answer never tells whether the account exists. */
export function LinkRequestForm({
  path,
  submitLabel,
  sentMessage,
}: {
  path: '/auth/resend-verification' | '/auth/password/forgot';
  submitLabel: string;
  sentMessage: string;
}) {
  const { t } = useTranslation();
  const request = useMutation({
    mutationFn: (body: { email: string }) => api(path, noContent, { method: 'POST', body }),
  });
  if (request.isSuccess) {
    return (
      <Notice tone="success" role="status">
        <p>{sentMessage}</p>
      </Notice>
    );
  }
  return (
    <Form schema={emailOnlySchema} submitLabel={submitLabel} mutation={request}>
      {(invalid) => (
        <Field
          name="email"
          type="email"
          label={t('auth.email')}
          invalid={invalid('email')}
          autoComplete="email"
          required
        />
      )}
    </Form>
  );
}
