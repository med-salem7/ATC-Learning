import { DOCUMENTATION_MODULE, type ReferenceDocument } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import { Notice, QueryView } from '../components/feedback';
import { PageHeading } from '../components/PageHeading';
import { DocumentDetails } from '../features/documentation/DocumentDetails';
import { useDocuments } from '../features/learning/queries';
import { SubjectStrips } from '../features/learning/SubjectStrips';

export function DocumentationPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeading title={t('documentation.title')}>
        <p className="max-w-[72ch]">{t('documentation.intro')}</p>
      </PageHeading>
      <div className="space-y-12">
        <Notice tone="caution">
          <p>
            <strong>{t('documentation.independentTitle')}</strong> {t('documentation.independent')}
          </p>
        </Notice>
        <section aria-labelledby="sections-title" className="space-y-5">
          <h2 id="sections-title" className="text-2xl">
            {t('documentation.sections')}
          </h2>
          <SubjectStrips year={DOCUMENTATION_MODULE} />
        </section>
        <section aria-labelledby="register-title" className="space-y-6">
          <h2 id="register-title" className="text-2xl">
            {t('documentation.register')}
          </h2>
          <p className="max-w-[72ch]">{t('documentation.registerIntro')}</p>
          <QueryView query={useDocuments()}>
            {({ documents }) => (
              <>
                <Register
                  title={t('documentation.national')}
                  documents={documents.filter((d) => d.scope === 'NATIONAL')}
                />
                <Register
                  title={t('documentation.international')}
                  documents={documents.filter((d) => d.scope !== 'NATIONAL')}
                />
              </>
            )}
          </QueryView>
        </section>
      </div>
    </>
  );
}

function Register({ title, documents }: { title: string; documents: ReferenceDocument[] }) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg">{title}</h3>
      <ul className="grid gap-x-10 border-t border-mist-400 lg:grid-cols-2">
        {documents.map((document) => (
          <li key={document.key} className="space-y-2 border-b border-mist-400 py-4">
            <h4 className="font-semibold">{document.title}</h4>
            <DocumentDetails document={document} />
          </li>
        ))}
      </ul>
    </section>
  );
}
