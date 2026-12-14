// Parses an article body into blocks for the reading column (FR7.3).
// Conventions (blocks are separated by a blank line):
//   "## Rubrik"                                   subheading
//   "> Citat"                                     pull quote
//   "![alt](/images/x.webp) Bildtext | Foto: X"   figure with caption and credit
//   anything else                                 paragraph

export type BodyBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'figure'; src: string; alt: string; caption?: string; credit?: string };

const FIGURE = /^!\[([^\]]*)\]\((\/[^\s)]+|https:\/\/[^\s)]+)\)\s*(.*)$/s;

function toFigure(block: string): BodyBlock | null {
  const match = FIGURE.exec(block);
  if (!match) return null;
  const [, alt = '', src = '', rest = ''] = match;
  const [caption, credit] = rest.split('|').map((part) => part.trim());
  const figure: BodyBlock = { kind: 'figure', src, alt: alt.trim() };
  if (caption) figure.caption = caption;
  if (credit) figure.credit = credit;
  return figure;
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
  return toFigure(block) ?? { kind: 'paragraph', text: block.replace(/\s*\n\s*/g, ' ') };
}

export function parseArticleBody(body: string): BodyBlock[] {
  return body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0)
    .map(toBlock);
}
