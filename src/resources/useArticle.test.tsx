import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeArticle } from '../test/factories';

const getArticleBySlug = vi.fn();
const listArticles = vi.fn();

vi.mock('./articleResource', () => ({
  getArticleBySlug: (slug: string) => getArticleBySlug(slug),
  listArticles: () => listArticles(),
}));

const { useArticle, useArticleList } = await import('./useArticle');

describe('useArticle', () => {
  beforeEach(() => {
    getArticleBySlug.mockReset();
    listArticles.mockReset();
  });

  it('starts loading, then becomes ready with the article', async () => {
    const article = makeArticle();
    getArticleBySlug.mockResolvedValue({ ok: true, data: article });

    const { result } = renderHook(() => useArticle(article.slug));

    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current).toMatchObject({ state: 'ready', data: article });
    expect(getArticleBySlug).toHaveBeenCalledWith(article.slug);
  });

  it('starts loading, then becomes error, and reload retries', async () => {
    getArticleBySlug.mockResolvedValueOnce({ ok: false, error: 'network' });

    const { result } = renderHook(() => useArticle('x'));

    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current).toMatchObject({ state: 'error', error: 'network' }));

    getArticleBySlug.mockResolvedValueOnce({ ok: true, data: makeArticle() });
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(getArticleBySlug).toHaveBeenCalledTimes(2);
  });

  it('turns an unexpected rejection into a logged network error', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    listArticles.mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useArticleList());

    await waitFor(() => expect(result.current).toMatchObject({ state: 'error', error: 'network' }));
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
