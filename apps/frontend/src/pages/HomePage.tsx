import { useTranslation } from 'react-i18next';
import { ButtonLink } from '../components/Button';
import { DuskPicture } from '../components/DuskPicture';
import { PageHeading } from '../components/PageHeading';
import { useSession } from '../features/auth/session';
import { ServiceStatus } from '../features/status/ServiceStatus';
import { HeroModule } from '../three/HeroModule';

const WIDTH = 'mx-auto max-w-6xl px-4 sm:px-8';

export function HomePage() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  return (
    <>
      <div className="on-dark relative bg-navy-950 text-white lg:h-[min(40rem,calc(100dvh-5rem))] lg:min-h-120">
        <DuskPicture
          sizes="(min-width: 64rem) 100vw, 160vw"
          className="aspect-3/2 w-full object-[72%_50%] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full lg:object-[70%_60%]"
        />
        <div className={`relative flex h-full items-center py-10 ${WIDTH}`}>
          <div className="lg:max-w-lg">
            <PageHeading title={t('home.title')}>
              <p className="text-xl leading-8">{t('home.intro')}</p>
            </PageHeading>
            {session?.stage === 'FULL' ? (
              <ButtonLink variant="sign" to="/tableau-de-bord">
                {t('home.open')}
              </ButtonLink>
            ) : (
              <div className="flex flex-wrap gap-3">
                <ButtonLink variant="sign" to="/inscription">
                  {t('register.title')}
                </ButtonLink>
                <ButtonLink variant="outline" to="/connexion">
                  {t('login.submit')}
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      </div>

      <section aria-labelledby="programme-title" className={`py-16 lg:py-20 ${WIDTH}`}>
        <h2 id="programme-title" className="mb-8 text-4xl">
          {t('home.programme')}
        </h2>
        <dl className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          {(['1', '2', '3'] as const).map((year) => (
            <div key={year} className="border-t-2 border-navy-900 pt-4">
              <dt className="mb-2 font-display text-2xl font-semibold">{t(`years.${year}`)}</dt>
              <dd className="text-navy-700">{t(`home.year.${year}`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="scenes-title" className="border-y border-mist-200 bg-white">
        <div className={`grid items-center gap-10 py-16 lg:grid-cols-[2fr_3fr] lg:py-20 ${WIDTH}`}>
          <div className="space-y-4">
            <h2 id="scenes-title" className="text-4xl">
              {t('home.scenesTitle')}
            </h2>
            <p>{t('home.scenes')}</p>
            <p>{t('home.module')}</p>
          </div>
          <HeroModule />
        </div>
      </section>

      <div className={`flex flex-wrap items-start justify-between gap-x-12 gap-y-6 py-10 ${WIDTH}`}>
        <p className="max-w-[60ch]">{t('home.draft')}</p>
        <ServiceStatus />
      </div>
    </>
  );
}
