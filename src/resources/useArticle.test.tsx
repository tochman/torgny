import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArticleListFilters } from './articleResource';
import { makeArticle, makeContributor, makeHomeSlots, makeSummary } from '../test/factories';

const getArticleBySlug = vi.fn();
const getHome = vi.fn();
const listArticles = vi.fn();
const getContributor = vi.fn();
const listContributors = vi.fn();

vi.mock('./articleResource', () => ({
  getArticleBySlug: (slug: string) => getArticleBySlug(slug),
  getHome: () => getHome(),
  listArticles: (filters: ArticleListFilters) => listArticles(filters),
  getContributor: (slug: string) => getContributor(slug),
  listContributors: () => listContributors(),
}));

const { useArticle, useArticleFeed, useContributor, useContributors, useHome } = await import('./useArticle');

beforeEach(() => {
  for (const mock of [getArticleBySlug, getHome, listArticles, getContributor, listContributors]) {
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
});
