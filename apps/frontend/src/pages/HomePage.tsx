import { useTranslation } from 'react-i18next';
import { ButtonLink } from '../components/Button';
import { PageHeading } from '../components/PageHeading';
import { useSession } from '../features/auth/session';
import { ServiceStatus } from '../features/status/ServiceStatus';
import { HeroModule } from '../three/HeroModule';

export function HomePage() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  return (
    <div className="space-y-14">
      <div className="grid items-center gap-10 lg:grid-cols-[2fr_3fr]">
        <div>
          <PageHeading title={t('home.title')}>
            <p className="text-lg">{t('home.intro')}</p>
          </PageHeading>
          {session?.stage === 'FULL' ? (
            <ButtonLink to="/tableau-de-bord">{t('home.open')}</ButtonLink>
          ) : (
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/inscription">{t('register.title')}</ButtonLink>
              <ButtonLink variant="secondary" to="/connexion">
                {t('login.submit')}
              </ButtonLink>
            </div>
          )}
        </div>
        <HeroModule />
      </div>
      <section aria-labelledby="content-title" className="space-y-4">
        <h2 id="content-title" className="text-2xl">
          {t('home.programme')}
        </h2>
        <dl className="bay">
          {(['1', '2', '3'] as const).map((year) => (
            <div key={year} className="strip" data-state="todo">
              <dt className="px-4 pt-3 font-bold sm:w-80 sm:py-3">{t(`years.${year}`)}</dt>
              <dd className="flex-1 border-mist-200 px-4 pb-3 sm:border-s sm:pt-3">
                {t(`home.year.${year}`)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="max-w-[72ch]">{t('home.module')}</p>
        <p className="max-w-[72ch]">{t('home.draft')}</p>
      </section>
      <ServiceStatus />
    </div>
  );
}
