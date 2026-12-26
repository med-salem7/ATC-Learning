import { type ReactNode, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** False until the first page is shown: the browser handles focus on a full load. */
let navigated = false;

/** The h1 of a page. Also names the tab and tells screen readers that the page changed. */
export function PageHeading({
  title,
  lang,
  children,
}: {
  title: string;
  lang?: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${title} | ${t('app.name')}`;
  }, [title, t]);

  useEffect(() => {
    if (navigated) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
    navigated = true;
  }, []);

  return (
    <header className="mb-8 max-w-[72ch] space-y-3">
      <h1
        ref={heading}
        lang={lang}
        tabIndex={-1}
        className="text-4xl leading-tight outline-none sm:text-5xl"
      >
        {title}
      </h1>
      {children}
    </header>
  );
}
