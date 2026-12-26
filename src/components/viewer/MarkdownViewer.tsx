import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useMemo } from 'react';

interface MarkdownViewerProps {
  markdown: string;
  basePath: string;
  onOpenRelativePath?: (resolvedPath: string) => void;
}

function resolveRelative(baseFilePath: string, relHref: string): string {
  if (/^(https?:|mailto:|#|data:)/i.test(relHref)) return relHref;
  const cleanHref = relHref.split('#')[0];
  const baseParts = baseFilePath.split('/').slice(0, -1);
  for (const seg of cleanHref.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') baseParts.pop();
    else baseParts.push(seg);
  }
  return baseParts.join('/');
}

export function MarkdownViewer({
  markdown,
  basePath,
  onOpenRelativePath,
}: MarkdownViewerProps) {
  const html = useMemo(() => {
    const raw = marked.parse(markdown, { async: false }) as string;
    const doc = new DOMParser().parseFromString(raw, 'text/html');

    doc.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src');
      if (src && !/^(https?:|data:)/i.test(src)) {
        img.setAttribute('src', encodeURI(resolveRelative(basePath, src)));
      }
    });

    doc.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href');
      if (!href) return;
      if (/^https?:/i.test(href)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      } else if (!href.startsWith('#')) {
        a.setAttribute('data-internal-path', resolveRelative(basePath, href));
      }
    });

    return DOMPurify.sanitize(doc.body.innerHTML, {
      ADD_ATTR: ['target', 'rel', 'data-internal-path'],
    });
  }, [markdown, basePath]);

  return (
    <div
      className="prose"
      onClick={(e) => {
        const anchor = (e.target as HTMLElement).closest('a[data-internal-path]');
        if (anchor && onOpenRelativePath) {
          const target = anchor.getAttribute('data-internal-path');
          if (target) {
            e.preventDefault();
            onOpenRelativePath(target);
          }
        }
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
