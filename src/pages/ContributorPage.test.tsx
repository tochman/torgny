import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Contributor } from '../domain/article';
import type { ArticleFeed, FeedFilters, ResourceHook } from '../resources/useArticle';
import { makeContributor, makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useContributor = vi.fn<(slug: string) => ResourceHook<Contributor>>();
const useContributors = vi.fn<() => ResourceHook<Contributor[]>>();
const useArticleFeed = vi.fn<(filters: FeedFilters) => ArticleFeed>();

vi.mock('../resources/useArticle', () => ({
  useContributor: (slug: string) => useContributor(slug),
  useContributors: () => useContributors(),
  useArticleFeed: (filters: FeedFilters) => useArticleFeed(filters),
}));

const { ContributorPage } = await import('./ContributorPage');
const { ContributorsPage } = await import('./ContributorsPage');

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

function renderProfile(slug = 'bart-ketling') {
  return renderWithProviders(<ContributorPage />, { path: `/skribenter/${slug}`, route: '/skribenter/:slug' });
}

describe('ContributorPage (FR9.1, FR9.3)', () => {
  beforeEach(() => {
    useContributor.mockReset();
    useArticleFeed.mockReset();
    stubReducedMotion(false);
  });

  it('shows the profile and the contributor’s articles without repeating the byline', () => {
    useContributor.mockReturnValue({ state: 'ready', data: makeContributor(), reload: vi.fn() });
    useArticleFeed.mockReturnValue(feed({ articles: [makeSummary({ headline: 'En analys', origin: 'editorial' })], total: 1 }));
    renderProfile();

    expect(useContributor).toHaveBeenCalledWith('bart-ketling');
    expect(useArticleFeed).toHaveBeenCalledWith({ contributor: 'bart-ketling' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bart Ketling');
    expect(screen.getByText('Skribent')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Ämnen' })).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '+ Följ, kommer snart' })).toBeDisabled();
    expect(screen.getByTestId('contributor-article-count')).toHaveTextContent('3 artiklar');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Publicerat av Bart Ketling');
    expect(screen.getByTestId('article-meta')).not.toHaveTextContent('Bart Ketling');
    expect(document.title).toBe('Bart Ketling – Torgny');
  });

  it('marks role, biography, topics and metadata with the profile’s language (FR4.2)', () => {
    const contributor = makeContributor({ language: 'en', role: 'Policy analyst', bio: 'Writes on energy.', topics: ['Energy'] });
    useContributor.mockReturnValue({ state: 'ready', data: contributor, reload: vi.fn() });
    useArticleFeed.mockReturnValue(feed());
    renderProfile();

    for (const text of ['Policy analyst', 'Writes on energy.', 'Energy']) {
      expect(screen.getByText(text)).toHaveAttribute('lang', 'en');
    }
    expect(document.documentElement).toHaveAttribute('lang', 'sv');
    expect(document.head.querySelector('meta[property="og:locale"]')).toHaveAttribute('content', 'en_GB');
  });

  it('says so when the contributor has published nothing', () => {
    useContributor.mockReturnValue({ state: 'ready', data: makeContributor({ topics: [], articleCount: 0 }), reload: vi.fn() });
    useArticleFeed.mockReturnValue(feed());
    renderProfile();
    expect(screen.getByText('Bart Ketling har inte publicerat något ännu.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ämnen' })).not.toBeInTheDocument();
  });

  it('renders not found for an unknown contributor', () => {
    useContributor.mockReturnValue({ state: 'error', error: 'not_found', reload: vi.fn() });
    renderProfile('finns-inte');
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });

  it('shows loading, then a retry on a network error', async () => {
    useContributor.mockReturnValue({ state: 'loading', reload: vi.fn() });
    const { unmount } = renderProfile();
    expect(screen.getByRole('status')).toHaveTextContent('Laddar…');
    unmount();

    const reload = vi.fn();
    useContributor.mockReturnValue({ state: 'error', error: 'network', reload });
    renderProfile();
    expect(screen.getByRole('alert')).toHaveTextContent('Skribenten kunde inte visas.');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('ContributorsPage (FR9.2)', () => {
  beforeEach(() => {
    useContributors.mockReset();
    stubReducedMotion(false);
  });

  it('lists every contributor with a link to the profile', () => {
    useContributors.mockReturnValue({
      state: 'ready',
      data: [makeContributor(), makeContributor({ slug: 'erik-lund', name: 'Erik Lund', articleCount: 1, portraitUrl: undefined })],
      reload: vi.fn(),
    });
    renderWithProviders(<ContributorsPage />);
    const links = screen.getAllByTestId('contributor-list-link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/skribenter/bart-ketling', '/skribenter/erik-lund']);
    expect(links[1]).toHaveTextContent('1 artikel');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Skribenter');
  });

  it('handles empty, loading and error states', async () => {
    useContributors.mockReturnValue({ state: 'ready', data: [], reload: vi.fn() });
    const { unmount } = renderWithProviders(<ContributorsPage />);
    expect(screen.getByText('Inga skribenter ännu.')).toBeInTheDocument();
    unmount();

    useContributors.mockReturnValue({ state: 'loading', reload: vi.fn() });
    const second = renderWithProviders(<ContributorsPage />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    second.unmount();

    const reload = vi.fn();
    useContributors.mockReturnValue({ state: 'error', error: 'network', reload });
    renderWithProviders(<ContributorsPage />);
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });
});
