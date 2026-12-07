import { renderMarkdown } from '@ltwnc/shared/markdown';
/** Uses exactly the same safe renderer as the public API. Loaded only in preview. */
export function MarkdownPreview({
  content,
  emptyText = '',
}: {
  content: string | null | undefined;
  emptyText?: string;
}) {
  const html = renderMarkdown(content?.trim() || null);
  if (!html) return emptyText ? <p className="text-sm text-slate-500">{emptyText}</p> : null;
  return <div className="prose space-y-2" dangerouslySetInnerHTML={{ __html: html }} />;
}
