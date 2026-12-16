import type { ReactNode } from 'react';
import {
  type AnalysisBlock,
  type AnalysisInline,
  codeIn,
  parseAnalysisInline,
  parseAnalysisText,
} from '../domain/analysisText';
import { isSafeAddress } from '../domain/article';
import { useT } from '../i18n/language';

const LINK_CLASS = 'break-words underline decoration-accent decoration-2 underline-offset-3';

/** A link to another site, or only its words when the address is not a safe one (FR5.5). */
export function OutsideLink({
  href,
  testId,
  children,
}: {
  href: string | null | undefined;
  testId: string;
  children: ReactNode;
}) {
  if (!href || !isSafeAddress(href)) return <>{children}</>;
  return (
    <a href={href} rel="noopener noreferrer" className={LINK_CLASS} data-testid={testId}>
      {children}
    </a>
  );
}

function Parts({ parts }: { parts: AnalysisInline[] }) {
  return parts.map((part, index) => {
    if (typeof part === 'string') return part;
    if (part.kind === 'code') {
      return (
        <code key={index} className="bg-surface-muted px-1 font-sans break-words">
          {part.text}
        </code>
      );
    }
    const children = <Parts parts={codeIn(part.children)} />;
    if (part.kind === 'strong') return <strong key={index}>{children}</strong>;
    if (part.kind === 'em') return <em key={index}>{children}</em>;
    return (
      <OutsideLink key={index} href={part.href} testId="analysis-text-link">
        {children}
      </OutsideLink>
    );
  });
}

function InlineText({ text }: { text: string }) {
  return <Parts parts={parseAnalysisInline(text)} />;
}

const HEADING_CLASSES = [
  'm-0 mt-4 font-sans text-3xl font-black',
  'm-0 mt-1.5 font-sans text-xl font-extrabold',
  'm-0 font-sans text-lg font-extrabold',
] as const;

interface BlockProps {
  block: AnalysisBlock;
  headingLevel: 2 | 3;
  tableName: string;
}

function Block({ block, headingLevel, tableName }: BlockProps) {
  switch (block.kind) {
    case 'heading': {
      // Three steps are enough to read by: # and ## are the first, #### to ###### the last.
      const step = block.level <= 2 ? 0 : block.level === 3 ? 1 : 2;
      const Heading = `h${headingLevel + step}` as 'h2' | 'h3' | 'h4' | 'h5';
      return (
        <Heading className={HEADING_CLASSES[step]}>
          <InlineText text={block.text} />
        </Heading>
      );
    }
    case 'list': {
      const items = block.items.map((item, index) => (
        <li key={index} className="mb-1.5 pl-1">
          <InlineText text={item} />
        </li>
      ));
      return block.ordered ? (
        <ol start={block.start} className="m-0 list-decimal pl-7">
          {items}
        </ol>
      ) : (
        <ul className="m-0 list-disc pl-7">{items}</ul>
      );
    }
    case 'quote':
      return (
        <blockquote className="m-0 border-l-4 border-accent pl-4">
          <InlineText text={block.text} />
        </blockquote>
      );
    case 'table':
      // Scrolls by itself, so that the page never does (NFR5). Focusable, for the arrow keys.
      return (
        <div
          role="group"
          aria-label={tableName}
          tabIndex={0}
          className="max-w-full overflow-x-auto font-sans"
          data-testid="analysis-table"
        >
          <table className="min-w-full border-collapse text-base font-medium">
            <thead>
              <tr>
                {block.header.map((cell, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="border-b-2 border-ink px-3 py-2 text-left font-extrabold"
                  >
                    <InlineText text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td
                      key={column}
                      className="min-w-28 border-b border-border px-3 py-2 align-top"
                    >
                      <InlineText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'paragraph':
      return (
        <p className="m-0">
          <InlineText text={block.text} />
        </p>
      );
  }
}

/** The text of an analysis. It comes from another site: HTML in it is shown as text (FR5.5). */
export function AnalysisText({
  body,
  headingLevel,
}: {
  body: string;
  /** The level of the text's first headings: the one after the heading that stands above the text. */
  headingLevel: 2 | 3;
}) {
  const t = useT();
  const blocks = parseAnalysisText(body);
  return (
    <div className="article-body flex min-w-0 flex-col gap-4" data-testid="analysis-text">
      {blocks.map((block, index) => (
        <Block
          key={index}
          block={block}
          headingLevel={headingLevel}
          tableName={t('analysis.table', {
            number: blocks.slice(0, index + 1).filter(({ kind }) => kind === 'table').length,
          })}
        />
      ))}
    </div>
  );
}
