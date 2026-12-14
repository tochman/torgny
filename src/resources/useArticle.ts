// React hooks over the article resource. These are the only data API that
// components and pages use (FR3.3).
import { useCallback, useEffect, useState } from 'react';
import type { Article, ArticleError, ArticleSummary, Result } from '../domain/article';
import { getArticleBySlug, listArticles } from './articleResource';

export type ResourceState<T> =
  | { state: 'loading' }
  | { state: 'ready'; data: T }
  | { state: 'error'; error: ArticleError };

export type ResourceHook<T> = ResourceState<T> & { reload: () => void };

function useResource<T>(load: () => Promise<Result<T, ArticleError>>, key: string): ResourceHook<T> {
  const [result, setResult] = useState<{ key: string; value: ResourceState<T> }>({
    key,
    value: { state: 'loading' },
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load()
      .then((outcome) => {
        if (!active) return;
        setResult({
          key,
          value: outcome.ok
            ? { state: 'ready', data: outcome.data }
            : { state: 'error', error: outcome.error },
        });
      })
      .catch((error: unknown) => {
        // The resource never rejects by contract; guard anyway so nothing is swallowed.
        console.error(`[useResource] unexpected failure for ${key}`, error);
        if (active) setResult({ key, value: { state: 'error', error: 'network' } });
      });
    return () => {
      active = false;
    };
    // `load` is recreated each render; `key` and `attempt` identify the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const reload = useCallback(() => {
    setResult({ key, value: { state: 'loading' } });
    setAttempt((n) => n + 1);
  }, [key]);

  // A changed key (e.g. a new slug) is loading until its own result arrives.
  const value: ResourceState<T> = result.key === key ? result.value : { state: 'loading' };
  return { ...value, reload };
}

export function useArticle(slug: string): ResourceHook<Article> {
  return useResource(() => getArticleBySlug(slug), `article:${slug}`);
}

export function useArticleList(): ResourceHook<ArticleSummary[]> {
  return useResource(listArticles, 'article-list');
}
