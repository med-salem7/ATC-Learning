import { type LessonResponse, visualizationKeySchema } from '@atc/shared';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Button, ButtonLink } from '../components/Button';
import { ErrorNotice, Loading, Notice, QueryView } from '../components/feedback';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { Markdown } from '../components/Markdown';
import { PageHeading } from '../components/PageHeading';
import { DocumentDetails } from '../features/documentation/DocumentDetails';
import { useLesson, useLessonFlag, useSubjectLessons } from '../features/learning/queries';
import { sectionId, useReadingProgress } from '../features/learning/useReadingProgress';
import { type ContentLanguage, useContentLanguage } from '../services/content-language';
import { formatDate } from '../services/format';

const Visualization = lazy(() => import('../three/Visualization'));

export function LessonPage() {
  const { slug = '' } = useParams();
  return (
    <QueryView query={useLesson(slug)}>
      {(lesson) => <Lesson key={lesson.slug} lesson={lesson} />}
    </QueryView>
  );
}

function Lesson({ lesson }: { lesson: LessonResponse }) {
  const { t } = useTranslation();
  const { language, choose } = useContentLanguage(lesson.titleEn !== null);
  const title = (language === 'en' && lesson.titleEn) || lesson.title;
  const sections = lesson.sections.map((section) => ({
    ...section,
    ...(language === 'en' && section.english),
  }));
  // Where the previous visit ended; later saves must not move the link.
  const [resumeAt] = useState(lesson.completed ? null : lesson.lastSectionPosition);
  const resume = sections.find((s) => s.position === resumeAt && s.position > 1);
  const current = useReadingProgress(
    lesson.slug,
    lesson.sections.map((section) => section.position),
  );
  const contents = (
    <ol lang={language}>
      {sections.map(({ position, title }) => (
        <li key={position}>
          <a
            href={`#${sectionId(position)}`}
            aria-current={position === current ? 'location' : undefined}
            className="block border-s-4 border-mist-200 px-3 py-2 hover:border-mist-400 hover:bg-aviation-50 current:border-sign current:bg-white current:font-bold"
          >
            {title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <article>
      <Link
        to={`/matieres/${lesson.yearNumber}/${lesson.subjectSlug}`}
        className="link mb-4 inline-block"
      >
        {lesson.subjectTitle}
      </Link>
      <PageHeading title={title} lang={language}>
        <p>{t('lesson.minutes', { count: lesson.estimatedMinutes })}</p>
      </PageHeading>
      <div className="mb-8 space-y-5">
        {lesson.reviewStatus === 'DRAFT_UNREVIEWED' ? (
          <Notice tone="caution">
            <p>
              <strong>{t('lesson.draftTitle')}</strong> {t('lesson.draft')}
            </p>
          </Notice>
        ) : (
          <p className="text-navy-700">
            {t('lesson.reviewed', {
              by: lesson.reviewedBy,
              on: lesson.reviewedOn && formatDate(lesson.reviewedOn),
            })}
          </p>
        )}
        {resume && (
          <p>
            <a href={`#${sectionId(resume.position)}`} className="link">
              {t('lesson.resume', { section: resume.title })}
            </a>
          </p>
        )}
        <div className="flex flex-wrap items-start gap-3">
          <BookmarkButton lesson={lesson} />
          {lesson.titleEn !== null && <LanguageSwitch language={language} onChange={choose} />}
        </div>
      </div>

      <div className="gap-12 xl:grid xl:grid-cols-[minmax(0,1fr)_16rem]">
        <nav aria-label={t('lesson.contents')} className="mb-8 text-base xl:order-last">
          <details className="panel p-3 xl:hidden">
            <summary className="cursor-pointer font-bold">{t('lesson.contents')}</summary>
            <div className="mt-2">{contents}</div>
          </details>
          <div className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto xl:block">
            <p className="mb-3 font-semibold">{t('lesson.contents')}</p>
            {contents}
          </div>
        </nav>
        <div className="min-w-0 space-y-14">
          {sections.map((section) => (
            <section
              key={section.position}
              id={sectionId(section.position)}
              aria-labelledby={`${sectionId(section.position)}-title`}
              className="scroll-mt-6 space-y-4"
            >
              <h2 id={`${sectionId(section.position)}-title`} className="text-3xl" lang={language}>
                {section.title}
              </h2>
              {section.requiresVerification && (
                <p className="max-w-[72ch] text-sm">
                  <strong className="tag">{t('lesson.verify')}</strong>
                  {t('lesson.verifyDetail')}
                </p>
              )}
              <div lang={language}>
                <Markdown>{section.bodyMarkdown}</Markdown>
              </div>
              <SectionVisualization name={section.visualizationKey} language={language} />
            </section>
          ))}
          <References resources={lesson.resources} />
          <LessonEnd lesson={lesson} />
        </div>
      </div>
    </article>
  );
}

function SectionVisualization({
  name,
  language,
}: {
  name: string | null;
  language: ContentLanguage;
}) {
  // A page opened before an update may not know a new module: the text stands on its own.
  const { data } = visualizationKeySchema.safeParse(name);
  if (!data) return null;
  return (
    <Suspense fallback={<Loading />}>
      <Visualization name={data} language={language} />
    </Suspense>
  );
}

function BookmarkButton({ lesson }: { lesson: LessonResponse }) {
  const { t } = useTranslation();
  const bookmark = useLessonFlag(lesson.slug, 'bookmark');
  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        disabled={bookmark.isPending}
        onClick={() => bookmark.mutate(!lesson.bookmarked)}
      >
        {lesson.bookmarked ? t('lesson.removeBookmark') : t('lesson.addBookmark')}
      </Button>
      {bookmark.error && <ErrorNotice error={bookmark.error} />}
    </div>
  );
}

function References({ resources }: Pick<LessonResponse, 'resources'>) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="references-title" className="max-w-[72ch] space-y-4">
      <h2 id="references-title" className="text-3xl">
        {t('lesson.references')}
      </h2>
      <ul className="space-y-4">
        {resources.map((resource) => (
          <li key={resource.citation} className="border-s-4 border-mist-400 ps-4">
            <p>
              <strong>{t(`lesson.scope.${resource.scope}`)}</strong> {resource.citation}
            </p>
            {resource.document && <DocumentDetails document={resource.document} />}
            {resource.edition && <p className="text-sm text-navy-700">{resource.edition}</p>}
            {resource.verifiedOn && (
              <p className="text-sm text-navy-700">
                {t('lesson.consultedOn', { date: formatDate(resource.verifiedOn) })}
              </p>
            )}
            {resource.url && (
              <a href={resource.url} className="link text-sm" rel="noreferrer">
                {t('lesson.openSource')}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function LessonEnd({ lesson }: { lesson: LessonResponse }) {
  const { t } = useTranslation();
  const completion = useLessonFlag(lesson.slug, 'completion');
  const { data } = useSubjectLessons(lesson.subjectSlug);
  const siblings = data?.lessons ?? [];
  const next = siblings[siblings.findIndex(({ slug }) => slug === lesson.slug) + 1];
  return (
    <div className="panel space-y-5 p-6">
      <p role="status" className="font-bold">
        {lesson.completed ? t('lesson.completed') : t('lesson.finishPrompt')}
      </p>
      {completion.error && <ErrorNotice error={completion.error} />}
      <div className="flex flex-wrap gap-3">
        <Button
          variant={lesson.completed ? 'secondary' : 'primary'}
          disabled={completion.isPending}
          onClick={() => completion.mutate(!lesson.completed)}
        >
          {lesson.completed ? t('lesson.undoCompletion') : t('lesson.markCompleted')}
        </Button>
        {next ? (
          <ButtonLink variant="secondary" to={`/lecons/${next.slug}`}>
            {t('lesson.next', { title: next.title })}
          </ButtonLink>
        ) : (
          <ButtonLink
            variant="secondary"
            to={`/matieres/${lesson.yearNumber}/${lesson.subjectSlug}`}
          >
            {t('lesson.backToSubject')}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
