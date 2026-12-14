// Pure, framework-free request handler for the `articles` edge function.
// It has no Deno or Supabase imports so it can be unit tested with Vitest
// and reused by the Deno entry point in ../articles/index.ts.

/** A row of public.articles as returned by the database. */
export interface ArticleRow {
  id: string;
  slug: string;
  language: string;
  origin: string;
  status: string;
  headline: string;
  standfirst: string | null;
  body: string;
  author_name: string;
  topic: string | null;
  lead_image_url: string | null;
  published_at: string | null;
  updated_at: string;
}

/** The subset of columns returned by the `list` action. */
export interface ArticleSummaryRow {
  slug: string;
  language: string;
  headline: string;
  standfirst: string | null;
  published_at: string | null;
}

/** Data access used by the handler. Implementations must only return published rows. */
export interface ArticleRepository {
  findPublishedBySlug(slug: string): Promise<ArticleRow | null>;
  listPublished(): Promise<ArticleSummaryRow[]>;
}

export type ArticlesRequest = { action: 'get'; slug: string } | { action: 'list' };

export interface HandlerResponse {
  status: number;
  body: unknown;
}

export interface Logger {
  error(...args: unknown[]): void;
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 200;

type ParseResult = { ok: true; request: ArticlesRequest } | { ok: false; message: string };

/** Validates an untrusted request body. */
export function parseArticlesRequest(input: unknown): ParseResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, message: 'Request body must be a JSON object.' };
  }
  const { action, slug } = input as { action?: unknown; slug?: unknown };
  if (action === 'list') {
    return { ok: true, request: { action: 'list' } };
  }
  if (action === 'get') {
    if (typeof slug !== 'string' || slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(slug)) {
      return { ok: false, message: 'Invalid slug.' };
    }
    return { ok: true, request: { action: 'get', slug } };
  }
  return { ok: false, message: 'Unknown action.' };
}

export async function handleArticlesRequest(
  input: unknown,
  repo: ArticleRepository,
  logger: Logger = console,
): Promise<HandlerResponse> {
  const parsed = parseArticlesRequest(input);
  if (!parsed.ok) {
    return { status: 400, body: { error: parsed.message } };
  }

  try {
    if (parsed.request.action === 'list') {
      const rows = await repo.listPublished();
      return { status: 200, body: { articles: rows } };
    }

    const row = await repo.findPublishedBySlug(parsed.request.slug);
    // Unknown and unpublished slugs are indistinguishable to the caller (FR1.6).
    if (row === null || row.status !== 'published') {
      return { status: 404, body: { error: 'Article not found.' } };
    }
    return { status: 200, body: { article: row } };
  } catch (error) {
    // Log the details server-side, never leak them to the client.
    logger.error('articles handler: repository error', error);
    return { status: 500, body: { error: 'Internal error.' } };
  }
}
