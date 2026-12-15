// The address of an article or a contributor, proposed from its headline or name (FR3.4, FR8.3).

const MAX_PROPOSED_LENGTH = 80;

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

/** "Är EU på väg åt höger?" becomes "ar-eu-pa-vag-at-hoger". */
export function toSlug(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[øæœßðþłđ]/g, (letter) => LETTERS[letter] ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (slug.length <= MAX_PROPOSED_LENGTH) return slug;
  // Cut between words, unless the first word alone is too long.
  const cut = slug.lastIndexOf('-', MAX_PROPOSED_LENGTH);
  return slug.slice(0, cut > 0 ? cut : MAX_PROPOSED_LENGTH);
}

/** Like toSlug, but never empty: a headline may have no letters that fit in an address. */
export function proposeSlug(text: string, fallback: string): string {
  return toSlug(text) || fallback;
}
