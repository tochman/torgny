import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArticleFeed, FeedFilters } from '../resources/useArticle';
import { makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useArticleFeed = vi.fn<(filters: FeedFilters) => ArticleFeed>();

vi.mock('../resources/useArticle', () => ({
  useArticleFeed: (filters: FeedFilters) => useArticleFeed(filters),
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
