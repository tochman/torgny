// Compares a kept version of an article with the text in the form, and says what of it goes back in the
// form (US-0609). Ids such as "versions FR2.2" are those of that work's requirements.
import type { ArticleContent, ArticleListItem, EditorialContributor } from './model';

/** A part of a comparison: in both texts, only in the earlier one, or only in the current one. */
export interface Piece {
  kind: 'same' | 'removed' | 'added';
  text: string;
}

/**
 * The most pairs of parts that are compared, about 5,000 words against 5,000. Above it the changed
 * part is shown as removed and added whole: comparing it would take too long (versions NFR4).
 */
const MAX_PAIRS = 26_000_000;

/**
 * Finds the parts that both lists have in the same order (the longest common subsequence). What
 * stands between two of them goes to `changed`, as what was removed and what was added.
 */
function compare(
  before: string[],
  after: string[],
  changed: (removed: string, added: string) => Piece[],
): Piece[] {
  // Equal starts and ends are skipped first: most of a text is usually unchanged.
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  while (start < shortest && before[start] === after[start]) start += 1;
  let end = 0;
  while (end < shortest - start && before.at(-1 - end) === after.at(-1 - end)) end += 1;
  const a = before.slice(start, before.length - end);
  const b = after.slice(start, after.length - end);

  const pieces: Piece[] = [];
  const add = (kind: Piece['kind'], text: string) => {
    const last = pieces.at(-1);
    if (last?.kind === kind) last.text += text;
    else if (text) pieces.push({ kind, text });
  };
  let removed = '';
  let added = '';
  const flush = () => {
    if (removed || added) for (const { kind, text } of changed(removed, added)) add(kind, text);
    removed = '';
    added = '';
  };

  add('same', before.slice(0, start).join(''));
  if (a.length * b.length > MAX_PAIRS) {
    removed = a.join('');
    added = b.join('');
  } else {
    // How many parts are common to what is left from each place, counted from the end.
    const width = b.length + 1;
    const common = new Uint16Array((a.length + 1) * width);
    const at = (i: number, j: number) => common[i * width + j] ?? 0;
    // Numbers stand for the parts here: comparing them is several times faster than comparing text.
    const numbers = new Map<string, number>();
    const numbered = (parts: string[]) =>
      Int32Array.from(parts, (part) => {
        const number = numbers.get(part) ?? numbers.size;
        numbers.set(part, number);
        return number;
      });
    const left = numbered(a);
    const right = numbered(b);
    for (let i = a.length - 1; i >= 0; i -= 1) {
      const row = i * width;
      const part = left[i];
      let next = 0;
      for (let j = b.length - 1; j >= 0; j -= 1) {
        const below = common[row + width + j] ?? 0;
        if (part === right[j]) next = (common[row + width + j + 1] ?? 0) + 1;
        else if (below > next) next = below;
        common[row + j] = next;
      }
    }
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        flush();
        add('same', a[i] ?? '');
        i += 1;
        j += 1;
      } else if (j === b.length || (i < a.length && at(i + 1, j) >= at(i, j + 1))) {
        removed += a[i] ?? '';
        i += 1;
      } else {
        added += b[j] ?? '';
        j += 1;
      }
    }
  }
  flush();
  add('same', before.slice(before.length - end).join(''));
  return pieces;
}

/** Each word with the space before it. */
const words = (text: string) => text.match(/\s*\S+|\s+$/g) ?? [];

const whole = (removed: string, added: string): Piece[] => [
  ...(removed ? [{ kind: 'removed' as const, text: removed }] : []),
  ...(added ? [{ kind: 'added' as const, text: added }] : []),
];

function compareWords(removed: string, added: string): Piece[] {
  if (!removed || !added) return whole(removed, added);
  // With a space first, the first word is equal to the same word further in.
  const pieces = compare(words(` ${removed}`), words(` ${added}`), whole);
  return pieces.map((piece, index) =>
    index === 0 ? { ...piece, text: piece.text.replace(/^ /, '') } : piece,
  );
}

/**
 * What differs between two texts, in reading order (versions FR2.2): first by paragraph, then by word
 * in the paragraphs that changed.
 */
export function diffText(before: string, after: string): Piece[] {
  const paragraphs = (text: string) => text.match(/[^\n]*\n+|[^\n]+$/g) ?? [];
  return compare(paragraphs(before), paragraphs(after), compareWords).filter(({ text }) => text);
}

/** Fields that stay as they are in the form although the version had another value (versions FR3.3). */
export type KeptField = 'slug' | 'origin' | 'format';
/** Fields that are empty because what the version had can no longer be chosen (versions FR3.4). */
export type EmptiedField = 'contributorId' | 'pairedArticleId';

export interface Restored {
  content: ArticleContent;
  kept: KeptField[];
  emptied: EmptiedField[];
}

export interface RestoreOptions {
  /** Null when they are not known: nothing then says that a contributor is gone. */
  contributors: EditorialContributor[] | null;
  /** The articles that can be the other side. */
  pairs: ArticleListItem[];
  /** The job wrote the piece, so its format and label cannot be changed (drafts FR4.3). */
  formatLocked: boolean;
}

/** What goes in the form when a version is put back, and what does not (versions FR3.3, FR3.4). */
export function restoredContent(
  version: ArticleContent,
  current: ArticleContent,
  { contributors, pairs, formatLocked }: RestoreOptions,
): Restored {
  const content: ArticleContent = { ...version, slug: current.slug, origin: current.origin };
  const emptied: EmptiedField[] = [];
  const empty = (field: EmptiedField) => {
    if (version[field]) emptied.push(field);
    content[field] = '';
  };
  if (contributors && !contributors.some(({ id }) => id === version.contributorId)) {
    empty('contributorId');
  }
  if (formatLocked) {
    // The other side belongs to the format.
    content.format = current.format;
    content.pairedArticleId = current.pairedArticleId;
  } else if (version.format !== 'opposing_view') {
    content.pairedArticleId = '';
  } else if (!pairs.some(({ id }) => id === version.pairedArticleId)) {
    empty('pairedArticleId');
  }
  const kept = (['slug', 'origin', 'format'] as const).filter(
    (field) => content[field] !== version[field],
  );
  return { content, kept, emptied };
}
