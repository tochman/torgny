import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Contributor } from '../domain/article';
import type { ArticleFeed, FeedFilters, ResourceHook } from '../resources/useArticle';
import { makeContributor, makeFilterOptions, makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useArticleFeed = vi.fn<(filters: FeedFilters) => ArticleFeed>();
const useContributorSearch = vi.fn<(q: string) => ResourceHook<Contributor[]>>();
const useFilterOptions = vi.fn();

vi.mock('../resources/useArticle', () => ({
  useArticleFeed: (filters: FeedFilters) => useArticleFeed(filters),
  useContributorSearch: (q: string) => useContributorSearch(q),
  useFilterOptions: (page: object) => useFilterOptions(page),
}));

const { SearchPage } = await import('./SearchPage');

function feed(overrides: Partial<ArticleFeed> = {}): ArticleFeed {
  return {
    state: 'ready',
    articles: [],
    total: 0,
    hasMore: false,
    isLoadingMore: false,
    loadMoreFailed: false,
    loadMore: vi.fn(),
    reload: vi.fn(),
    ...overrides,
  } as ArticleFeed;
}

const people = (data: Contributor[]): ResourceHook<Contributor[]> => ({
  state: 'ready',
  data,
  reload: vi.fn(),
});

/** The address, and the browser's back button. */
function Address() {
  const { search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="address">{decodeURIComponent(search)}</output>
      <button type="button" onClick={() => void navigate(-1)}>
        Bakåt
      </button>
    </>
  );
}

function renderAt(path: string) {
  return renderWithProviders(
    <>
      <SearchPage />
      <Address />
    </>,
    { path },
  );
}

const field = () => screen.getByRole('searchbox', { name: 'Sök artiklar och skribenter' });
const address = () => screen.getByTestId('address').textContent;

describe('SearchPage (FR2)', () => {
  beforeEach(() => {
    stubReducedMotion(false);
    useArticleFeed.mockReset();
    useArticleFeed.mockReturnValue(feed({ articles: [makeSummary()], total: 1 }));
    useContributorSearch.mockReset();
    useContributorSearch.mockReturnValue(people([]));
    useFilterOptions.mockReset();
    useFilterOptions.mockReturnValue({
      state: 'ready',
      data: makeFilterOptions(),
      reload: vi.fn(),
    });
  });

  it('starts with an empty field, without a hint or a request', () => {
    renderAt('/sok');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sök');
    expect(field()).toHaveValue('');
    expect(screen.getByTestId('search-hint')).toBeEmptyDOMElement();
    expect(useArticleFeed).not.toHaveBeenCalled();
    expect(useContributorSearch).not.toHaveBeenCalled();
    expect(document.title).toBe('Sök – Torgny');
  });

  it('searches from the field with Enter, and puts the text in the address (FR2.2, FR2.7)', async () => {
    renderAt('/sok');
    await userEvent.type(field(), '  elpriser {Enter}');
    expect(address()).toBe('?q=elpriser');
    expect(field()).toHaveValue('elpriser');
    expect(useArticleFeed).toHaveBeenLastCalledWith({ q: 'elpriser' });
    expect(useContributorSearch).toHaveBeenLastCalledWith('elpriser');
  });

  it('shows contributors before articles, with what a list normally shows (FR2.3, FR2.5)', () => {
    useContributorSearch.mockReturnValue(
      people([makeContributor({ language: 'en', role: 'Policy analyst' })]),
    );
    useArticleFeed.mockReturnValue(
      feed({ articles: [makeSummary({ headline: 'Elpriset', origin: 'sponsored' })], total: 1 }),
    );
    renderAt('/sok?q=energi');
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent)
        .slice(0, 2),
    ).toEqual(['Skribenter', 'Artiklar']);
    const contributor = screen.getByTestId('search-contributor');
    expect(contributor).toHaveAttribute('href', '/skribenter/bart-ketling');
    expect(contributor).toHaveTextContent('3 artiklar');
    expect(within(contributor).getByText('Policy analyst')).toHaveAttribute('lang', 'en');
    const articles = screen.getByRole('region', { name: 'Artiklar' });
    expect(articles).toHaveTextContent('Elpriset');
    expect(articles).toHaveTextContent('Sponsrat');
  });

  it('announces the number of hits and loads more (FR2.8)', async () => {
    const loadMore = vi.fn();
    const articles = Array.from({ length: 9 }, () => makeSummary());
    useArticleFeed.mockReturnValue(feed({ articles, total: 12, hasMore: true, loadMore }));
    renderAt('/sok?q=energi');
    expect(screen.getByTestId('search-count')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('search-count')).toHaveTextContent('12 artiklar matchar ”energi”');
    await userEvent.click(screen.getByTestId('load-more'));
    expect(loadMore).toHaveBeenCalledOnce();
  });

  it('keeps text and filters in the address, and follows the back button (FR2.6, FR2.7)', async () => {
    renderAt('/sok?q=energi&language=en');
    expect(useArticleFeed).toHaveBeenLastCalledWith({ q: 'energi', language: 'en' });
    await userEvent.selectOptions(screen.getByTestId('filter-topic'), 'Energi');
    expect(address()).toBe('?q=energi&language=en&topic=Energi');
    // Filters do not affect the contributors.
    expect(useContributorSearch).toHaveBeenLastCalledWith('energi');

    await userEvent.clear(field());
    await userEvent.type(field(), 'skola');
    await userEvent.click(screen.getByRole('button', { name: 'Sök' }));
    expect(address()).toBe('?q=skola&language=en&topic=Energi');

    await userEvent.click(screen.getByRole('button', { name: 'Bakåt' }));
    expect(field()).toHaveValue('energi');
    expect(useArticleFeed).toHaveBeenLastCalledWith({
      q: 'energi',
      language: 'en',
      topic: 'Energi',
    });
  });

  it('clears the filters but keeps the text when filters hide every hit (FR2.9)', async () => {
    useArticleFeed.mockReturnValue(feed());
    renderAt('/sok?q=energi&language=en');
    await userEvent.click(screen.getByRole('button', { name: 'Rensa filtren' }));
    expect(address()).toBe('?q=energi');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    // Without filters there is nothing to clear: the advice is another word.
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Inga träffar på ”energi”');
    expect(screen.getByTestId('empty-state')).toHaveTextContent('prova ett annat ord');
    expect(screen.queryByTestId('empty-state-action')).not.toBeInTheDocument();
  });

  it('does not say that nothing was found when a contributor was', () => {
    useArticleFeed.mockReturnValue(feed());
    useContributorSearch.mockReturnValue(people([makeContributor()]));
    renderAt('/sok?q=ketling');
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Inga artiklar matchar ”ketling”');
  });

  it.each([
    ['a', 'Skriv minst 2 tecken.'],
    ['', 'Skriv minst 2 tecken.'],
    ['x'.repeat(101), 'Skriv högst 100 tecken.'],
  ])('shows a hint instead of searching for %j (FR2.10)', async (text, hint) => {
    renderAt('/sok');
    if (text) {
      await userEvent.click(field());
      await userEvent.paste(text);
    }
    await userEvent.click(screen.getByTestId('search-submit'));
    expect(screen.getByTestId('search-hint')).toHaveTextContent(hint);
    expect(field()).toHaveFocus();
    expect(field()).toHaveAccessibleDescription(hint);
    expect(field()).toBeInvalid();
    expect(useArticleFeed).not.toHaveBeenCalled();
  });

  it('waits for both answers, so that the list does not jump', () => {
    useContributorSearch.mockReturnValue({ state: 'loading', reload: vi.fn() });
    renderAt('/sok?q=energi');
    expect(screen.queryByTestId('article-list')).not.toBeInTheDocument();
    expect(screen.getByTestId('search-count')).toBeEmptyDOMElement();
  });

  it('shows the articles when only the contributor search fails, and a retry when the articles do', async () => {
    useContributorSearch.mockReturnValue({ state: 'error', error: 'network', reload: vi.fn() });
    const { unmount } = renderAt('/sok?q=energi');
    expect(screen.getByTestId('article-list')).toBeInTheDocument();
    unmount();

    const reload = vi.fn();
    useArticleFeed.mockReturnValue(feed({ state: 'error', reload }));
    renderAt('/sok?q=energi');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });
});
