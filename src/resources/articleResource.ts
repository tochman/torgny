// Article resource (FR3.3): the only module that calls Supabase for articles.
// Every outcome is returned as a typed Result; errors are logged, never swallowed (NFR7).
import {
  type Article,
  type ArticleError,
  type ArticleSummary,
  type Result,
  err,
  ok,
  toArticle,
  toArticleSummary,
} from '../domain/article';
import { getSupabaseClient } from './supabaseClient';

const FUNCTION_NAME = 'articles';

type InvokeBody = { action: 'get'; slug: string } | { action: 'list' };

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

export async function getArticleBySlug(slug: string): Promise<Result<Article, ArticleError>> {
  const response = await invoke({ action: 'get', slug });
  if (!response.ok) return err(response.error);

  try {
    const payload = response.data as { article?: unknown } | null;
    return ok(toArticle(payload?.article));
  } catch (error) {
    console.error('[articleResource] invalid article payload', error);
    return err('invalid_data');
  }
}

export async function listArticles(): Promise<Result<ArticleSummary[], ArticleError>> {
  const response = await invoke({ action: 'list' });
  if (!response.ok) return err(response.error);

  try {
    const payload = response.data as { articles?: unknown } | null;
    if (!Array.isArray(payload?.articles)) {
      throw new Error('Article list payload must contain an "articles" array.');
    }
    return ok(payload.articles.map(toArticleSummary));
  } catch (error) {
    console.error('[articleResource] invalid article list payload', error);
    return err('invalid_data');
  }
}
