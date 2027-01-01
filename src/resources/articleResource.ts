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
  type SavedArticle,
  type Section,
  err,
  ok,
  toArticle,
  toArticlePage,
  toContributor,
  toFilterOptions,
  toHomeSlots,
  toRelatedContent,
  toSavedArticles,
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

/**
 * The language that the reader has the site in. Two versions of an article are shown as one, in this
 * language; it filters nothing away (US-0104 FR2.1). Never log it (US-0104 NFR1).
 */
interface ReaderScope {
  reader_language?: Language;
}

type InvokeBody =
  | { action: 'get'; slug: string }
  | ({ action: 'list' } & ArticleListFilters & ReaderScope)
  | ({ action: 'filters' } & PageScope)
  | ({ action: 'home' } & ReaderScope)
  | ({ action: 'contributor'; slug: string } & ReaderScope)
  | ({ action: 'search_contributors'; q: string } & ReaderScope)
  | ({ action: 'related'; slug: string } & ReaderScope)
  | ({ action: 'saved'; slugs: string[] } & ReaderScope);

/** Reads the HTTP status from a supabase-js FunctionsHttpError (error.context is the Response). */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const context = (error as { context?: unknown }).context;
  if (typeof context !== 'object' || context === null) return undefined;
  const status = (context as { status?: unknown }).status;
  return typeof status === 'number' ? status : undefined;
}

declare global {
  /** The page's first request, sent by index.html before this code had been fetched. */
  var torgnyEarly: { body: string; response: Promise<Response | null> } | undefined;
}

/** An early answer older than this is not used: the content can have changed. */
const EARLY_ANSWER_MS = 30_000;

/** The answer to index.html's request, once, if it asked for the same. Otherwise undefined. */
async function earlyAnswer(body: InvokeBody): Promise<unknown> {
  // Also runs without a window: in the tests against a real Supabase.
  const early = globalThis.torgnyEarly;
  if (!early || early.body !== JSON.stringify(body)) return undefined;
  globalThis.torgnyEarly = undefined;
  if (performance.now() > EARLY_ANSWER_MS) return undefined;
  try {
    const response = await early.response;
    return response?.ok ? ((await response.json()) as unknown) : undefined;
  } catch (error) {
    console.warn(`[articleResource] the early "${body.action}" answer could not be read`, error);
    return undefined;
  }
}

type InvokeOutcome = { ok: true; data: unknown } | { ok: false; error: ArticleError };

async function invoke(body: InvokeBody): Promise<InvokeOutcome> {
  const early = await earlyAnswer(body);
  if (early !== undefined) return { ok: true, data: early };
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

export function getHome(reader?: Language): Promise<Result<HomeSlots, ArticleError>> {
  return request({ action: 'home', reader_language: reader }, 'home', toHomeSlots);
}

export function listArticles(
  filters: ArticleListFilters = {},
  reader?: Language,
): Promise<Result<ArticlePage, ArticleError>> {
  return request({ action: 'list', ...filters, reader_language: reader }, null, toArticlePage);
}

export function getFilterOptions(page: PageScope): Promise<Result<FilterOptions, ArticleError>> {
  return request({ action: 'filters', ...page }, 'filters', toFilterOptions);
}

export function getContributor(
  slug: string,
  reader?: Language,
): Promise<Result<Contributor, ArticleError>> {
  return request(
    { action: 'contributor', slug, reader_language: reader },
    'contributor',
    toContributor,
  );
}

/** The contributors that match a search text, at most three (FR2.3). */
export function searchContributors(
  q: string,
  reader?: Language,
): Promise<Result<Contributor[], ArticleError>> {
  return request(
    { action: 'search_contributors', q, reader_language: reader },
    'contributors',
    toContributorList,
  );
}

/** Articles and contributors to go on to from an article (FR1). */
export function getRelated(
  slug: string,
  reader?: Language,
): Promise<Result<RelatedContent, ArticleError>> {
  return request({ action: 'related', slug, reader_language: reader }, 'related', toRelatedContent);
}

/** Addresses in one request, as many as the function takes (MAX_SAVED in articleHandler.ts). */
const SAVED_PER_REQUEST = 50;

/**
 * Those of the saved articles that are public (US-0106 FR2.2). If one request fails, the answer is an
 * error, so that no article looks unavailable because of it (US-0106 FR2.6). Never log the addresses.
 */
export async function getSavedArticles(
  slugs: string[],
  reader?: Language,
): Promise<Result<SavedArticle[], ArticleError>> {
  const requests: Promise<Result<SavedArticle[], ArticleError>>[] = [];
  for (let start = 0; start < slugs.length; start += SAVED_PER_REQUEST) {
    const some = slugs.slice(start, start + SAVED_PER_REQUEST);
    requests.push(
      request({ action: 'saved', slugs: some, reader_language: reader }, 'saved', toSavedArticles),
    );
  }
  const saved: SavedArticle[] = [];
  for (const result of await Promise.all(requests)) {
    if (!result.ok) return result;
    saved.push(...result.data);
  }
  return ok(saved);
}
