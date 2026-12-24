import { useTranslation } from 'react-i18next';
import { PageHeading } from '../components/PageHeading';
import { LinkRequestForm } from '../features/auth/LinkRequestForm';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeading title={t('forgot.title')}>
        <p>{t('forgot.intro')}</p>
      </PageHeading>
      <LinkRequestForm
        path="/auth/password/forgot"
        submitLabel={t('forgot.submit')}
        sentMessage={t('forgot.sent')}
      />
    </>
  );
}
