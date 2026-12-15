// Article resource: the only module that calls Supabase for content (NFR6).
// Every outcome is returned as a typed Result; errors are logged, never swallowed.
import {
  type Article,
  type ArticleError,
  type ArticlePage,
  type Contributor,
  type CoverageArea,
  type FilterOptions,
  type Format,
  type HomeSlots,
  type Language,
  type RelatedContent,
  type Result,
  type Section,
  err,
  ok,
  toArticle,
  toArticlePage,
  toContributor,
  toFilterOptions,
  toHomeSlots,
  toRelatedContent,
} from '../domain/article';
import { getSupabaseClient } from './supabaseClient';

const FUNCTION_NAME = 'articles';

/** The page a list or its filter options belong to: a section or a coverage area. */
export interface PageScope {
  section?: Section;
  coverage?: CoverageArea;
}

/** Filters for `listArticles`; an article must match all of them (FR3.3, FR8.1–FR8.3, FR9.1). */
export interface ArticleListFilters extends PageScope {
  /** A search text: only articles that match it, best match first (FR2.2). Never log it (NFR5). */
  q?: string;
  format?: Format;
  topic?: string;
  language?: Language;
  contributor?: string;
  limit?: number;
  offset?: number;
}

type InvokeBody =
  | { action: 'get'; slug: string }
  | ({ action: 'list' } & ArticleListFilters)
  | ({ action: 'filters' } & PageScope)
  | { action: 'home' }
  | { action: 'contributor'; slug: string }
  | { action: 'contributors' }
  | { action: 'search_contributors'; q: string }
  | { action: 'related'; slug: string };

/** Reads the HTTP status from a supabase-js FunctionsHttpError (error.context is the Response). */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const context = (error as { context?: unknown }).context;
  if (typeof context !== 'object' || context === null) return undefined;
  const status = (context as { status?: unknown }).status;
  return typeof status === 'number' ? status : undefined;
}

type InvokeOutcome = { ok: true; data: unknown } | { ok: false; error: ArticleError };

async function invoke(body: InvokeBody): Promise<InvokeOutcome> {
  try {
    const { data, error } = await getSupabaseClient().functions.invoke<unknown>(FUNCTION_NAME, {
      body,
    });
    if (error) {
      if (httpStatusOf(error) === 404) {
        return { ok: false, error: 'not_found' };
      }
      console.error(`[articleResource] "${body.action}" request failed`, error);
      return { ok: false, error: 'network' };
    }
    return { ok: true, data };
  } catch (error) {
    console.error(`[articleResource] "${body.action}" request threw`, error);
    return { ok: false, error: 'network' };
  }
}

/** Calls the function and maps one key of its payload; mapping failures become invalid_data. */
async function request<T>(
  body: InvokeBody,
  key: string | null,
  map: (value: unknown) => T,
): Promise<Result<T, ArticleError>> {
  const response = await invoke(body);
  if (!response.ok) return err(response.error);
  try {
    const payload = response.data as Record<string, unknown> | null;
    return ok(map(key === null ? payload : payload?.[key]));
  } catch (error) {
    console.error(`[articleResource] invalid "${body.action}" payload`, error);
    return err('invalid_data');
  }
}

function toContributorList(value: unknown): Contributor[] {
  if (!Array.isArray(value)) throw new Error('Contributors payload must be an array.');
  return value.map(toContributor);
}

export function getArticleBySlug(slug: string): Promise<Result<Article, ArticleError>> {
  return request({ action: 'get', slug }, 'article', toArticle);
}

export function getHome(): Promise<Result<HomeSlots, ArticleError>> {
  return request({ action: 'home' }, 'home', toHomeSlots);
}

export function listArticles(filters: ArticleListFilters = {}): Promise<Result<ArticlePage, ArticleError>> {
  return request({ action: 'list', ...filters }, null, toArticlePage);
}

export function getFilterOptions(page: PageScope): Promise<Result<FilterOptions, ArticleError>> {
  return request({ action: 'filters', ...page }, 'filters', toFilterOptions);
}

export function getContributor(slug: string): Promise<Result<Contributor, ArticleError>> {
  return request({ action: 'contributor', slug }, 'contributor', toContributor);
}

export function listContributors(): Promise<Result<Contributor[], ArticleError>> {
  return request({ action: 'contributors' }, 'contributors', toContributorList);
}

/** The contributors that match a search text, at most three (FR2.3). */
export function searchContributors(q: string): Promise<Result<Contributor[], ArticleError>> {
  return request({ action: 'search_contributors', q }, 'contributors', toContributorList);
}

/** Articles and contributors to go on to from an article (FR1). */
export function getRelated(slug: string): Promise<Result<RelatedContent, ArticleError>> {
  return request({ action: 'related', slug }, 'related', toRelatedContent);
}
