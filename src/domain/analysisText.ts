// Reads the text of an analysis from another site (FR5.5). It has headings on several levels and
// tables, which Torgny's own articles do not have, and a heading may stand right above its text.
// So it has its own small parser, and the one for articles stays as it is. Bold, italics and links
// are read by the same code as in articles.
//
// The text comes from outside. Everything that is not a known mark, HTML included, stays text, and
// only https links can be followed.
import { isSafeAddress } from './article';
import { type Inline, inlineText, parseInline } from './articleBody';

export type AnalysisBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: string[] }
  | { kind: 'table'; header: string[]; rows: string[][] };

export type AnalysisInline = Inline | { kind: 'code'; text: string };

const HEADING = /^(#{1,6})\s+(.*?)\s*#*$/;
const ITEM = /^\s*(?:[-*+]|(\d{1,3})[.)])\s+(.*)$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
/** The line under a table's header: |---|:---:| */
const TABLE_LINE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replaceAll('\\|', '|').trim());
}

export function parseAnalysisText(body: string): AnalysisBlock[] {
  const blocks: AnalysisBlock[] = [];
  const lines = body.split(/\r?\n/);
  /** The block that the next line may go on with. An empty line ends it. */
  let open: AnalysisBlock | null = null;
  const add = (block: AnalysisBlock) => {
    blocks.push(block);
    open = block;
  };
  const openBlock = (): AnalysisBlock | null => open;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const current = openBlock();
    const heading = HEADING.exec(line);
    const item = ITEM.exec(line);
    const quote = QUOTE.exec(line);

    if (line.trim() === '' || RULE.test(line)) {
      open = null;
    } else if (heading) {
      if (heading[2])
        blocks.push({ kind: 'heading', level: heading[1]?.length ?? 2, text: heading[2] });
      open = null;
    } else if (current?.kind === 'table' && line.includes('|')) {
      const row = cells(line);
      current.rows.push(current.header.map((_, column) => row[column] ?? ''));
    } else if (
      line.includes('|') &&
      (lines[index + 1] ?? '').includes('-') &&
      TABLE_LINE.test(lines[index + 1] ?? '') &&
      cells(line).length === cells(lines[index + 1] ?? '').length
    ) {
      add({ kind: 'table', header: cells(line), rows: [] });
      index += 1;
    } else if (item) {
      const ordered = item[1] !== undefined;
      const text = item[2] ?? '';
      const before = blocks.at(-1);
      // Also after an empty line: points with a line between them are still one list.
      if (before?.kind === 'list' && before.ordered === ordered) {
        before.items.push(text);
        open = before;
      } else {
        add({ kind: 'list', ordered, start: Number(item[1] ?? 1), items: [text] });
      }
    } else if (quote) {
      if (current?.kind === 'quote') current.text = `${current.text} ${quote[1] ?? ''}`.trim();
      else add({ kind: 'quote', text: (quote[1] ?? '').trim() });
    } else if (current?.kind === 'paragraph' || current?.kind === 'quote') {
      current.text = `${current.text} ${line.trim()}`;
    } else if (current?.kind === 'list') {
      current.items.push(`${current.items.pop() ?? ''} ${line.trim()}`);
    } else {
      add({ kind: 'paragraph', text: line.trim() });
    }
  }
  return blocks;
}

const LINK = /!?\[([^[\]]+)\]\(((?:[^()]|\([^()]*\))*)\)/g;

/** Keeps only the words of links that cannot be followed, such as those to a place on the page. */
function withoutOtherLinks(text: string): string {
  return text.replace(LINK, (written: string, label: string, address: string) => {
    if (written.startsWith('!')) return label;
    const [target = ''] = address.trim().split(/\s+/);
    return isSafeAddress(target) ? `[${label}](${target})` : label;
  });
}

function withCode(parts: Inline[]): AnalysisInline[] {
  return parts.flatMap((part): AnalysisInline[] =>
    typeof part === 'string'
      ? part
          .split(/(`[^`]+`)/)
          .filter(Boolean)
          .map((piece) =>
            /^`[^`]+`$/.test(piece) ? { kind: 'code', text: piece.slice(1, -1) } : piece,
          )
      : [part],
  );
}

/** The marks in one text. The children of bold, italics and links are read with `codeIn`. */
export const parseAnalysisInline = (text: string): AnalysisInline[] =>
  withCode(parseInline(withoutOtherLinks(text)));

export const codeIn = withCode;

/** The running text without its marks, for a page's description. Headings and tables are left out. */
export function plainAnalysisText(body: string): string {
  return parseAnalysisText(body)
    .flatMap((block) => {
      if (block.kind === 'heading' || block.kind === 'table') return [];
      return block.kind === 'list' ? block.items : [block.text];
    })
    .map((text) => inlineText(parseInline(withoutOtherLinks(text))).replaceAll('`', ''))
    .join(' ');
}
