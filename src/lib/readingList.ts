// The reading list (US-0106): the articles that a reader has saved in this browser, the latest first.
// It is stored only here, since readers have no accounts. An article is known by its address, which is
// locked at the first publication and never used again.
import { useSyncExternalStore } from 'react';
import { type Article, type Language, type SavedArticle, isLanguage } from '../domain/article';

export const READING_LIST_STORAGE_KEY = 'torgny.readingList';

export interface SavedEntry {
  /** The version that the reader saved. */
  slug: string;
  /** The other language version, when it is known. The two are one entry (FR3.1). */
  otherSlug?: string;
  /** As when the article was last available to the reader (FR4.1). */
  headline: string;
  language: Language;
}

const NOTHING: SavedEntry[] = [];

/** The same as in the `articles` function, which refuses a whole request for one address that is not. */
const isSlug = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 200 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);

/** The addresses that an entry can be found through. */
export const slugsOf = ({ slug, otherSlug }: Pick<SavedEntry, 'slug' | 'otherSlug'>): string[] =>
  otherSlug === undefined ? [slug] : [slug, otherSlug];

const hasAny = (entry: SavedEntry, slugs: string[]) =>
  slugsOf(entry).some((slug) => slugs.includes(slug));

/** The entries without those that are the same content as an earlier one, which was saved later. */
function mergeVersions(entries: SavedEntry[]): SavedEntry[] {
  const merged: SavedEntry[] = [];
  for (const entry of entries) {
    const same = merged.find((earlier) => hasAny(earlier, slugsOf(entry)));
    if (same) same.otherSlug ??= slugsOf(entry).find((slug) => slug !== same.slug);
    else merged.push({ ...entry });
  }
  return merged;
}

/** Anybody can change what is stored, so each entry is checked, and a broken one stops nothing (NFR2). */
function parse(stored: string | null): SavedEntry[] {
  if (stored === null) return NOTHING;
  let items: unknown;
  try {
    items = JSON.parse(stored);
  } catch {
    console.warn('[readingList] the stored list cannot be read');
    return NOTHING;
  }
  if (!Array.isArray(items)) return NOTHING;
  return mergeVersions(
    items.flatMap((item: unknown): SavedEntry[] => {
      const { slug, otherSlug, headline, language } = (item ?? {}) as Record<string, unknown>;
      if (!isSlug(slug) || typeof headline !== 'string' || !headline.trim()) return [];
      if (!isLanguage(language)) return [];
      const other = isSlug(otherSlug) && otherSlug !== slug ? otherSlug : undefined;
      return [{ slug, otherSlug: other, headline, language }];
    }),
  );
}

// React asks for the list at every render and needs the same object while nothing has changed.
let lastStored: string | null = null;
let lastEntries = NOTHING;

/** Throws when the browser does not allow storage. */
function load(): SavedEntry[] {
  const stored = window.localStorage.getItem(READING_LIST_STORAGE_KEY);
  if (stored !== lastStored) {
    lastStored = stored;
    lastEntries = parse(stored);
  }
  return lastEntries;
}

let hasWarned = false;

export function readReadingList(): SavedEntry[] {
  try {
    return load();
  } catch (error) {
    if (!hasWarned) console.warn('[readingList] could not read the stored list', error);
    hasWarned = true;
    return NOTHING;
  }
}

const listeners = new Set<() => void>();

/** Changes the list as it is stored now, also by another tab. False when it could not be stored (FR1.4). */
function change(edit: (entries: SavedEntry[]) => SavedEntry[]): boolean {
  try {
    const next = JSON.stringify(edit(load()));
    if (next === (lastStored ?? '[]')) return true;
    window.localStorage.setItem(READING_LIST_STORAGE_KEY, next);
  } catch (error) {
    console.warn('[readingList] could not store the list', error);
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

type Saveable = Pick<Article, 'slug' | 'headline' | 'language' | 'translation' | 'languageVersion'>;

/** An article as an entry, with its other language version when that is public. */
export const toEntry = (article: Saveable): SavedEntry => ({
  slug: article.slug,
  otherSlug: article.translation?.other?.slug ?? article.languageVersion?.slug,
  headline: article.headline,
  language: article.language,
});

/** Whether the list has this content, in either language (FR3.3). */
export const isInList = (entries: SavedEntry[], entry: SavedEntry): boolean =>
  entries.some((saved) => hasAny(saved, slugsOf(entry)));

/** Puts an article first in the list. False when it could not be stored. */
export const saveEntry = (entry: SavedEntry): boolean =>
  change((entries) => [entry, ...entries.filter((saved) => !hasAny(saved, slugsOf(entry)))]);

/** Removes an article in both languages (FR3.3). False when it could not be stored. */
export const removeEntry = (entry: SavedEntry): boolean =>
  change((entries) => entries.filter((saved) => !hasAny(saved, slugsOf(entry))));

/** What the function answered about an entry: about the version that was saved, or else the other one. */
export const findSaved = (entry: SavedEntry, answer: SavedArticle[]): SavedArticle | undefined =>
  answer.find(({ slug }) => slug === entry.slug) ??
  answer.find(({ slug }) => slug === entry.otherSlug);

/**
 * The entries with their headlines and links as in a successful answer, and two that have become the same
 * content as one (FR3.1). An entry without an answer is kept as it is (FR4.1, FR4.3).
 */
export function withAnswer(entries: SavedEntry[], answer: SavedArticle[]): SavedEntry[] {
  return mergeVersions(
    entries.map((entry) => {
      const found = findSaved(entry, answer);
      if (!found) return entry;
      const { headline, language } = found.article;
      const otherSlug =
        found.slug === entry.slug
          ? found.versions.find((slug) => slug !== entry.slug)
          : entry.otherSlug;
      return { slug: entry.slug, otherSlug, headline, language };
    }),
  );
}

/** Stores what a successful answer says about the entries that are still in the list. */
export const updateReadingList = (answer: SavedArticle[]): boolean =>
  change((entries) => withAnswer(entries, answer));

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // The browser tells about changes by the other tabs only.
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** The reading list, followed live, also when another tab changes it. */
export function useReadingList(): SavedEntry[] {
  return useSyncExternalStore(subscribe, readReadingList, () => NOTHING);
}
