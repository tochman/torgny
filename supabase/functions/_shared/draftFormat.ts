// Checks what the writer answered before anything is saved (US-0711, FR3.4, FR3.8, NFR2). An answer
// that does not pass is a failed attempt and never an article. A fault names the part and never
// quotes the text, since faults are logged (NFR3).
import type { Reference } from './draftPrompt.ts';

/** A factual claim in the draft, as the editor sees it (FR3.5). */
export interface DraftClaim {
  claim: string;
  /** False when a label was missing or unknown: the editor has to check the claim (FR3.4). */
  supported: boolean;
  pointers: Reference[];
}

export interface Draft {
  /** The address that is proposed for the article. */
  slug: string;
  headline: string;
  standfirst: string;
  body: string;
  claims: DraftClaim[];
}

/** The message is the name of what is wrong. */
export class DraftFormatError extends Error {
  constructor(part: string) {
    super(part);
    this.name = 'DraftFormatError';
  }
}

// The instructions ask for less. These limits only stop what cannot be an editorial at all.
const MAX_HEADLINE = 200;
const MAX_STANDFIRST = 1_000;
const MIN_WORDS = 250;
const MAX_WORDS = 1_800;
const MAX_CLAIMS = 100;
const MAX_CLAIM = 1_000;

function fail(part: string): never {
  throw new DraftFormatError(part);
}

function record(value: unknown, part: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(part);
  return value as Record<string, unknown>;
}

function list(value: unknown, part: string): unknown[] {
  return Array.isArray(value) ? value : fail(part);
}

/** Text that is not blank, without characters that the database cannot store or nobody can see. */
function text(value: unknown, part: string): string {
  if (typeof value !== 'string') return fail(part);
  const clean = value.replace(/\r\n?/g, '\n').trim();
  // eslint-disable-next-line no-control-regex
  if (clean === '' || /[\u0000-\u0008\u000b-\u001f\u007f]|\p{Cs}/u.test(clean)) return fail(part);
  return clean;
}

function line(value: unknown, part: string, longest: number): string {
  const clean = text(value, part).replace(/\s+/g, ' ');
  return clean.length > longest ? fail(part) : clean;
}

/** Formatting that an article does not support, or that a draft may not have (FR3.8). */
const NOT_ALLOWED: [name: string, pattern: RegExp][] = [
  ['link or image', /\]\(|\bhttps?:\/\/|\bwww\./i],
  ['table', /^\|/m],
  ['HTML', /<\/?[a-z!][^>]*>/i],
  ['code', /`/],
  ['quotation block', /^>/m],
  ['heading level', /^#(?!# )/m],
  ['rule', /^(?:-{3,}|\*{3,}|_{3,})$/m],
];

/** "(D1, F2)" after a sentence. The editor sees the pointers beside the text instead. */
const LABELS = / ?[[(](?:[DF]\d+)(?:(?:,| and| och)? [DF]\d+)*[\])]/g;

const isPoint = (row: string) => /^(?:-|\d{1,3}\.) /.test(row);

/**
 * The body with an empty line around headings and before lists. An article needs them, and a
 * missing one is no reason to throw the whole draft away.
 */
function body(value: unknown): string {
  const rows = text(value, 'body')
    .replace(LABELS, '')
    .split('\n')
    .map((row) => row.trim().replace(/^[*•] +/, '- '));
  const spaced = rows.flatMap((row, index) => {
    const before = rows[index - 1] ?? '';
    const apart =
      before !== '' &&
      row !== '' &&
      (row.startsWith('## ') || before.startsWith('## ') || (isPoint(row) && !isPoint(before)));
    return apart ? ['', row] : [row];
  });
  const result = spaced.join('\n').replace(/\n{3,}/g, '\n\n');
  const fault = NOT_ALLOWED.find(([, pattern]) => pattern.test(result));
  if (fault) fail(`body: ${fault[0]}`);
  const words = result.split(/\s+/).length;
  if (words < MIN_WORDS || words > MAX_WORDS) fail(`body: ${words} words`);
  return result;
}

function claims(value: unknown, references: Map<string, Reference>): DraftClaim[] {
  const items = list(value, 'claims');
  if (items.length === 0 || items.length > MAX_CLAIMS) fail(`claims: ${items.length}`);
  return items.map((item) => {
    const parts = record(item, 'claims');
    const labels = new Set(
      list(parts['labels'], 'claims').map((label) =>
        typeof label === 'string' ? label.trim() : fail('claims'),
      ),
    );
    const pointers = [...labels].flatMap((label) => references.get(label) ?? []);
    return {
      claim: line(parts['claim'], 'claims', MAX_CLAIM),
      supported: labels.size > 0 && pointers.length === labels.size,
      pointers,
    };
  });
}

/** Letters that do not become a plain letter by losing their accent. */
const LETTERS: Record<string, string> = {
  ø: 'o',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  ð: 'd',
  þ: 'th',
  ł: 'l',
  đ: 'd',
};
const MAX_SLUG = 80;

/**
 * The address proposed from the headline. The same rules as toSlug in src/editorial/slug.ts, which a
 * function cannot import. draftFormat.test.ts compares the two.
 */
export function draftSlug(headline: string): string {
  const slug = headline
    .toLowerCase()
    .replace(/[øæœßðþłđ]/g, (letter) => LETTERS[letter] ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (slug.length <= MAX_SLUG) return slug || 'ledare';
  const cut = slug.lastIndexOf('-', MAX_SLUG);
  return slug.slice(0, cut > 0 ? cut : MAX_SLUG);
}

/**
 * Reads the writer's answer. `references` is what the labels that were sent stand for. Throws a
 * DraftFormatError that names the first part that is wrong.
 */
export function readDraft(value: unknown, references: Map<string, Reference>): Draft {
  const parts = record(value, 'answer');
  const headline = line(parts['headline'], 'headline', MAX_HEADLINE);
  return {
    slug: draftSlug(headline),
    headline,
    standfirst: line(parts['standfirst'], 'standfirst', MAX_STANDFIRST),
    body: body(parts['body']),
    claims: claims(parts['claims'], references),
  };
}
