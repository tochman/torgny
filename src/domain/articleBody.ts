// Parses an article body for the reading column (FR7.3; editor tool FR4).
// Blocks are separated by a blank line:
//   "## Rubrik"                                   subheading
//   "> Citat"                                     pull quote
//   "- Punkt" or "1. Punkt", one per line         list
//   "![alt](/images/x.webp) Bildtext | Foto: X"   figure with caption and credit
//   "… | [Foto: X](https://commons.wikimedia.org/wiki/File:X.jpg)"
//                                                 the same, with the credit linked to Commons
//   anything else                                 paragraph
// Marks inside a text: **bold**, *italics* and [text](address).
// Everything that is not a known mark, HTML included, is shown as written.

export type BodyBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: string[] }
  | {
      kind: 'figure';
      src: string;
      alt: string;
      caption?: string;
      credit?: string;
      /** The image's page on Wikimedia Commons, which the credit links to (commons FR3.4). */
      creditUrl?: string;
    };

export type Inline =
  | string
  | { kind: 'strong'; children: Inline[] }
  | { kind: 'em'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] };

const FIGURE = /^!\[([^\]]*)\]\((\/[^\s)]+|https:\/\/[^\s)]+)\)\s*(.*)$/s;
/** A credit that is a link to the image's page on Wikimedia Commons, and nothing else (commons FR3.4). */
const COMMONS_CREDIT = /^\[([^[\]]+)\]\((https:\/\/commons\.wikimedia\.org\/[^\s()"<>\\]+)\)$/;

/** An image's page on Wikimedia Commons, which a credit may link to (commons FR3.3, FR3.4). */
export function isCommonsPage(address: string): boolean {
  return /^https:\/\/commons\.wikimedia\.org\/[^\s"<>\\]+$/.test(address);
}
const LIST_ITEM = /^(?:-|(\d{1,3})\.) +(.*)$/s;

function toFigure(block: string): BodyBlock | null {
  const match = FIGURE.exec(block);
  if (!match) return null;
  const [, alt = '', src = '', rest = ''] = match;
  const [caption, credit] = rest.split('|').map((part) => part.trim());
  const figure: BodyBlock = { kind: 'figure', src, alt: alt.trim() };
  if (caption) figure.caption = caption;
  const linked = credit ? COMMONS_CREDIT.exec(credit) : null;
  if (linked) {
    const [, label = '', address = ''] = linked;
    figure.credit = label.trim();
    figure.creditUrl = address;
  } else if (credit) {
    figure.credit = credit;
  }
  return figure;
}

function toList(block: string): BodyBlock | null {
  const first = LIST_ITEM.exec(block.split('\n', 1)[0] ?? '');
  if (!first) return null;
  const ordered = first[1] !== undefined;
  const items: string[] = [];
  for (const line of block.split('\n')) {
    const item = LIST_ITEM.exec(line);
    if (item && (item[1] !== undefined) === ordered) items.push((item[2] ?? '').trim());
    // A line without a mark goes on with the point above it.
    else items.push(`${items.pop() ?? ''} ${line.trim()}`);
  }
  return { kind: 'list', ordered, start: Number(first[1] ?? 1), items };
}

function toBlock(block: string): BodyBlock {
  if (block.startsWith('## ')) return { kind: 'heading', text: block.slice(3).trim() };
  if (block.startsWith('> ')) {
    const text = block
      .split('\n')
      .map((line) => line.replace(/^>\s?/, ''))
      .join(' ')
      .trim();
    return { kind: 'quote', text };
  }
  return (
    toFigure(block) ??
    toList(block) ?? {
      kind: 'paragraph',
      text: block
        .split('\n')
        .map((line) => line.trim())
        .join(' '),
    }
  );
}

export function parseArticleBody(body: string): BodyBlock[] {
  const blocks: BodyBlock[] = [];
  for (const part of body.split(/\n\s*\n/)) {
    const text = part.trim();
    if (text === '') continue;
    const block = toBlock(text);
    const previous = blocks.at(-1);
    // Points with a blank line between them are still one list.
    if (block.kind === 'list' && previous?.kind === 'list' && block.ordered === previous.ordered) {
      previous.items.push(...block.items);
    } else {
      blocks.push(block);
    }
  }
  return blocks;
}

/**
 * Where a link may lead (FR4.3): the web, a page on Torgny, or an e-mail address. Keep in step
 * with editorial.is_link_address in the database.
 */
export function isLinkAddress(address: string): boolean {
  return /^(https?:\/\/[^\s/\\"<>][^\s\\"<>]*|\/([^\s/\\"<>][^\s\\"<>]*)?|mailto:[^\s@\\"<>]+@[^\s@\\"<>]+)$/i.test(
    address,
  );
}

const LINK = /\[([^[\]]+)\]\(((?:[^()]|\([^()]*\))*)\)/y;
const isWordCharacter = (character: string | undefined) =>
  character !== undefined && /[\p{L}\p{N}]/u.test(character);

function linkAt(text: string, position: number): RegExpExecArray | null {
  if (text[position] !== '[' || text[position - 1] === '!') return null;
  LINK.lastIndex = position;
  return LINK.exec(text);
}

/** Where the marks that close `marks` stars start, or -1. Looks past links, whose addresses may hold stars. */
function closingStars(text: string, from: number, marks: number): number {
  let position = from;
  while (position < text.length) {
    const link = linkAt(text, position);
    if (link) {
      position += link[0].length;
    } else if (text[position] === '*') {
      let end = position;
      while (text[end] === '*') end += 1;
      const length = end - position;
      const closes =
        (length === marks || length === 3) &&
        /\S/.test(text[position - 1] ?? ' ') &&
        // "5*3*2" is a sum, not italics.
        (marks !== 1 || !isWordCharacter(text[end]));
      if (closes) return end - marks;
      position = end;
    } else {
      position += 1;
    }
  }
  return -1;
}

/** The bold, italic and linked parts of one text (FR4.2). */
export function parseInline(text: string, insideLink = false): Inline[] {
  const result: Inline[] = [];
  const addText = (part: string) => {
    if (typeof result.at(-1) === 'string') result.push(`${result.pop() as string}${part}`);
    else if (part) result.push(part);
  };

  // Numbers of stars that nothing further on closes. Without this, a long text full of stars is
  // searched to its end once for every star, and the reader's browser stops answering.
  const neverClosed = new Set<number>();

  let position = 0;
  while (position < text.length) {
    const link = linkAt(text, position);
    if (link) {
      const [written, label = '', address = ''] = link;
      if (!insideLink && isLinkAddress(address)) {
        result.push({ kind: 'link', href: address, children: parseInline(label, true) });
      } else {
        addText(written);
      }
      position += written.length;
      continue;
    }

    if (text[position] === '*') {
      let end = position;
      while (text[end] === '*') end += 1;
      const marks = end - position;
      const opens =
        marks <= 3 &&
        !neverClosed.has(marks) &&
        /\S/.test(text[end] ?? ' ') &&
        (marks !== 1 || !isWordCharacter(text[position - 1]));
      const close = opens ? closingStars(text, end, marks) : -1;
      if (close > end) {
        const children = parseInline(text.slice(end, close), insideLink);
        if (marks === 1) result.push({ kind: 'em', children });
        else if (marks === 2) result.push({ kind: 'strong', children });
        else result.push({ kind: 'strong', children: [{ kind: 'em', children }] });
        position = close + marks;
      } else {
        if (opens) neverClosed.add(marks);
        addText(text.slice(position, end));
        position = end;
      }
      continue;
    }

    addText(text.charAt(position));
    position += 1;
  }
  return result;
}

export function inlineText(parts: Inline[]): string {
  return parts
    .map((part) => (typeof part === 'string' ? part : inlineText(part.children)))
    .join('');
}

/** The words of a body without marks and images, for descriptions in search engines. */
export function plainText(body: string): string {
  return parseArticleBody(body)
    .flatMap((block) => {
      if (block.kind === 'figure') return [];
      return block.kind === 'list' ? block.items : [block.text];
    })
    .map((text) => inlineText(parseInline(text)))
    .join(' ');
}
