// Domain types for articles (US-0101). No framework or Supabase imports here.

export const LANGUAGES = ['sv', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const CONTENT_ORIGINS = ['editorial', 'contributor', 'external_analysis', 'sponsored'] as const;
export type ContentOrigin = (typeof CONTENT_ORIGINS)[number];

export interface Article {
  id: string;
  slug: string;
  language: Language;
  origin: ContentOrigin;
  headline: string;
  standfirst?: string;
  body: string;
  authorName: string;
  topic?: string;
  leadImageUrl?: string;
  publishedAt: string;
  updatedAt: string;
}

export interface ArticleSummary {
  slug: string;
  language: Language;
  headline: string;
  standfirst?: string;
  publishedAt: string;
}

export type ArticleError = 'not_found' | 'invalid_data' | 'network';

export type Result<T, E> = { ok: true; data: T } | { ok: false; error: E };

export const ok = <T>(data: T): { ok: true; data: T } => ({ ok: true, data });
export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

/** Thrown by the mappers when a row does not match the domain contract. */
export class InvalidArticleDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidArticleDataError';
  }
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

export function isContentOrigin(value: unknown): value is ContentOrigin {
  return typeof value === 'string' && (CONTENT_ORIGINS as readonly string[]).includes(value);
}

type Row = Record<string, unknown>;

function asRow(value: unknown): Row {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InvalidArticleDataError('Article row must be an object.');
  }
  return value as Row;
}

function requiredString(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InvalidArticleDataError(`Article field "${key}" must be a non-empty string.`);
  }
  return value;
}

/** Null, undefined and blank strings become undefined so the UI can omit them (FR1.5). */
function optionalString(row: Row, key: string): string | undefined {
  const value = row[key];
  if (value === null || value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new InvalidArticleDataError(`Article field "${key}" must be a string or null.`);
  }
  return value.trim() === '' ? undefined : value;
}

function language(row: Row): Language {
  const value = row.language;
  if (!isLanguage(value)) {
    throw new InvalidArticleDataError(`Unsupported article language: ${String(value)}`);
  }
  return value;
}

function withOptional<T extends object>(base: T, optional: Record<string, string | undefined>): T {
  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(optional)) {
    if (value !== undefined) result[key] = value;
  }
  return result as T;
}

/** Maps a snake_case database row to an Article (FR1.4, FR1.5, FR2.1). */
export function toArticle(input: unknown): Article {
  const row = asRow(input);
  const origin = row.origin;
  if (!isContentOrigin(origin)) {
    throw new InvalidArticleDataError(`Unsupported content origin: ${String(origin)}`);
  }
  const base: Article = {
    id: requiredString(row, 'id'),
    slug: requiredString(row, 'slug'),
    language: language(row),
    origin,
    headline: requiredString(row, 'headline'),
    body: requiredString(row, 'body'),
    authorName: requiredString(row, 'author_name'),
    publishedAt: requiredString(row, 'published_at'),
    updatedAt: requiredString(row, 'updated_at'),
  };
  return withOptional(base, {
    standfirst: optionalString(row, 'standfirst'),
    topic: optionalString(row, 'topic'),
    leadImageUrl: optionalString(row, 'lead_image_url'),
  });
}

/** Maps a summary row returned by the `list` action. */
export function toArticleSummary(input: unknown): ArticleSummary {
  const row = asRow(input);
  const base: ArticleSummary = {
    slug: requiredString(row, 'slug'),
    language: language(row),
    headline: requiredString(row, 'headline'),
    publishedAt: requiredString(row, 'published_at'),
  };
  return withOptional(base, { standfirst: optionalString(row, 'standfirst') });
}
