import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type SavedArticle, err, ok } from '../domain/article';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import {
  READING_LIST_STORAGE_KEY,
  type SavedEntry,
  readReadingList,
  saveEntry,
} from '../lib/readingList';
import type * as ArticleResource from '../resources/articleResource';
import { makeSummary } from '../test/factories';
import { renderWithProviders } from '../test/render';

const getSavedArticles = vi.fn<typeof ArticleResource.getSavedArticles>();

// The real hook runs over a mocked resource: what is said about an entry depends on both.
vi.mock('../resources/articleResource', () => ({
  getSavedArticles: (...args: Parameters<typeof ArticleResource.getSavedArticles>) =>
    getSavedArticles(...args),
}));

const { ReadingListPage } = await import('./ReadingListPage');

const entry = (slug: string, overrides: Partial<SavedEntry> = {}): SavedEntry => ({
  slug,
  headline: `Rubrik ${slug}`,
  language: 'sv',
  ...overrides,
});
const store = (...entries: SavedEntry[]) =>
  window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(entries));
const found = (slug: string, versions = [slug]): SavedArticle => ({
  slug,
  versions,
  article: makeSummary({ slug, headline: `Rubrik ${slug}` }),
});
/** The function, when only these addresses are public. */
const publicAre = (...slugs: string[]) =>
  getSavedArticles.mockImplementation(async (asked) =>
    ok(asked.filter((slug) => slugs.includes(slug)).map((slug) => found(slug))),
  );
const headlines = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
const items = () => screen.findAllByTestId('reading-list-item');
const removeButton = (slug: string) =>
  screen.getByRole('button', { name: `Ta bort: Rubrik ${slug}` });

/** As when another tab has changed the list. */
const inAnotherTab = (...entries: SavedEntry[]) =>
  act(() => {
    store(...entries);
    window.dispatchEvent(new StorageEvent('storage', { key: READING_LIST_STORAGE_KEY }));
  });

describe('ReadingListPage (US-0106)', () => {
  beforeEach(() => {
    getSavedArticles.mockReset();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('explains how to save when the list is empty, says where it is, and is not indexed (FR2.4, FR2.5, NFR5)', () => {
    renderWithProviders(<ReadingListPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Läslista');
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Spara artikeln');
    expect(screen.getByTestId('reading-list-device')).toHaveTextContent(
      'Listan finns bara i den här webbläsaren. Den kan försvinna',
    );
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(getSavedArticles).not.toHaveBeenCalled();
  });

  it('shows the saved articles as cards, the latest first (FR2.2)', async () => {
    store(entry('ny'), entry('gammal'));
    publicAre('gammal', 'ny');
    renderWithProviders(<ReadingListPage />);
    expect(screen.getByTestId('skeleton')).toBeInTheDocument();
    expect(await items()).toHaveLength(2);
    expect(headlines()).toEqual(['Rubrik ny', 'Rubrik gammal']);
    expect(screen.getAllByTestId('article-card')[0]).toHaveAttribute('href', '/articles/ny');
    expect(getSavedArticles).toHaveBeenCalledExactlyOnceWith(['ny', 'gammal'], 'sv');
  });

  it('removes one, moves the focus on and announces it, without fetching again (FR2.3, NFR3)', async () => {
    store(entry('a'), entry('b'), entry('c'));
    publicAre('a', 'b', 'c');
    renderWithProviders(<ReadingListPage />);
    await items();

    await userEvent.click(removeButton('b'));
    expect(headlines()).toEqual(['Rubrik a', 'Rubrik c']);
    expect(removeButton('c')).toHaveFocus();
    expect(screen.getByTestId('reading-list-announcement')).toHaveTextContent(
      '”Rubrik b” är borttagen från läslistan.',
    );
    await userEvent.keyboard('{Enter}');
    expect(removeButton('a')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    expect(readReadingList()).toEqual([]);
    expect(getSavedArticles).toHaveBeenCalledOnce();
  });

  it('says when the browser cannot remove, and keeps the article', async () => {
    store(entry('a'));
    publicAre('a');
    renderWithProviders(<ReadingListPage />);
    await items();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    await userEvent.click(removeButton('a'));
    expect(screen.getByRole('alert')).toHaveTextContent('Artikeln kunde inte tas bort.');
    expect(headlines()).toEqual(['Rubrik a']);
  });

  it('explains one that is not public, without a link or image, until it is again (FR4.1, FR4.3, FR4.4)', async () => {
    store(entry('borta', { otherSlug: 'gone', headline: 'Gone', language: 'en' }), entry('kvar'));
    publicAre('kvar');
    const { unmount } = renderWithProviders(<ReadingListPage />);
    const gone = within((await items())[0]!);
    expect(gone.getByRole('heading', { name: 'Gone' })).toHaveAttribute('lang', 'en');
    expect(gone.getByText('Artikeln är inte tillgänglig just nu.')).toBeInTheDocument();
    expect(gone.queryByRole('link')).not.toBeInTheDocument();
    expect(gone.queryByRole('img')).not.toBeInTheDocument();
    expect(gone.getByRole('button', { name: 'Ta bort: Gone' })).toBeInTheDocument();
    expect(readReadingList()).toHaveLength(2);
    unmount();

    // Published again, in the other language only.
    publicAre('gone', 'kvar');
    renderWithProviders(<ReadingListPage />);
    await items();
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('article-card')[0]).toHaveAttribute('href', '/articles/gone');
  });

  it('shows an error with a retry, and neither removes nor judges anything (FR2.6, NFR6)', async () => {
    store(entry('a'), entry('b'), entry('c'));
    getSavedArticles.mockResolvedValueOnce(err('network'));
    renderWithProviders(<ReadingListPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Artiklarna kunde inte hämtas.');
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
    expect(readReadingList()).toHaveLength(3);

    publicAre('a', 'b', 'c');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(await items()).toHaveLength(3);
  });

  it('shows two saved versions as one once they are linked, without another request (FR3.1)', async () => {
    store(entry('freedom'), entry('frihet'));
    getSavedArticles.mockResolvedValue(
      ok([found('freedom', ['freedom', 'frihet']), found('frihet', ['frihet', 'freedom'])]),
    );
    renderWithProviders(<ReadingListPage />);
    expect(await items()).toHaveLength(1);
    await waitFor(() => expect(readReadingList()).toHaveLength(1));
    expect(readReadingList()[0]).toMatchObject({ slug: 'freedom', otherSlug: 'frihet' });
    expect(getSavedArticles).toHaveBeenCalledOnce();
  });

  it('asks about one that another tab adds, and never calls it unavailable before the answer', async () => {
    store(entry('a'));
    publicAre('a');
    renderWithProviders(<ReadingListPage />);
    await items();

    publicAre('a', 'b');
    inAnotherTab(entry('b'), entry('a'));
    expect(screen.getByTestId('skeleton')).toBeInTheDocument();
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
    expect(await items()).toHaveLength(2);
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
  });

  it('asks again about one that was unavailable, removed, and then saved in another tab', async () => {
    store(entry('a'), entry('b'));
    publicAre('b');
    renderWithProviders(<ReadingListPage />);
    await items();
    expect(screen.getByTestId('reading-list-unavailable')).toBeInTheDocument();

    inAnotherTab(entry('b'));
    publicAre('a', 'b');
    inAnotherTab(entry('a'), entry('b'));
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
    expect(await items()).toHaveLength(2);
    expect(screen.queryByTestId('reading-list-unavailable')).not.toBeInTheDocument();
  });

  it('is in English for a reader of English, and asks for that language (FR3.2, NFR4)', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    saveEntry(entry('borta'));
    publicAre();
    renderWithProviders(<ReadingListPage />);
    expect(await screen.findByText('The article is not available right now.')).toBeInTheDocument();
    expect(getSavedArticles).toHaveBeenCalledWith(['borta'], 'en');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Reading list');
    expect(screen.getByRole('button', { name: 'Remove: Rubrik borta' })).toBeInTheDocument();
  });
});
