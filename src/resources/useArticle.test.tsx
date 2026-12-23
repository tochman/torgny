import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Language } from '../domain/article';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { useLanguage } from '../i18n/language';
import type { ArticleListFilters, PageScope } from './articleResource';
import {
  makeArticle,
  makeContributor,
  makeFilterOptions,
  makeHomeSlots,
  makeSummary,
} from '../test/factories';

const getArticleBySlug = vi.fn();
const getHome = vi.fn();
const listArticles = vi.fn();
const getContributor = vi.fn();
const listContributors = vi.fn();
const getFilterOptions = vi.fn();
const getRelated = vi.fn();
const searchContributors = vi.fn();

/** Every request that says which language the reader has the site in, and that language. */
const asked = vi.fn();

vi.mock('./articleResource', () => ({
  getRelated: (slug: string, reader: Language) => {
    asked('related', reader);
    return getRelated(slug);
  },
  searchContributors: (q: string, reader: Language) => {
    asked('contributorSearch', reader);
    return searchContributors(q);
  },
  getArticleBySlug: (slug: string) => getArticleBySlug(slug),
  getHome: (reader: Language) => {
    asked('home', reader);
    return getHome();
  },
  listArticles: (filters: ArticleListFilters, reader: Language) => {
    asked('list', reader);
    return listArticles(filters);
  },
  getContributor: (slug: string, reader: Language) => {
    asked('contributor', reader);
    return getContributor(slug);
  },
  listContributors: (reader: Language) => {
    asked('contributors', reader);
    return listContributors();
  },
  getFilterOptions: (page: PageScope) => getFilterOptions(page),
}));

const {
  useArticle,
  useArticleFeed,
  useContributor,
  useContributorSearch,
  useContributors,
  useFilterOptions,
  useHome,
  useRelated,
} = await import('./useArticle');

beforeEach(() => {
  for (const mock of [
    getArticleBySlug,
    getHome,
    listArticles,
    getContributor,
    listContributors,
    getFilterOptions,
    getRelated,
    searchContributors,
  ]) {
    mock.mockReset();
  }
});

describe('useArticle', () => {
  it('starts loading, then becomes ready with the article', async () => {
    const article = makeArticle();
    getArticleBySlug.mockResolvedValue({ ok: true, data: article });

    const { result } = renderHook(() => useArticle(article.slug));

    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current).toMatchObject({ state: 'ready', data: article });
    expect(getArticleBySlug).toHaveBeenCalledWith(article.slug);
  });

  it('becomes error, and reload retries', async () => {
    getArticleBySlug.mockResolvedValueOnce({ ok: false, error: 'network' });

    const { result } = renderHook(() => useArticle('x'));
    await waitFor(() => expect(result.current).toMatchObject({ state: 'error', error: 'network' }));

    getArticleBySlug.mockResolvedValueOnce({ ok: true, data: makeArticle() });
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(getArticleBySlug).toHaveBeenCalledTimes(2);
  });

  it('turns an unexpected rejection into a logged network error', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getHome.mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useHome());

    await waitFor(() => expect(result.current).toMatchObject({ state: 'error', error: 'network' }));
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe('the reader’s language (US-0104 FR2.6)', () => {
  it('is in every request, which is made again on a switch, also for more articles', async () => {
    getHome.mockResolvedValue({ ok: true, data: makeHomeSlots() });
    getContributor.mockResolvedValue({ ok: true, data: makeContributor() });
    listContributors.mockResolvedValue({ ok: true, data: [] });
    searchContributors.mockResolvedValue({ ok: true, data: [] });
    getRelated.mockResolvedValue({ ok: true, data: { articles: [], contributors: [] } });
    listArticles.mockResolvedValue({ ok: true, data: { articles: [makeSummary()], total: 2 } });
    asked.mockClear();

    const { result } = renderHook(
      () => {
        const feed = useArticleFeed({ section: 'eu' }, 1);
        useHome();
        useContributor('bart-ketling');
        useContributors();
        useContributorSearch('bart');
        useRelated('europa');
        return { feed, setLanguage: useLanguage().setLanguage };
      },
      { wrapper: LanguageProvider },
    );
    const all = ['contributor', 'contributorSearch', 'contributors', 'home', 'list', 'related'];
    const requests = () => asked.mock.calls.map((call) => call.join(' ')).sort();
    await waitFor(() => expect(result.current.feed.state).toBe('ready'));
    expect(requests()).toEqual(all.map((name) => `${name} sv`));

    asked.mockClear();
    act(() => result.current.setLanguage('en'));
    await waitFor(() => expect(result.current.feed.state).toBe('ready'));
    expect(requests()).toEqual(all.map((name) => `${name} en`));

    asked.mockClear();
    await act(async () => result.current.feed.loadMore());
    expect(requests()).toEqual(['list en']);
  });
});

describe('useHome, useContributor, useContributors', () => {
  it('load their data', async () => {
    getHome.mockResolvedValue({ ok: true, data: makeHomeSlots() });
    getContributor.mockResolvedValue({ ok: true, data: makeContributor() });
    listContributors.mockResolvedValue({ ok: true, data: [makeContributor()] });

    const home = renderHook(() => useHome());
    const one = renderHook(() => useContributor('bart-ketling'));
    const all = renderHook(() => useContributors());

    await waitFor(() => expect(home.result.current.state).toBe('ready'));
    await waitFor(() => expect(one.result.current.state).toBe('ready'));
    await waitFor(() => expect(all.result.current.state).toBe('ready'));
    expect(getContributor).toHaveBeenCalledWith('bart-ketling');
  });
});

describe('useRelated and useContributorSearch (FR1, FR2.3)', () => {
  it('load again for another article or another text', async () => {
    getRelated.mockResolvedValue({ ok: true, data: { articles: [makeSummary()], contributors: [] } });
    searchContributors.mockResolvedValue({ ok: true, data: [makeContributor()] });
    const { result, rerender } = renderHook(
      ({ key }) => ({ related: useRelated(key), people: useContributorSearch(key) }),
      { initialProps: { key: 'ett' } },
    );
    await waitFor(() => expect(result.current.related.state).toBe('ready'));
    await waitFor(() => expect(result.current.people.state).toBe('ready'));

    rerender({ key: 'två' });
    expect(result.current.related.state).toBe('loading');
    expect(result.current.people.state).toBe('loading');
    await waitFor(() => expect(result.current.people.state).toBe('ready'));
    expect(getRelated).toHaveBeenLastCalledWith('två');
    expect(searchContributors).toHaveBeenLastCalledWith('två');
  });

  it('give an error state when the request fails', async () => {
    getRelated.mockResolvedValue({ ok: false, error: 'network' });
    searchContributors.mockResolvedValue({ ok: false, error: 'network' });
    const related = renderHook(() => useRelated('x'));
    const people = renderHook(() => useContributorSearch('xy'));
    await waitFor(() => expect(related.result.current).toMatchObject({ state: 'error', error: 'network' }));
    await waitFor(() => expect(people.result.current).toMatchObject({ state: 'error', error: 'network' }));
  });
});

describe('search texts in the log (NFR5)', () => {
  it('are left out when a request fails unexpectedly', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const page = { ok: true, data: { articles: [makeSummary()], total: 2 } };
    listArticles.mockResolvedValueOnce(page).mockRejectedValue(new Error('boom'));
    searchContributors.mockRejectedValue(new Error('boom'));

    const people = renderHook(() => useContributorSearch('hemligtord'));
    const feed = renderHook(() => useArticleFeed({ q: 'hemligtord' }));
    await waitFor(() => expect(people.result.current.state).toBe('error'));
    await waitFor(() => expect(feed.result.current.state).toBe('ready'));
    act(() => feed.result.current.loadMore());
    await waitFor(() => expect(feed.result.current.loadMoreFailed).toBe(true));
    act(() => feed.result.current.reload());
    await waitFor(() => expect(feed.result.current.state).toBe('error'));

    expect(consoleError).toHaveBeenCalledTimes(3);
    expect(consoleError.mock.calls.flat().map(String).join(' ')).not.toContain('hemligtord');
    consoleError.mockRestore();
  });
});

describe('useFilterOptions (FR3.4)', () => {
  it('loads once per page, and again for another page', async () => {
    getFilterOptions.mockResolvedValue({ ok: true, data: makeFilterOptions() });
    const { result, rerender } = renderHook(({ page }) => useFilterOptions(page), {
      initialProps: { page: { section: 'eu' } as PageScope },
    });
    await waitFor(() => expect(result.current).toMatchObject({ state: 'ready', data: makeFilterOptions() }));

    rerender({ page: { section: 'eu' } });
    expect(getFilterOptions).toHaveBeenCalledTimes(1);

    rerender({ page: { coverage: 'sverige' } });
    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(getFilterOptions).toHaveBeenLastCalledWith({ coverage: 'sverige' });
  });
});

describe('useArticleFeed (FR8.3)', () => {
  const page = (count: number, total: number) => ({
    ok: true,
    data: { articles: Array.from({ length: count }, () => makeSummary()), total },
  });

  it('loads 9, appends the next page and reports hasMore', async () => {
    listArticles.mockResolvedValueOnce(page(9, 12)).mockResolvedValueOnce(page(3, 12));

    const { result } = renderHook(() => useArticleFeed({ section: 'eu' }));

    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.articles).toHaveLength(9);
    expect(result.current.hasMore).toBe(true);
    expect(listArticles).toHaveBeenLastCalledWith({ section: 'eu', limit: 9, offset: 0 });

    act(() => result.current.loadMore());
    expect(result.current.isLoadingMore).toBe(true);
    await waitFor(() => expect(result.current.articles).toHaveLength(12));
    expect(listArticles).toHaveBeenLastCalledWith({ section: 'eu', limit: 9, offset: 9 });
    expect(result.current.hasMore).toBe(false);
    expect(result.current.isLoadingMore).toBe(false);
  });

  it('keeps loaded items and flags a failed load-more', async () => {
    listArticles.mockResolvedValueOnce(page(9, 12)).mockResolvedValueOnce({ ok: false, error: 'network' });

    const { result } = renderHook(() => useArticleFeed({ section: 'eu' }));
    await waitFor(() => expect(result.current.state).toBe('ready'));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.loadMoreFailed).toBe(true));
    expect(result.current.articles).toHaveLength(9);
    expect(result.current.state).toBe('ready');
  });

  it('reports an error for the first page, and reload retries', async () => {
    listArticles.mockResolvedValueOnce({ ok: false, error: 'network' }).mockResolvedValueOnce(page(1, 1));

    const { result } = renderHook(() => useArticleFeed({ contributor: 'bart-ketling' }));
    await waitFor(() => expect(result.current).toMatchObject({ state: 'error', error: 'network' }));

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.hasMore).toBe(false);
  });

  it('starts over when the filters change', async () => {
    listArticles.mockResolvedValue(page(2, 2));
    const { result, rerender } = renderHook(({ format }) => useArticleFeed({ section: 'eu', format }), {
      initialProps: { format: undefined as 'notice' | undefined },
    });
    await waitFor(() => expect(result.current.state).toBe('ready'));

    rerender({ format: 'notice' });
    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(listArticles).toHaveBeenLastCalledWith({ section: 'eu', format: 'notice', limit: 9, offset: 0 });
  });

  it.each([
    ['coverage area', { coverage: 'sverige' }],
    ['topic', { topic: 'Energi' }],
    ['language', { language: 'en' }],
    ['search text', { q: 'elpriser' }],
  ] as [string, ArticleListFilters][])('starts over when the %s changes (FR3.3)', async (_name, filter) => {
    listArticles.mockResolvedValue(page(2, 2));
    const { result, rerender } = renderHook((filters: ArticleListFilters) => useArticleFeed(filters), {
      initialProps: { section: 'eu' } as ArticleListFilters,
    });
    await waitFor(() => expect(result.current.state).toBe('ready'));

    rerender({ section: 'eu', ...filter });
    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(listArticles).toHaveBeenLastCalledWith({ section: 'eu', ...filter, limit: 9, offset: 0 });
  });
});
