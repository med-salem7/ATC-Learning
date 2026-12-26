import type { ReactNode } from 'react';
import type { ContentLanguage } from '../../services/content-language';

/** Dark frame of the documentation tools, like the one around the 3D modules. */
export const ToolFigure = ({
  language,
  notice,
  children,
}: {
  language: ContentLanguage;
  notice: string;
  children: ReactNode;
}) => (
  <figure
    lang={language}
    className="on-dark space-y-5 rounded-lg bg-navy-900 p-4 text-white sm:p-5"
  >
    {children}
    <figcaption className="text-sm">{notice}</figcaption>
  </figure>
);
