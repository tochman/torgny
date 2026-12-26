import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SavedArticle } from '../domain/article';
import { makeArticle, makeSummary } from '../test/factories';
import {
  READING_LIST_STORAGE_KEY,
  type SavedEntry,
  isInList,
  readReadingList,
  removeEntry,
  saveEntry,
  toEntry,
  updateReadingList,
  useReadingList,
} from './readingList';

const entry = (slug: string, overrides: Partial<SavedEntry> = {}): SavedEntry => ({
  slug,
  headline: `Rubrik ${slug}`,
  language: 'sv',
  ...overrides,
});
const store = (value: unknown) =>
  window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(value));
const slugs = () => readReadingList().map(({ slug }) => slug);
const answer = (
  slug: string,
  versions: string[],
  article: Partial<SavedArticle['article']> = {},
): SavedArticle => ({ slug, versions, article: makeSummary({ slug, ...article }) });

describe('readingList (US-0106)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves the latest first and removes again (FR1.1, FR1.2, FR2.2)', () => {
    expect(readReadingList()).toEqual([]);
    expect(saveEntry(entry('a'))).toBe(true);
    expect(saveEntry(entry('b'))).toBe(true);
    expect(slugs()).toEqual(['b', 'a']);
    expect(removeEntry(entry('b'))).toBe(true);
    expect(readReadingList()).toEqual([entry('a')]);
  });

  it('knows an article by both its language versions, however they are linked (FR3.1, FR3.3)', () => {
    const other = { slug: 'freedom', headline: 'Freedom', language: 'en' } as const;
    const original = toEntry(
      makeArticle({ slug: 'frihet', translation: { isTranslation: false, other } }),
    );
    expect(original.otherSlug).toBe('freedom');
    expect(toEntry(makeArticle({ languageVersion: other })).otherSlug).toBe('freedom');

    saveEntry(original);
    // Also from an article that no longer knows about the link.
    expect(isInList(readReadingList(), entry('freedom', { language: 'en' }))).toBe(true);
    saveEntry(entry('freedom', { otherSlug: 'frihet' }));
    expect(slugs()).toEqual(['freedom']);
    removeEntry(entry('frihet'));
    expect(slugs()).toEqual([]);
  });

  it('joins two that turn out to be the same content, where the latest was (FR3.1)', () => {
    store([entry('freedom', { language: 'en' }), entry('mellan'), entry('frihet')]);
    updateReadingList([
      answer('freedom', ['freedom', 'frihet'], { headline: 'Ny rubrik' }),
      answer('frihet', ['frihet', 'freedom']),
    ]);
    expect(readReadingList()).toEqual([
      entry('freedom', { otherSlug: 'frihet', headline: 'Ny rubrik' }),
      entry('mellan'),
    ]);
  });

  it('follows the links and headlines of an answer, and keeps what has none (FR4.1, FR4.3)', () => {
    store([
      entry('olankad', { otherSlug: 'fore-detta' }),
      entry('avpublicerad', { otherSlug: 'still-public' }),
      entry('borta', { otherSlug: 'gone' }),
    ]);
    const found = [
      answer('olankad', ['olankad'], { headline: 'A' }),
      answer('still-public', ['still-public'], { headline: 'B', language: 'en' }),
    ];
    updateReadingList(found);
    expect(readReadingList()).toEqual([
      entry('olankad', { headline: 'A' }),
      entry('avpublicerad', { otherSlug: 'still-public', headline: 'B', language: 'en' }),
      entry('borta', { otherSlug: 'gone' }),
    ]);

    // The same answer again writes nothing, so two tabs never answer each other.
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    updateReadingList(found);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not put back what was removed while the answer was on its way', () => {
    store([entry('kvar')]);
    updateReadingList([answer('kvar', ['kvar']), answer('borttagen', ['borttagen'])]);
    expect(slugs()).toEqual(['kvar']);
  });

  it('reads what it can from broken content (NFR2)', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const broken of ['{', 'null', '{"slug":"a"}', '7']) {
      window.localStorage.setItem(READING_LIST_STORAGE_KEY, broken);
      expect(readReadingList()).toEqual([]);
    }
    store([
      null,
      'a',
      entry('../redaktion'),
      entry('a'.repeat(201)),
      entry('utan-rubrik', { headline: ' ' }),
      { ...entry('fel-sprak'), language: 'de' },
      { ...entry('fel-lank'), otherSlug: 'https://example.org' },
      entry('hel'),
      entry('hel'),
    ]);
    expect(readReadingList()).toEqual([entry('fel-lank'), entry('hel')]);
  });

  it('says when the browser refuses to store, and changes nothing (FR1.4)', () => {
    saveEntry(entry('a'));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(saveEntry(entry('b'))).toBe(false);
    expect(removeEntry(entry('a'))).toBe(false);
    expect(slugs()).toEqual(['a']);
  });

  it('survives a browser that refuses to read, and then never overwrites the list', () => {
    store([entry('a')]);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readReadingList()).toEqual([]);
    expect(saveEntry(entry('b'))).toBe(false);
    getItem.mockRestore();
    expect(slugs()).toEqual(['a']);
  });

  it('follows changes here and in other tabs, with the same list while nothing changes', () => {
    const { result, rerender } = renderHook(() => useReadingList());
    act(() => void saveEntry(entry('a')));
    const first = result.current;
    expect(first).toHaveLength(1);
    rerender();
    expect(result.current).toBe(first);

    act(() => {
      store([entry('b'), entry('a')]);
      window.dispatchEvent(new StorageEvent('storage', { key: READING_LIST_STORAGE_KEY }));
    });
    expect(result.current.map(({ slug }) => slug)).toEqual(['b', 'a']);
  });
});
