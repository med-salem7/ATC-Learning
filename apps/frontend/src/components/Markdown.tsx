import type { ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Arabic paragraphs and cells: read from the right, in the right voice. */
const direction = (children: ReactNode) =>
  typeof children === 'string' && /^\s*\p{Script=Arabic}/u.test(children)
    ? ({ lang: 'ar', dir: 'rtl' } as const)
    : {};

const components: Components = {
  p: ({ children }) => <p {...direction(children)}>{children}</p>,
  td: ({ style, children }) => (
    <td style={style} {...direction(children)}>
      {children}
    </td>
  ),
  // Wide tables scroll inside the page, also with the keyboard.
  table: ({ children }) => (
    <div className="overflow-x-auto" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
  a: ({ href, children }) => (
    <a href={href} className="link" rel="noreferrer">
      {children}
    </a>
  ),
};

/** Raw HTML in the source is dropped and unsafe link protocols are removed. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {children}
      </ReactMarkdown>
    </div>
  );
}
