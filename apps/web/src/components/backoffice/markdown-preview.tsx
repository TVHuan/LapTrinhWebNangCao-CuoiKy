import { Fragment } from 'react';

import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-slate-100 px-1 py-0.5 text-xs dark:bg-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(part);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#087f6b] underline hover:text-[#066956]"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

/**
 * Safe Markdown renderer that produces React nodes directly (no raw HTML injection).
 * Supports headings (#, ##, ###), bullet lists (- / *), bold, inline code, and http(s) links.
 */
export function MarkdownPreview({
  content,
  emptyText = '',
}: {
  content: string | null | undefined;
  emptyText?: string;
}) {
  const trimmed = content?.trim();
  if (!trimmed) {
    return emptyText ? <p className="text-sm text-slate-500">{emptyText}</p> : null;
  }

  const lines = trimmed.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${index}`);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(`list-${index}`);
    if (line.startsWith('### ')) {
      blocks.push(
        <h4 key={index} className="text-sm font-semibold">
          {renderInline(line.slice(4))}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      blocks.push(
        <h3 key={index} className="text-base font-semibold">
          {renderInline(line.slice(3))}
        </h3>,
      );
    } else if (line.startsWith('# ')) {
      blocks.push(
        <h2 key={index} className="text-lg font-bold">
          {renderInline(line.slice(2))}
        </h2>,
      );
    } else {
      blocks.push(
        <p key={index} className="text-sm leading-relaxed">
          {renderInline(line)}
        </p>,
      );
    }
  });
  flushList('list-end');

  return <div className="space-y-2">{blocks}</div>;
}
