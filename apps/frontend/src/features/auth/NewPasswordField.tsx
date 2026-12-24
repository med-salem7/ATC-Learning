import { useTranslation } from 'react-i18next';
import { Field } from '../../components/form';

/** New password with its rules. The server also refuses common and leaked passwords. */
export function NewPasswordField({
  name,
  invalid,
}: {
  name: 'password' | 'newPassword';
  invalid: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Field
      name={name}
      type="password"
      label={name === 'password' ? t('auth.password') : t('auth.newPassword')}
      hint={t('auth.passwordRules')}
      invalid={invalid}
      autoComplete="new-password"
      required
    />
  );
}
