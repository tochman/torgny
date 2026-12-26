// React hooks over the article resource. These are the only data API that
// components and pages use (NFR6).
import { useCallback, useEffect, useState } from 'react';
import type {
  Article,
  ArticleError,
  ArticlePage,
  ArticleSummary,
  Contributor,
  FilterOptions,
  HomeSlots,
  Language,
  RelatedContent,
  Result,
  SavedArticle,
} from '../domain/article';
import { useLanguage } from '../i18n/language';
import { type SavedEntry, findSaved, slugsOf } from '../lib/readingList';
import {
  type ArticleListFilters,
  type PageScope,
  getArticleBySlug,
  getContributor,
  getFilterOptions,
  getHome,
  getRelated,
  getSavedArticles,
  listArticles,
  listContributors,
  searchContributors,
} from './articleResource';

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
        // Only the kind of request is logged: the key can hold a search text (NFR5).
        console.error(`[useResource] unexpected failure for ${key.split(':', 1)[0]}`, error);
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

// The hooks below ask in the language of the site, and again when the reader switches (US-0104 FR2.6).

export function useHome(): ResourceHook<HomeSlots> {
  const { language } = useLanguage();
  return useResource(() => getHome(language), `home:${language}`);
}

export function useContributor(slug: string): ResourceHook<Contributor> {
  const { language } = useLanguage();
  return useResource(() => getContributor(slug, language), `contributor:${language}:${slug}`);
}

export function useContributors(): ResourceHook<Contributor[]> {
  const { language } = useLanguage();
  return useResource(() => listContributors(language), `contributors:${language}`);
}

/** The contributors that match a search text, at most three (FR2.3). */
export function useContributorSearch(q: string): ResourceHook<Contributor[]> {
  const { language } = useLanguage();
  return useResource(() => searchContributors(q, language), `contributorSearch:${language}:${q}`);
}

/** Articles and contributors to go on to from an article (FR1). */
export function useRelated(slug: string): ResourceHook<RelatedContent> {
  const { language } = useLanguage();
  return useResource(() => getRelated(slug, language), `related:${language}:${slug}`);
}

interface SavedRequest {
  id: number;
  language: Language;
  slugs: string[];
  /** Those of `slugs` that have been in the list ever since: about these, no answer means not public. */
  covered: string[];
}

/**
 * The public ones among the saved articles (US-0106 FR2.2). They are fetched again when the language
 * changes, or when an entry comes that the last request did not ask about, for example from another tab.
 * Until then it is loading, so an entry never looks unavailable without an answer. Removing an entry
 * fetches nothing.
 */
export function useSavedArticles(entries: SavedEntry[]): ResourceHook<SavedArticle[]> {
  const { language } = useLanguage();
  const slugs = entries.flatMap(slugsOf);
  const [asked, setAsked] = useState<SavedRequest>({ id: 0, language, slugs, covered: slugs });
  const resource = useResource(
    () => getSavedArticles(asked.slugs, asked.language),
    `saved:${asked.id}`,
  );

  const answer = resource.state === 'ready' ? resource.data : [];
  const isAnswered = (entry: SavedEntry) =>
    findSaved(entry, answer) !== undefined ||
    slugsOf(entry).every((slug) => asked.covered.includes(slug));
  if (asked.language !== language || !entries.every(isAnswered)) {
    setAsked({ id: asked.id + 1, language, slugs, covered: slugs });
  } else if (!asked.covered.every((slug) => slugs.includes(slug))) {
    // Removed: if it is saved again, it has to be asked about again.
    setAsked({ ...asked, covered: asked.covered.filter((slug) => slugs.includes(slug)) });
  }
  return resource;
}

/** What the filters on a page can offer; depends on the page only, never on the chosen filters (FR3.4). */
export function useFilterOptions(page: PageScope): ResourceHook<FilterOptions> {
  return useResource(
    () => getFilterOptions(page),
    `filters:${page.section ?? ''}:${page.coverage ?? ''}`,
  );
}

export const PAGE_SIZE = 9;

export type FeedFilters = Omit<ArticleListFilters, 'limit' | 'offset'>;

export interface ArticleFeed {
  state: 'loading' | 'ready' | 'error';
  error?: ArticleError;
  articles: ArticleSummary[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreFailed: boolean;
  /** Fetches the next page and appends it (FR8.3). */
  loadMore: () => void;
  reload: () => void;
}

interface FeedData {
  key: string;
  state: 'loading' | 'ready' | 'error';
  error?: ArticleError;
  articles: ArticleSummary[];
  total: number;
  isLoadingMore: boolean;
  loadMoreFailed: boolean;
}

const initialFeed = (key: string): FeedData => ({
  key,
  state: 'loading',
  articles: [],
  total: 0,
  isLoadingMore: false,
  loadMoreFailed: false,
});

function settle(
  key: string,
  outcome: Result<ArticlePage, ArticleError>,
  update: (fn: (previous: FeedData) => FeedData) => void,
  append: boolean,
) {
  update((latest) => {
    // A first page replaces whatever was there; an appended page only extends its own list.
    if (append && latest.key !== key) return latest;
    const previous = latest.key === key ? latest : initialFeed(key);
    if (!outcome.ok) {
      return append
        ? { ...previous, isLoadingMore: false, loadMoreFailed: true }
        : { ...previous, state: 'error', error: outcome.error };
    }
    return {
      ...previous,
      state: 'ready',
      articles: append ? [...previous.articles, ...outcome.data.articles] : outcome.data.articles,
      total: outcome.data.total,
      isLoadingMore: false,
      loadMoreFailed: false,
    };
  });
}

/**
 * A paged list of published articles, 9 at a time, newest first, or best match first with
 * a search text (FR8.1–FR8.3, FR9.1). The key can hold that text, so it is never logged (NFR5).
 */
export function useArticleFeed(filters: FeedFilters, pageSize = PAGE_SIZE): ArticleFeed {
  const { q, section, coverage, format, topic, language, contributor } = filters;
  const { language: reader } = useLanguage();
  const key = JSON.stringify([q, section, coverage, format, topic, language, contributor, pageSize, reader]);
  const [data, setData] = useState<FeedData>(() => initialFeed(key));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listArticles({ ...filters, limit: pageSize, offset: 0 }, reader)
      .then((outcome) => {
        if (active) settle(key, outcome, setData, false);
      })
      .catch((error: unknown) => {
        console.error('[useArticleFeed] unexpected failure', error);
        if (active) settle(key, { ok: false, error: 'network' }, setData, false);
      });
    return () => {
      active = false;
    };
    // `filters` is a new object each render; `key` identifies it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const current = data.key === key ? data : initialFeed(key);

  const loadMore = useCallback(() => {
    if (current.isLoadingMore || current.state !== 'ready') return;
    setData({ ...current, isLoadingMore: true, loadMoreFailed: false });
    listArticles({ ...filters, limit: pageSize, offset: current.articles.length }, reader)
      .then((outcome) => settle(key, outcome, setData, true))
      .catch((error: unknown) => {
        console.error('[useArticleFeed] unexpected failure loading more', error);
        settle(key, { ok: false, error: 'network' }, setData, true);
      });
  }, [current, filters, key, pageSize, reader]);

  const reload = useCallback(() => {
    setData(initialFeed(key));
    setAttempt((n) => n + 1);
  }, [key]);

  return {
    state: current.state,
    ...(current.error ? { error: current.error } : {}),
    articles: current.articles,
    total: current.total,
    hasMore: current.state === 'ready' && current.articles.length < current.total,
    isLoadingMore: current.isLoadingMore,
    loadMoreFailed: current.loadMoreFailed,
    loadMore,
    reload,
  };
}
