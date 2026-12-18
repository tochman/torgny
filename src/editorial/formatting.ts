// The marks that the formatting buttons insert and remove (FR4.1). Works on plain text and gives
// one replacement, which the text field makes as if it were typed, so that undo works.

export interface Selection {
  start: number;
  end: number;
}

export interface TextEdit {
  /** The part of the text that is replaced. */
  from: number;
  to: number;
  insert: string;
  /** What is selected afterwards. */
  selection: Selection;
}

export function applyEdit(text: string, edit: TextEdit): string {
  return text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
}

const LINE_MARK = /^(?:## |> |- |\d{1,3}\. )/;

// Bold and italics --------------------------------------------------------------------------

const STARS = { bold: '**', italic: '*' } as const;
export type InlineFormat = keyof typeof STARS;

const leadingStars = (text: string) => /^\**/.exec(text)?.[0].length ?? 0;
const trailingStars = (text: string) => /\**$/.exec(text)?.[0].length ?? 0;

/** One star is italics, two are bold, and three are both. */
function has(format: InlineFormat, stars: number): boolean {
  return format === 'bold' ? stars >= 2 : stars === 1 || stars >= 3;
}

/** Makes the selected text bold or italic, or takes that away. Marks never go across lines. */
export function toggleInline(text: string, selected: Selection, format: InlineFormat): TextEdit {
  const mark = STARS[format];
  let { start, end } = selected;
  // Marks must stand right beside the words.
  while (start < end && /\s/.test(text.charAt(start))) start += 1;
  while (end > start && /\s/.test(text.charAt(end - 1))) end -= 1;

  // The marks may be just outside the selection.
  const outside = Math.min(trailingStars(text.slice(0, start)), leadingStars(text.slice(end)));
  if (has(format, outside)) {
    return {
      from: start - mark.length,
      to: end + mark.length,
      insert: text.slice(start, end),
      selection: { start: start - mark.length, end: end - mark.length },
    };
  }
  if (start === end) {
    const inside = start + mark.length;
    return { from: start, to: end, insert: mark + mark, selection: { start: inside, end: inside } };
  }

  const lines = text
    .slice(start, end)
    .split('\n')
    .map((line) => {
      const lineMark = LINE_MARK.exec(line)?.[0] ?? '';
      const words = line.slice(lineMark.length).trim();
      const stars = Math.min(leadingStars(words), trailingStars(words));
      return { lineMark, words, marked: words.length > 2 * stars && has(format, stars) };
    });
  const remove = lines.every((line) => line.words === '' || line.marked);
  const insert = lines
    .map(({ lineMark, words, marked }) => {
      if (words === '') return lineMark.trim();
      if (remove) return lineMark + words.slice(mark.length, -mark.length);
      return lineMark + (marked ? words : mark + words + mark);
    })
    .join('\n');
  // With one line the words stay selected, without the marks. With several, everything does.
  const only = lines.length === 1 ? lines[0] : undefined;
  const shift = only && !remove && !only.marked ? mark.length : 0;
  return {
    from: start,
    to: end,
    insert,
    selection: {
      start: start + (only?.lineMark.length ?? 0) + shift,
      end: start + insert.length - shift,
    },
  };
}

// Subheading, quote and lists --------------------------------------------------------------------

export type LineFormat = 'heading' | 'quote' | 'bullets' | 'numbers';

const LINE_FORMATS: Record<LineFormat, { mark: (nth: number) => string; pattern: RegExp }> = {
  heading: { mark: () => '## ', pattern: /^## / },
  quote: { mark: () => '> ', pattern: /^> / },
  bullets: { mark: () => '- ', pattern: /^- / },
  numbers: { mark: (nth) => `${nth}. `, pattern: /^\d{1,3}\. / },
};

/** Gives every selected line the format, or takes it away when all of them have it. */
export function toggleLines(text: string, selected: Selection, format: LineFormat): TextEdit {
  const { mark, pattern } = LINE_FORMATS[format];
  const from = text.lastIndexOf('\n', selected.start - 1) + 1;
  const nextBreak = text.indexOf('\n', Math.max(selected.end, from));
  const to = nextBreak === -1 ? text.length : nextBreak;
  const isList = format === 'bullets' || format === 'numbers';

  let lines = text.slice(from, to).split('\n');
  const written = lines.filter((line) => line.trim() !== '');
  if (written.length > 0 && written.every((line) => pattern.test(line))) {
    const insert = lines.map((line) => line.replace(pattern, '')).join('\n');
    return {
      from,
      to,
      insert,
      selection: { start: from + insert.length, end: from + insert.length },
    };
  }

  const before = text.slice(0, from);
  const after = text.slice(to);
  const lineAbove = before.slice(before.lastIndexOf('\n', before.length - 2) + 1, -1);
  const lineBelow = after.slice(1).split('\n', 1)[0] ?? '';
  // A list goes on with the points above it; everything else stands by itself.
  const continues = isList && pattern.test(lineAbove);
  const first = continues && format === 'numbers' ? parseInt(lineAbove, 10) + 1 : 1;

  if (isList && written.length > 0) lines = written;
  let nth = first;
  const marked = lines
    .map((line) =>
      line.trim() === '' && written.length > 0 ? '' : mark(nth++) + line.replace(LINE_MARK, ''),
    )
    .join(format === 'heading' ? '\n\n' : '\n')
    .replace(/\n{3,}/g, '\n\n');

  const lead = lineAbove.trim() !== '' && !continues ? '\n' : '';
  const tail = lineBelow.trim() !== '' && !(isList && pattern.test(lineBelow)) ? '\n' : '';
  const cursor = from + lead.length + marked.length;
  return { from, to, insert: lead + marked + tail, selection: { start: cursor, end: cursor } };
}

// Links -------------------------------------------------------------------------------------------------

export interface LinkAtSelection extends Selection {
  label: string;
  address: string;
}

/** The link that the selection is in, so that it can be changed. */
export function linkAtSelection(text: string, selected: Selection): LinkAtSelection | null {
  for (const match of text.matchAll(/\[([^[\]\n]+)\]\(((?:[^()\n]|\([^()\n]*\))*)\)/g)) {
    const start = match.index;
    const end = start + match[0].length;
    if (text[start - 1] !== '!' && start <= selected.start && end >= selected.end) {
      return { start, end, label: match[1] ?? '', address: match[2] ?? '' };
    }
  }
  return null;
}

/** What somebody means by "torgny.com" or "namn@example.org". */
export function completeAddress(written: string): string {
  const address = written.trim();
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(address)) return `mailto:${address}`;
  if (/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+([/?#]|$)/u.test(address)) return `https://${address}`;
  return address;
}

/** A link in place of the selection, or of the link that is changed. */
export function insertLink(place: Selection, label: string, address: string): TextEdit {
  const cleanLabel = label.replace(/[[\]\s]+/g, ' ').trim() || address;
  // A parenthesis in the address could end the link too early.
  const cleanAddress = address.replace(/\(/g, '%28').replace(/\)/g, '%29');
  const insert = `[${cleanLabel}](${cleanAddress})`;
  const cursor = place.start + insert.length;
  return { from: place.start, to: place.end, insert, selection: { start: cursor, end: cursor } };
}

// Images -------------------------------------------------------------------------------------------------

export interface ImageDetails {
  url: string;
  alt: string;
  caption: string;
  credit: string;
  /** The image's page on Wikimedia Commons, which the credit links to (commons FR3.4). */
  sourceUrl?: string;
}

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
/** A character that would end a link or a figure early, as a code. */
const percent = (character: string) =>
  `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`;

/**
 * Puts an image in a block of its own: before the block if the cursor is at its start, else after it.
 * A credit with a Commons page is written as a link, "| [Foto: …](https://commons.wikimedia.org/…)";
 * every credit written before reads as it did (commons FR3.4).
 */
export function insertImage(text: string, selected: Selection, image: ImageDetails): TextEdit {
  const caption = oneLine(image.caption.replaceAll('|', '/'));
  const plainCredit = oneLine(image.credit.replaceAll('|', '/'));
  const credit =
    plainCredit && image.sourceUrl
      ? `[${plainCredit.replace(/[[\]]/g, '')}](${image.sourceUrl.replace(/[()|\s]/g, percent)})`
      : plainCredit;
  const alt = oneLine(image.alt.replace(/\[/g, '(').replace(/\]/g, ')'));
  const figure = [`![${alt}](${image.url})`, caption, credit && `| ${credit}`]
    .filter(Boolean)
    .join(' ');

  const blockBreak = /\n\s*\n/g;
  let blockStart = 0;
  let blockEnd = text.length;
  for (const match of text.matchAll(blockBreak)) {
    const breakEnd = match.index + match[0].length;
    if (breakEnd <= selected.end) blockStart = breakEnd;
    else if (match.index >= selected.end) {
      blockEnd = match.index;
      break;
    }
  }
  const atStart = text.slice(blockStart, selected.end).trim() === '';
  const place = atStart ? selected.end : blockEnd;
  const before = text.slice(0, place).trimEnd();
  const after = text.slice(place).trimStart();
  const insert = `${before ? '\n\n' : ''}${figure}${after ? '\n\n' : ''}`;
  const cursor = before.length + insert.length;
  return {
    from: before.length,
    to: text.length - after.length,
    insert,
    selection: { start: cursor, end: cursor },
  };
}
