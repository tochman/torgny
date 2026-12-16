import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FilterOptions } from '../domain/article';
import type { PageScope } from '../resources/articleResource';
import type { ArticleFeed, FeedFilters, ResourceHook } from '../resources/useArticle';
import { makeFilterOptions, makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useArticleFeed = vi.fn<(filters: FeedFilters) => ArticleFeed>();
const useFilterOptions = vi.fn<(page: PageScope) => ResourceHook<FilterOptions>>();

vi.mock('../resources/useArticle', () => ({
  useArticleFeed: (filters: FeedFilters) => useArticleFeed(filters),
  useFilterOptions: (page: PageScope) => useFilterOptions(page),
}));

const { SectionPage } = await import('./SectionPage');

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

function optionTexts(testId: string): (string | null)[] {
  return within(screen.getByTestId(testId))
    .getAllByRole('option')
    .map((option) => option.textContent);
}

beforeEach(() => {
  useFilterOptions.mockReset();
  useFilterOptions.mockReturnValue({ state: 'ready', data: makeFilterOptions(), reload: vi.fn() });
});

describe('SectionPage filters (FR3)', () => {
  beforeEach(() => {
    useArticleFeed.mockReset();
    useArticleFeed.mockReturnValue(feed({ articles: [makeSummary()], total: 1 }));
    stubReducedMotion(false);
  });

  it('offers only what the page’s articles have, plus "Alla" (FR2.3, FR3.4)', () => {
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu' });
    expect(useFilterOptions).toHaveBeenCalledWith({ section: 'eu' });
    const chips = within(screen.getByTestId('format-filter')).getAllByRole('button');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Alla', 'Analys', 'Notis']);
    expect(optionTexts('filter-coverage')).toEqual(['Alla', 'Europa', 'Sverige']);
    expect(optionTexts('filter-topic')).toEqual(['Alla', 'Energi', 'Försvar']);
    expect(optionTexts('filter-language')).toEqual(['Alla', 'Svenska', 'Engelska']);
  });

  it('combines the chosen filters, and removes one at a time (FR3.3)', async () => {
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu?format=notice' });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Område' }), 'Sverige');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Ämne' }), 'Försvar');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Språk' }), 'Engelska');
    const all = { section: 'eu', format: 'notice', coverage: 'sverige', topic: 'Försvar', language: 'en' };
    expect(useArticleFeed).toHaveBeenLastCalledWith(all);
    // What is offered does not depend on what is chosen.
    expect(useFilterOptions).toHaveBeenLastCalledWith({ section: 'eu' });

    await userEvent.selectOptions(screen.getByTestId('filter-topic'), 'Alla');
    expect(useArticleFeed).toHaveBeenLastCalledWith({ ...all, topic: undefined });

    // European coverage in Swedish: neither area is tied to a language (US-0706 AC4).
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Område' }), 'Europa');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Språk' }), 'Svenska');
    expect(useArticleFeed).toHaveBeenLastCalledWith({ ...all, topic: undefined, coverage: 'europa', language: 'sv' });
  });

  it('ignores unknown values in the address and filters on no language by itself (FR3.7, FR3.8)', () => {
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu?format=podcast&coverage=mars&language=de&topic=' });
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'eu' });
    expect(screen.getByTestId('format-chip-all')).toHaveAttribute('aria-pressed', 'true');
    for (const name of ['coverage', 'topic', 'language']) {
      expect(screen.getByTestId(`filter-${name}`)).toHaveDisplayValue('Alla');
    }
  });

  it('shows an unknown topic as the choice and clears every filter, with focus on the heading (FR3.6, FR3.7)', async () => {
    useArticleFeed.mockReturnValue(feed());
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu?topic=Finns+inte&format=series' });
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'eu', format: 'series', topic: 'Finns inte' });
    expect(screen.getByTestId('filter-topic')).toHaveDisplayValue('Finns inte');
    expect(screen.getByText('Finns inte')).toBeDisabled();
    expect(screen.getByTestId('format-chip-series')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('empty-state')).toHaveTextContent('Inget inom EU matchar filtren');

    await userEvent.click(screen.getByRole('button', { name: 'Visa alla' }));
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'eu' });
    expect(screen.getByTestId('filter-topic')).toHaveDisplayValue('Alla');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it.each([
    ['are loading', { state: 'loading', reload: vi.fn() }],
    ['failed to load', { state: 'error', error: 'network', reload: vi.fn() }],
  ] as [string, ResourceHook<FilterOptions>][])('keeps the list and the choice when the options %s', (_name, options) => {
    useFilterOptions.mockReturnValue(options);
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu?format=notice&coverage=sverige' });
    expect(screen.getByTestId('article-list')).toBeInTheDocument();
    expect(screen.getByTestId('format-chip-notice')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('filter-coverage')).toHaveDisplayValue('Sverige');
  });

  it('lists coverage area Sweden on the Sverige page, without a coverage filter (FR3.1, FR3.2)', () => {
    renderWithProviders(<SectionPage section="sverige" />, { path: '/sverige?coverage=europa&language=en' });
    expect(useArticleFeed).toHaveBeenLastCalledWith({ coverage: 'sverige', language: 'en' });
    expect(useFilterOptions).toHaveBeenCalledWith({ coverage: 'sverige' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sverige');
    expect(document.title).toBe('Sverige – Torgny');
    expect(screen.queryByTestId('filter-coverage')).not.toBeInTheDocument();
    expect(screen.getByTestId('filter-topic')).toBeInTheDocument();
  });
});

describe('SectionPage (FR8)', () => {
  beforeEach(() => {
    useArticleFeed.mockReset();
    stubReducedMotion(false);
  });

  it('shows the section heading, a lead card, the grid and "Visa fler artiklar"', async () => {
    const articles = Array.from({ length: 9 }, () => makeSummary());
    const loadMore = vi.fn();
    useArticleFeed.mockReturnValue(feed({ articles, total: 12, hasMore: true, loadMore }));
    renderWithProviders(<SectionPage section="eu" />, { path: '/eu' });

    expect(useArticleFeed).toHaveBeenCalledWith({ section: 'eu' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('EU');
    expect(document.title).toBe('EU – Torgny');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(8);
    expect(screen.getByTestId('list-count')).toHaveTextContent('9 av 12 artiklar visas');
    await userEvent.click(screen.getByRole('button', { name: 'Visa fler artiklar' }));
    expect(loadMore).toHaveBeenCalledOnce();
  });

  it('filters by format through the address', async () => {
    useArticleFeed.mockReturnValue(feed({ articles: [makeSummary({ format: 'notice' })], total: 1 }));
    renderWithProviders(<SectionPage section="politik" />, { path: '/politik?format=notice' });

    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'politik', format: 'notice' });
    expect(screen.getByTestId('format-chip-notice')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByTestId('format-chip-all'));
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'politik' });
  });

  it('ignores an unknown format in the address', () => {
    useArticleFeed.mockReturnValue(feed());
    renderWithProviders(<SectionPage section="politik" />, { path: '/politik?format=podcast' });
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'politik' });
  });

  it('explains an empty filtered view and offers "Visa alla" (FR8.4)', async () => {
    useArticleFeed.mockReturnValue(feed());
    renderWithProviders(<SectionPage section="analys" />, { path: '/analys?format=notice' });
    const empty = screen.getByTestId('empty-state');
    expect(within(empty).getByRole('heading')).toHaveTextContent('Inga notiser inom Analys ännu');
    await userEvent.click(within(empty).getByRole('button', { name: 'Visa alla' }));
    expect(useArticleFeed).toHaveBeenLastCalledWith({ section: 'analys' });
  });

  it('links to the front page when the whole section is empty', () => {
    useArticleFeed.mockReturnValue(feed());
    renderWithProviders(<SectionPage section="ideer" />, { path: '/ideer' });
    expect(screen.getByRole('link', { name: 'Visa alla' })).toHaveAttribute('href', '/');
  });

  it('shows a skeleton while loading and a retry on error', async () => {
    useArticleFeed.mockReturnValue(feed({ state: 'loading' }));
    const { unmount } = renderWithProviders(<SectionPage section="eu" />);
    expect(screen.getByRole('status')).toHaveTextContent('Laddar…');
    unmount();

    const reload = vi.fn();
    useArticleFeed.mockReturnValue(feed({ state: 'error', reload }));
    renderWithProviders(<SectionPage section="eu" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Artiklarna kunde inte hämtas.');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('moves focus to the first new card after loading more (FR8.3)', async () => {
    const first = Array.from({ length: 9 }, () => makeSummary());
    const more = [makeSummary({ headline: 'Ny artikel' })];
    let current = feed({ articles: first, total: 10, hasMore: true });
    const loadMore = vi.fn(() => {
      current = feed({ articles: [...first, ...more], total: 10, hasMore: false });
    });
    current.loadMore = loadMore;
    useArticleFeed.mockImplementation(() => current);

    const { rerender } = renderWithProviders(<SectionPage section="eu" />);
    await userEvent.click(screen.getByTestId('load-more'));
    rerender(<SectionPage section="eu" />);
    expect(screen.getByRole('link', { name: /Ny artikel/ })).toHaveFocus();
  });
});
