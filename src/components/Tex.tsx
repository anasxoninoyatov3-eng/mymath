import { memo, Fragment } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export const Formula = memo(({ tex, block = false }: { tex: string; block?: boolean }) => (
  <span
    className={block ? 'block overflow-x-auto py-1' : undefined}
    dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false, displayMode: block }) }}
  />
));

/** Plain text with inline $...$ math. */
export const Tex = memo(({ children, className }: { children: string; className?: string }) => (
  <span className={className}>
    {children.split(/(\$[^$]+\$)/g).map((part, i) =>
      part.startsWith('$') && part.endsWith('$') && part.length > 1
        ? <Formula key={i} tex={part.slice(1, -1)} />
        : <Fragment key={i}>{part}</Fragment>,
    )}
  </span>
));
