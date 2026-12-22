// Pure, framework-free request handler for the `articles` edge function.
// It has no Deno or Supabase imports so it can be unit tested with Vitest
// and reused by the Deno entry point in ../articles/index.ts.
//
// Actions (Implement the Torgny design, FR2, FR6–FR9):
//   get          one published article with its contributor, opposing-view pair and its other
//                language version: the same external analysis, or the translation or original
//   list         published summaries filtered by section, coverage area, format, topic,
//                language and contributor (all combined), paged; with a search text, only
//                the articles that match it, best match first, each with its other language
//   filters      the filter values that published articles in a section or coverage area have
//   home         the homepage slots: newest published item of each format, ad, contributor
//   contributor  one contributor profile with its published article count
//   contributors every contributor with article counts
//   search_contributors  the contributors that match a search text, with article counts
//   related      articles and contributors to go on to from one article

export const FORMATS = [
  'analysis',
  'notice',
  'eu_monitor',
  'big_question',
  'opposing_view',
  'editorial',
  'daily_briefing',
  'explainer',
  'interview',
  'column',
  'series',
] as const;
export type Format = (typeof FORMATS)[number];

export const SECTIONS = ['politik', 'eu', 'analys', 'debatt', 'ideer'] as const;
export type Section = (typeof SECTIONS)[number];

export const COVERAGE_AREAS = ['europa', 'sverige', 'varlden'] as const;
export type CoverageArea = (typeof COVERAGE_AREAS)[number];

export const LANGUAGES = ['sv', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const AD_PLACEMENTS = ['homepage'] as const;
export type AdPlacement = (typeof AD_PLACEMENTS)[number];

/** The editorial desk; editorial pieces link to it (FR2.4). */
export const EDITORIAL_CONTRIBUTOR_SLUG = 'torgnys-redaktion';

/** Contributor fields embedded in article rows. */
export interface ContributorRefRow {
  slug: string;
  name: string;
  role: string;
  portrait_url: string | null;
  portrait_alt: string | null;
}

/** A row of public.contributors. */
export interface ContributorRow extends ContributorRefRow {
  id: string;
  /** Language of role, bio and topics (FR4.1). */
  language: string;
  bio: string;
  topics: string[];
}

/** A contributor as returned to the client, with its published article count. */
export interface ContributorWithCount extends Omit<ContributorRow, 'id'> {
  article_count: number;
}

/**
 * The sources that readers see, as the database copied them at publication (review FR5.4). Passed on
 * as it is: the site checks it. Its form is in editorial.provenance.
 */
export type ProvenanceRow = Record<string, unknown>;

/** A full row of public.articles as returned by the database. */
export interface ArticleRow {
  id: string;
  slug: string;
  language: string;
  origin: string;
  status: string;
  format: string;
  sections: string[];
  coverage_area: string | null;
  topic: string | null;
  /** Null only for an external analysis, whose author is its source (review FR4.5). */
  contributor_id: string | null;
  paired_article_id: string | null;
  headline: string;
  standfirst: string | null;
  body: string;
  lead_image_url: string | null;
  lead_image_alt: string | null;
  lead_image_credit: string | null;
  /** The lead image's page on Wikimedia Commons (US-0614 FR3.3). Missing in rows made before it. */
  lead_image_source_url?: string | null;
  provenance: ProvenanceRow | null;
  published_at: string | null;
  updated_at: string;
}

/** The columns used by cards and lists. */
export interface ArticleSummaryRow {
  id: string;
  slug: string;
  language: string;
  origin: string;
  format: string;
  sections: string[];
  coverage_area: string | null;
  topic: string | null;
  paired_article_id: string | null;
  headline: string;
  standfirst: string | null;
  body_word_count: number;
  lead_image_url: string | null;
  lead_image_alt: string | null;
  published_at: string | null;
  contributor: ContributorRefRow | null;
  /** The source of an external analysis, which is its author (review FR4.5). */
  source_name: string | null;
}

/** The same analysis in the other language: all that readers get of the other article (languages NFR1). */
export type LanguageVersionRow = Pick<ArticleRow, 'slug' | 'headline' | 'language'>;

/**
 * A row of the database function article_translations: a published article that is linked to its other
 * language version (translations FR3). `mark` says how a translation was made, and is null for the
 * original. The other article is null when it is not public.
 */
export interface TranslationRow {
  article_id: string;
  mark: string | null;
  other_id: string | null;
  other_slug: string | null;
  other_headline: string | null;
  other_language: string | null;
}

/** A row of public.ads. */
export interface AdRow {
  id: string;
  sponsor_name: string;
  headline: string;
  body: string | null;
  image_url: string | null;
  image_alt: string | null;
  link_url: string;
  published_at: string | null;
}

/** The page whose articles are asked for; neither value means every article. */
export interface PageScope {
  section?: Section;
  coverage?: CoverageArea;
}

/** The distinct values that the published articles on one page have (FR3.4). */
export interface FilterOptionsRow {
  formats: string[];
  coverage_areas: string[];
  topics: string[];
  languages: string[];
}

export interface ListFilter extends PageScope {
  format?: Format;
  /** Matched exactly as entered. */
  topic?: string;
  language?: Language;
  contributorId?: string;
  origin?: string;
  excludeOrigin?: string;
  limit: number;
  offset: number;
}

/** The filters that combine with a search text (FR2.6). */
export type SearchFilter = Omit<ListFilter, 'contributorId' | 'origin' | 'excludeOrigin'>;

/**
 * Data access used by the handler. Implementations must only return published
 * articles and ads (RLS already enforces this; the queries filter again).
 */
export interface ArticleRepository {
  findPublishedBySlug(slug: string): Promise<ArticleRow | null>;
  findPublishedSummaryById(id: string): Promise<ArticleSummaryRow | null>;
  /** The published opposing view whose paired_article_id points at `id`. */
  findPublishedPairingTo(id: string): Promise<ArticleSummaryRow | null>;
  /** The published article with the same external analysis in another language than `language`. */
  findPublishedLanguageVersion(
    analysisId: string,
    language: string,
  ): Promise<LanguageVersionRow | null>;
  /** The links between these articles and their translations or originals (translations FR3.1). */
  findTranslations(ids: string[]): Promise<TranslationRow[]>;
  listPublished(filter: ListFilter): Promise<{ rows: ArticleSummaryRow[]; total: number }>;
  /** Published articles that match every word of `query`, best match first (FR2.2, FR2.4). */
  searchPublished(
    query: string,
    filter: SearchFilter,
  ): Promise<{ rows: ArticleSummaryRow[]; total: number }>;
  filterOptions(scope: PageScope): Promise<FilterOptionsRow>;
  /** The newest published ad in `placement` whose period includes `now` (FR5.4). */
  newestActiveAd(placement: AdPlacement, now: Date): Promise<AdRow | null>;
  findContributorById(id: string): Promise<ContributorRow | null>;
  findContributorBySlug(slug: string): Promise<ContributorRow | null>;
  listContributors(): Promise<ContributorRow[]>;
  /** Contributors whose name, role or topics match every word, name matches first (FR2.3). */
  searchContributors(query: string, limit: number): Promise<ContributorRow[]>;
  /** Published article counts keyed by contributor id. */
  countPublishedByContributor(contributorIds: string[]): Promise<Record<string, number>>;
}

export type ArticlesRequest =
  | { action: 'get'; slug: string }
  | (PageScope & {
      action: 'list';
      q?: string;
      format?: Format;
      topic?: string;
      language?: Language;
      contributor?: string;
      limit: number;
      offset: number;
    })
  | (PageScope & { action: 'filters' })
  | { action: 'home' }
  | { action: 'contributor'; slug: string }
  | { action: 'contributors' }
  | { action: 'search_contributors'; q: string }
  | { action: 'related'; slug: string };

export interface HandlerResponse {
  status: number;
  body: unknown;
}

export interface Logger {
  error(...args: unknown[]): void;
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 200;
export const DEFAULT_LIMIT = 9;
export const MAX_LIMIT = 24;
const MAX_OFFSET = 10_000;
const MAX_TOPIC_LENGTH = 200;
/** Length of a search text in characters (FR2.10). Keep in step with src/domain/article.ts. */
export const MIN_SEARCH_LENGTH = 2;
export const MAX_SEARCH_LENGTH = 100;
/** Contributors shown above the article hits (FR2.3). */
const CONTRIBUTOR_HITS = 3;
/** Related articles, and related contributors (FR1.1, FR1.4). */
const RELATED_LIMIT = 3;

type ParseResult = { ok: true; request: ArticlesRequest } | { ok: false; message: string };
type Body = Record<string, unknown>;

function isSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(value);
}

function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value);
}

function intInRange(value: unknown, fallback: number, min: number, max: number): number | null {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    return null;
  return value;
}

/** A topic that no article can have never reaches the database, which rejects some of them (FR3.7). */
function isUsableTopic(topic: string): boolean {
  return topic.length <= MAX_TOPIC_LENGTH && !/\p{Cc}/u.test(topic);
}

function parseScope(body: Body): { ok: true; scope: PageScope } | { ok: false; message: string } {
  const { section, coverage } = body;
  if (section !== undefined && !isOneOf(SECTIONS, section)) {
    return { ok: false, message: 'Unknown section.' };
  }
  if (coverage !== undefined && !isOneOf(COVERAGE_AREAS, coverage)) {
    return { ok: false, message: 'Unknown coverage area.' };
  }
  const scope: PageScope = {};
  if (section !== undefined) scope.section = section;
  if (coverage !== undefined) scope.coverage = coverage;
  return { ok: true, scope };
}

/**
 * A search text ready for the database, or null when it is not one (FR2.10). Control
 * characters and broken Unicode, which the database rejects, become spaces.
 */
function parseSearchText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value
    .replace(/[\p{Cc}\p{Cs}]/gu, ' ')
    .normalize('NFC')
    .trim();
  const { length } = [...text];
  return length >= MIN_SEARCH_LENGTH && length <= MAX_SEARCH_LENGTH ? text : null;
}

const INVALID_SEARCH = {
  ok: false,
  message: `q must be a string of ${MIN_SEARCH_LENGTH} to ${MAX_SEARCH_LENGTH} characters.`,
} as const;

function parseList(body: Body): ParseResult {
  const parsed = parseScope(body);
  if (!parsed.ok) return parsed;
  const { format, topic, language, contributor } = body;
  const q = body.q === undefined ? undefined : parseSearchText(body.q);
  if (q === null) return INVALID_SEARCH;
  if (q !== undefined && contributor !== undefined) {
    return { ok: false, message: 'q and contributor cannot be combined.' };
  }
  if (format !== undefined && !isOneOf(FORMATS, format)) {
    return { ok: false, message: 'Unknown format.' };
  }
  if (topic !== undefined && typeof topic !== 'string') {
    return { ok: false, message: 'Invalid topic.' };
  }
  if (language !== undefined && !isOneOf(LANGUAGES, language)) {
    return { ok: false, message: 'Unknown language.' };
  }
  if (contributor !== undefined && !isSlug(contributor)) {
    return { ok: false, message: 'Invalid contributor.' };
  }
  const limit = intInRange(body.limit, DEFAULT_LIMIT, 1, MAX_LIMIT);
  if (limit === null)
    return { ok: false, message: `limit must be an integer from 1 to ${MAX_LIMIT}.` };
  const offset = intInRange(body.offset, 0, 0, MAX_OFFSET);
  if (offset === null) return { ok: false, message: 'offset must be a non-negative integer.' };

  const request: ArticlesRequest = { action: 'list', ...parsed.scope, limit, offset };
  if (q !== undefined) request.q = q;
  if (format !== undefined) request.format = format;
  if (topic !== undefined) request.topic = topic;
  if (language !== undefined) request.language = language;
  if (contributor !== undefined) request.contributor = contributor;
  return { ok: true, request };
}

/** Validates an untrusted request body. */
export function parseArticlesRequest(input: unknown): ParseResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, message: 'Request body must be a JSON object.' };
  }
  const body = input as Body;
  switch (body.action) {
    case 'list':
      return parseList(body);
    case 'filters': {
      const parsed = parseScope(body);
      return parsed.ok ? { ok: true, request: { action: 'filters', ...parsed.scope } } : parsed;
    }
    case 'home':
      return { ok: true, request: { action: 'home' } };
    case 'contributors':
      return { ok: true, request: { action: 'contributors' } };
    case 'search_contributors': {
      const q = parseSearchText(body.q);
      return q === null
        ? INVALID_SEARCH
        : { ok: true, request: { action: 'search_contributors', q } };
    }
    case 'get':
    case 'contributor':
    case 'related':
      return isSlug(body.slug)
        ? { ok: true, request: { action: body.action, slug: body.slug } }
        : { ok: false, message: 'Invalid slug.' };
    default:
      return { ok: false, message: 'Unknown action.' };
  }
}

const NOT_FOUND = (what: string): HandlerResponse => ({
  status: 404,
  body: { error: `${what} not found.` },
});

function withCount(row: ContributorRow, counts: Record<string, number>): ContributorWithCount {
  const { id, ...rest } = row;
  return { ...rest, article_count: counts[id] ?? 0 };
}

async function contributorWithCount(
  repo: ArticleRepository,
  row: ContributorRow | null,
): Promise<ContributorWithCount | null> {
  if (row === null) return null;
  const counts = await repo.countPublishedByContributor([row.id]);
  return withCount(row, counts);
}

/** The other side of an opposing-view pair, whichever direction it was linked in (FR2.5). */
async function findPair(
  repo: ArticleRepository,
  article: { id: string; format: string; paired_article_id: string | null },
): Promise<ArticleSummaryRow | null> {
  if (article.format !== 'opposing_view') return null;
  if (article.paired_article_id) return repo.findPublishedSummaryById(article.paired_article_id);
  return repo.findPublishedPairingTo(article.id);
}

/**
 * The same external analysis in the other language, whichever version of it each article publishes
 * (languages FR1.1, FR1.4). Looked up at each request, so that it is gone once it is unpublished
 * (languages FR1.3). Articles that only build on an analysis have no `analysis`, and so no other version.
 */
async function findLanguageVersion(
  repo: ArticleRepository,
  article: ArticleRow,
): Promise<LanguageVersionRow | null> {
  const id = (article.provenance as { analysis?: { id?: string } } | null)?.analysis?.id;
  return id ? repo.findPublishedLanguageVersion(id, article.language) : null;
}

async function handleGet(repo: ArticleRepository, slug: string): Promise<HandlerResponse> {
  const row = await repo.findPublishedBySlug(slug);
  // Unknown and unpublished slugs are indistinguishable to the caller (FR7.6).
  if (row === null || row.status !== 'published') return NOT_FOUND('Article');

  const [contributorRow, pair, languageVersion, [translation]] = await Promise.all([
    row.contributor_id === null ? null : repo.findContributorById(row.contributor_id),
    findPair(repo, row),
    findLanguageVersion(repo, row),
    repo.findTranslations([row.id]),
  ]);
  const contributor = await contributorWithCount(repo, contributorRow);
  return {
    status: 200,
    body: {
      article: {
        ...row,
        contributor,
        // Kept for the previous frontend during a deploy (expand, then contract):
        // it reads author_name. Remove together with the author_name column.
        author_name: contributor?.name ?? null,
        pair: pair
          ? {
              slug: pair.slug,
              headline: pair.headline,
              contributor_name: pair.contributor?.name ?? null,
            }
          : null,
        language_version: languageVersion,
        // A field of its own: the previous site calls a language_version "the same analysis"
        // (translations NFR4).
        translation: translation
          ? {
              mark: translation.mark,
              other: translation.other_id && {
                slug: translation.other_slug,
                headline: translation.other_headline,
                language: translation.other_language,
              },
            }
          : null,
      },
    },
  };
}

async function handleList(
  repo: ArticleRepository,
  request: Extract<ArticlesRequest, { action: 'list' }>,
): Promise<HandlerResponse> {
  const { section, coverage, format, topic, language, limit, offset } = request;
  const filter: ListFilter = { section, coverage, format, topic, language, limit, offset };
  const emptyPage: HandlerResponse = { status: 200, body: { articles: [], total: 0 } };
  if (topic !== undefined && !isUsableTopic(topic)) return emptyPage;
  if (request.contributor) {
    const contributor = await repo.findContributorBySlug(request.contributor);
    if (contributor === null) return emptyPage;
    filter.contributorId = contributor.id;
  }
  if (request.q === undefined) {
    const { rows, total } = await repo.listPublished(filter);
    return { status: 200, body: { articles: rows, total } };
  }
  const { rows, total } = await repo.searchPublished(request.q, filter);
  if (rows.length === 0) return { status: 200, body: { articles: rows, total } };
  // Two language versions are one hit, which leads to the other one (translations FR4.2).
  const translations = await repo.findTranslations(rows.map((row) => row.id));
  const articles = rows.map((row) => {
    const other = translations.find((item) => item.article_id === row.id && item.other_id);
    return {
      ...row,
      other_language: other ? { slug: other.other_slug, language: other.other_language } : null,
    };
  });
  return { status: 200, body: { articles, total } };
}

/**
 * Where to go on from an article (FR1.1 to FR1.4): the newest articles on the same topic,
 * then the newest by the same contributor, and others who have written on the topic.
 */
async function handleRelated(repo: ArticleRepository, slug: string): Promise<HandlerResponse> {
  const row = await repo.findPublishedBySlug(slug);
  if (row === null || row.status !== 'published') return NOT_FOUND('Article');

  const topic = row.topic?.trim() && isUsableTopic(row.topic) ? row.topic : undefined;
  const [onTopic, bySameContributor, pair, ownContributor, [translation]] = await Promise.all([
    topic === undefined ? null : repo.listPublished({ topic, limit: MAX_LIMIT, offset: 0 }),
    // Enough to fill the block when the article, its pair, its other language and every article on the
    // topic are skipped.
    // Without a contributor the filter would be left out, and every article would count.
    row.contributor_id === null
      ? null
      : repo.listPublished({
          contributorId: row.contributor_id,
          limit: 2 * RELATED_LIMIT + 3,
          offset: 0,
        }),
    findPair(repo, row),
    row.contributor_id === null ? null : repo.findContributorById(row.contributor_id),
    repo.findTranslations([row.id]),
  ]);

  // The page already links to the opposing article and the other language version, and presents the
  // contributor (FR1.3, FR1.4, translations FR3.5).
  const shown = new Set([row.id, pair?.id, translation?.other_id]);
  const articles: ArticleSummaryRow[] = [];
  for (const candidate of [...(onTopic?.rows ?? []), ...(bySameContributor?.rows ?? [])]) {
    if (articles.length === RELATED_LIMIT) break;
    if (shown.has(candidate.id)) continue;
    shown.add(candidate.id);
    articles.push(candidate);
  }

  const contributors = new Map<string, ContributorRefRow>();
  for (const { contributor } of onTopic?.rows ?? []) {
    if (contributors.size === RELATED_LIMIT) break;
    if (contributor === null || contributor.slug === ownContributor?.slug) continue;
    contributors.set(contributor.slug, contributor);
  }
  return {
    status: 200,
    body: { related: { articles, contributors: [...contributors.values()] } },
  };
}

async function handleFilters(repo: ArticleRepository, scope: PageScope): Promise<HandlerResponse> {
  return { status: 200, body: { filters: await repo.filterOptions(scope) } };
}

async function newestOf(repo: ArticleRepository, filter: Omit<ListFilter, 'limit' | 'offset'>) {
  const { rows } = await repo.listPublished({ ...filter, limit: 1, offset: 0 });
  return rows[0] ?? null;
}

async function opposingPair(repo: ArticleRepository) {
  const newest = await newestOf(repo, { format: 'opposing_view' });
  if (newest === null) return null;
  const other = await findPair(repo, newest);
  if (other === null) return null;
  // The side that was published first (the one linked to) is shown first.
  return newest.paired_article_id
    ? { first: other, second: newest }
    : { first: newest, second: other };
}

/** The lead story's contributor, or the newest non-editorial one when the lead is editorial. */
async function homeContributor(
  repo: ArticleRepository,
  lead: ArticleSummaryRow | null,
): Promise<ContributorWithCount | null> {
  let slug = lead?.contributor?.slug ?? null;
  if (slug === null || slug === EDITORIAL_CONTRIBUTOR_SLUG) {
    const newestByContributor = await newestOf(repo, { origin: 'contributor' });
    slug = newestByContributor?.contributor?.slug ?? null;
  }
  if (slug === null || slug === EDITORIAL_CONTRIBUTOR_SLUG) return null;
  return contributorWithCount(repo, await repo.findContributorBySlug(slug));
}

async function handleHome(repo: ArticleRepository, now: Date): Promise<HandlerResponse> {
  const [lead, editorial, bigQuestion, opposing, notice, euMonitor, ad] = await Promise.all([
    // An external analysis is never the lead story by itself (review FR5.6).
    newestOf(repo, { format: 'analysis', excludeOrigin: 'external_analysis' }),
    newestOf(repo, { format: 'editorial' }),
    newestOf(repo, { format: 'big_question' }),
    opposingPair(repo),
    newestOf(repo, { format: 'notice' }),
    newestOf(repo, { format: 'eu_monitor' }),
    repo.newestActiveAd('homepage', now),
  ]);
  const contributor = await homeContributor(repo, lead);
  // A missing slot is null; the page leaves it out (FR6.3).
  return {
    status: 200,
    body: {
      home: {
        lead,
        editorial,
        big_question: bigQuestion,
        opposing,
        notice,
        eu_monitor: euMonitor,
        contributor,
        ad,
      },
    },
  };
}

async function handleContributor(repo: ArticleRepository, slug: string): Promise<HandlerResponse> {
  const contributor = await contributorWithCount(repo, await repo.findContributorBySlug(slug));
  return contributor === null ? NOT_FOUND('Contributor') : { status: 200, body: { contributor } };
}

async function contributorList(
  repo: ArticleRepository,
  rows: ContributorRow[],
): Promise<HandlerResponse> {
  const counts = await repo.countPublishedByContributor(rows.map((row) => row.id));
  return { status: 200, body: { contributors: rows.map((row) => withCount(row, counts)) } };
}

function dispatch(
  request: ArticlesRequest,
  repo: ArticleRepository,
  now: Date,
): Promise<HandlerResponse> {
  switch (request.action) {
    case 'get':
      return handleGet(repo, request.slug);
    case 'list':
      return handleList(repo, request);
    case 'filters':
      return handleFilters(repo, { section: request.section, coverage: request.coverage });
    case 'home':
      return handleHome(repo, now);
    case 'contributor':
      return handleContributor(repo, request.slug);
    case 'contributors':
      return repo.listContributors().then((rows) => contributorList(repo, rows));
    case 'search_contributors':
      return repo
        .searchContributors(request.q, CONTRIBUTOR_HITS)
        .then((rows) => contributorList(repo, rows));
    case 'related':
      return handleRelated(repo, request.slug);
  }
}

export async function handleArticlesRequest(
  input: unknown,
  repo: ArticleRepository,
  logger: Logger = console,
  now: Date = new Date(),
): Promise<HandlerResponse> {
  const parsed = parseArticlesRequest(input);
  if (!parsed.ok) {
    return { status: 400, body: { error: parsed.message } };
  }

  try {
    return await dispatch(parsed.request, repo, now);
  } catch (error) {
    // Log the details server-side, never leak them to the client.
    logger.error(`articles handler: repository error (${parsed.request.action})`, error);
    return { status: 500, body: { error: 'Internal error.' } };
  }
}
