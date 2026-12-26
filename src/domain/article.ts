// Domain types and validating mappers for Torgny content (FR2, FR7.2, NFR6).
// No framework or Supabase imports here.
import { isCommonsPage } from './articleBody';

export const LANGUAGES = ['sv', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const CONTENT_ORIGINS = ['editorial', 'contributor', 'external_analysis', 'sponsored'] as const;
export type ContentOrigin = (typeof CONTENT_ORIGINS)[number];

/** Content formats (FR2.1). Labels live in the interface dictionaries. */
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

/** Sections, in navigation order (FR2.2, FR4.1). */
export const SECTIONS = ['politik', 'eu', 'analys', 'debatt', 'ideer'] as const;
export type Section = (typeof SECTIONS)[number];

/** Coverage areas (FR2.3). */
export const COVERAGE_AREAS = ['europa', 'sverige', 'varlden'] as const;
export type CoverageArea = (typeof COVERAGE_AREAS)[number];

export interface ContributorSummary {
  slug: string;
  name: string;
  role: string;
  portraitUrl?: string;
  portraitAlt?: string;
}

export interface Contributor extends ContributorSummary {
  /** Language of role, bio and topics (FR4.1). */
  language: Language;
  bio: string;
  topics: string[];
  articleCount: number;
}

/** What an address from a source can be used for (review FR3.3), the same as in editorial.reference_state. */
export const REFERENCE_STATES = ['available', 'missing', 'unusable', 'unavailable'] as const;
export type ReferenceState = (typeof REFERENCE_STATES)[number];

/** A document, or the source behind a finding. What the source left out is not here (review FR3.5). */
export interface Reference {
  /** The document's id, or the name of the source behind a finding. */
  name?: string;
  title?: string;
  /** Only when the state is `available`, and then always https. */
  url?: string;
  state: ReferenceState;
}

/** Where an external analysis comes from, as it was at publication (review FR5.2 to FR5.4). */
export interface AnalysisProvenance {
  source: string;
  pageUrl?: string;
  publishedOn?: string;
  changedOn?: string;
  covers?: { start: string; end: string };
  version: string;
  documents: Reference[];
  findingSources: Reference[];
}

/** An analysis that an article of Torgny's own builds on (review FR6.1). */
export interface BuiltOnAnalysis {
  id: string;
  title: string;
  language: Language;
  source: string;
  version: string;
  pageUrl?: string;
}

export interface Provenance {
  analysis?: AnalysisProvenance;
  builtOn?: BuiltOnAnalysis[];
  /** Only on an article that the job has written from an analysis (drafts FR5.1). */
  writtenWithAi?: true;
}

export interface ArticleSummary {
  id: string;
  slug: string;
  language: Language;
  origin: ContentOrigin;
  /** Left out when the site does not know the format (FR2.2). */
  format?: Format;
  sections: Section[];
  coverageArea?: CoverageArea;
  topic?: string;
  headline: string;
  standfirst?: string;
  readingMinutes: number;
  leadImageUrl?: string;
  leadImageAlt?: string;
  publishedAt: string;
  pairedArticleId?: string;
  contributor?: ContributorSummary;
  /** The source of an external analysis, which is its author (review FR4.5). */
  sourceName?: string;
  /** Where a search hit is published in the other language (translations FR4.2). */
  otherLanguage?: Pick<LanguageVersion, 'slug' | 'language'>;
}

export interface ArticlePair {
  slug: string;
  headline: string;
  contributorName?: string;
}

/** The article that publishes the same external analysis in another language (languages FR1.1). */
export interface LanguageVersion {
  slug: string;
  headline: string;
  language: Language;
}

/** How a translation was made, as an editor has marked it (translations FR2.1). */
export const TRANSLATION_MARKS = ['machine', 'reviewed', 'author_approved'] as const;
export type TranslationMark = (typeof TRANSLATION_MARKS)[number];

/** The link between one of Torgny's own articles and its translation or original (translations FR3). */
export interface Translation {
  /** Whether this article is the translation. The original is never called one (translations FR3.2). */
  isTranslation: boolean;
  /** Only on a translation. Left out when the site does not know the mark. */
  mark?: TranslationMark;
  /** Left out when the other article is not public (translations FR3.3). */
  other?: LanguageVersion;
}

/** What Torgny has corrected in an article, and why (corrections FR3.1). */
export interface Correction {
  whatChanged: string;
  why: string;
  publishedAt: string;
}

export interface Article {
  id: string;
  slug: string;
  language: Language;
  origin: ContentOrigin;
  /** Left out when the site does not know the format (FR2.2). */
  format?: Format;
  sections: Section[];
  coverageArea?: CoverageArea;
  topic?: string;
  headline: string;
  standfirst?: string;
  body: string;
  leadImageUrl?: string;
  leadImageAlt?: string;
  leadImageCredit?: string;
  /** The lead image's page on Wikimedia Commons, which its credit links to (commons FR3.3). */
  leadImageSourceUrl?: string;
  publishedAt: string;
  /** When the row last changed, also for technical reasons. Never shown: see `changedAt`. */
  updatedAt: string;
  /** Only when the article has been published again since (updates FR2.1). */
  firstPublishedAt?: string;
  /** The latest published change after `publishedAt` (updates FR1.1, FR1.4). */
  changedAt?: string;
  /** Left out only for an external analysis, whose author is its source (review FR4.5). */
  contributor?: Contributor;
  pair?: ArticlePair;
  languageVersion?: LanguageVersion;
  translation?: Translation;
  provenance?: Provenance;
  /** The newest first (corrections FR4.2). */
  corrections: Correction[];
}

export interface Ad {
  id: string;
  sponsorName: string;
  headline: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  linkUrl: string;
}

export interface OpposingPair {
  first: ArticleSummary;
  second: ArticleSummary;
}

/** The homepage slots; a slot without published content is null (FR6.2, FR6.3). */
export interface HomeSlots {
  lead: ArticleSummary | null;
  editorial: ArticleSummary | null;
  bigQuestion: ArticleSummary | null;
  opposing: OpposingPair | null;
  notice: ArticleSummary | null;
  euMonitor: ArticleSummary | null;
  contributor: Contributor | null;
  ad: Ad | null;
}

/** One page of a list, with the total number of matching articles (FR8.3). */
export interface ArticlePage {
  articles: ArticleSummary[];
  total: number;
}

/** Where a reader can go on from an article (FR1.1, FR1.4). */
export interface RelatedContent {
  articles: ArticleSummary[];
  contributors: ContributorSummary[];
}

/** An asked article that is public (US-0106 FR3.2). One that is not has no answer, whatever the reason. */
export interface SavedArticle {
  /** The address that was asked for. */
  slug: string;
  /** The addresses of its public language versions, itself included. */
  versions: string[];
  /** In the reader's language when there is such a version. */
  article: ArticleSummary;
}

/** The values that the published articles on one page have (FR3.4). */
export interface FilterOptions {
  formats: Format[];
  coverageAreas: CoverageArea[];
  topics: string[];
  languages: Language[];
}

export type ArticleError ='not_found' | 'invalid_data' | 'network';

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

function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value);
}

export const isLanguage = (value: unknown): value is Language => isOneOf(LANGUAGES, value);
export const isContentOrigin = (value: unknown): value is ContentOrigin => isOneOf(CONTENT_ORIGINS, value);
export const isFormat = (value: unknown): value is Format => isOneOf(FORMATS, value);
export const isSection = (value: unknown): value is Section => isOneOf(SECTIONS, value);
export const isCoverageArea = (value: unknown): value is CoverageArea => isOneOf(COVERAGE_AREAS, value);
export const isTranslationMark = (value: unknown): value is TranslationMark => isOneOf(TRANSLATION_MARKS, value);

/**
 * Whether an address that comes from a source can be a link (FR5.5, review FR3.3). Keep in step with
 * editorial.is_safe_address in the database.
 */
export const isSafeAddress = (address: string): boolean =>
  /^https:\/\/[^\s/\\"<>][^\s\\"<>]*$/i.test(address);

/** Length of a search text in characters (FR2.10), the same as in the `articles` function. */
export const MIN_SEARCH_LENGTH = 2;
export const MAX_SEARCH_LENGTH = 100;

/** A search text as the `articles` function reads it: control characters and broken Unicode become spaces. */
export function cleanSearchText(value: string): string {
  return value.replace(/[\p{Cc}\p{Cs}]/gu, ' ').normalize('NFC').trim();
}

/** Whether a cleaned search text can be searched for (FR2.10). */
export function isSearchable(text: string): boolean {
  const { length } = [...text];
  return length >= MIN_SEARCH_LENGTH && length <= MAX_SEARCH_LENGTH;
}

const WORDS_PER_MINUTE = 200;

/** Reading time from a word count: words ÷ 200, rounded up, at least 1 minute (FR7.2). */
export function readingMinutesFromWords(words: number): number {
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Reading time of an article body (FR7.2). */
export function readingTimeMinutes(body: string): number {
  const trimmed = body.trim();
  const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
  return readingMinutesFromWords(words);
}

type Row = Record<string, unknown>;

function asRow(value: unknown, what = 'Row'): Row {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InvalidArticleDataError(`${what} must be an object.`);
  }
  return value as Row;
}

function requiredString(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InvalidArticleDataError(`Field "${key}" must be a non-empty string.`);
  }
  return value;
}

/** Null, undefined and blank strings become undefined so the UI can omit them. */
function optionalString(row: Row, key: string): string | undefined {
  const value = row[key];
  if (value === null || value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new InvalidArticleDataError(`Field "${key}" must be a string or null.`);
  }
  return value.trim() === '' ? undefined : value;
}

/** Image and link addresses must be site-relative or https (validated at the boundary). */
function optionalUrl(row: Row, key: string): string | undefined {
  const value = optionalString(row, key);
  if (value !== undefined && !value.startsWith('/') && !value.startsWith('https://')) {
    throw new InvalidArticleDataError(`Field "${key}" must be a site path or an https URL.`);
  }
  return value;
}

/** Only a page on Wikimedia Commons. Anything else is left out: the credit is then plain text. */
function commonsPage(row: Row, key: string): string | undefined {
  const value = optionalString(row, key);
  return value !== undefined && isCommonsPage(value) ? value : undefined;
}

function oneOf<T extends string>(row: Row, key: string, guard: (v: unknown) => v is T): T {
  const value = row[key];
  if (!guard(value)) throw new InvalidArticleDataError(`Unsupported ${key}: ${String(value)}`);
  return value;
}

function stringArray(row: Row, key: string): string[] {
  const value = row[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new InvalidArticleDataError(`Field "${key}" must be an array of strings.`);
  }
  return value as string[];
}

function sections(row: Row): Section[] {
  const values = stringArray(row, 'sections');
  if (!values.every(isSection)) throw new InvalidArticleDataError('Unsupported section.');
  return values as Section[];
}

function coverageArea(row: Row): CoverageArea | undefined {
  const value = optionalString(row, 'coverage_area');
  if (value === undefined) return undefined;
  if (!isCoverageArea(value)) throw new InvalidArticleDataError(`Unsupported coverage area: ${value}`);
  return value;
}

/** An unknown format is left out, so one new format never takes down a list or a page (FR2.2). */
function knownFormat(row: Row): Format | undefined {
  return isFormat(row.format) ? row.format : undefined;
}

function nonNegativeInt(row: Row, key: string): number {
  const value = row[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new InvalidArticleDataError(`Field "${key}" must be a non-negative integer.`);
  }
  return value;
}

/** Copies the defined optional values onto the base object, leaving undefined keys out. */
function withOptional<T extends object>(base: T, optional: Record<string, unknown>): T {
  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(optional)) {
    if (value !== undefined) result[key] = value;
  }
  return result as T;
}

export function toContributorSummary(input: unknown): ContributorSummary {
  const row = asRow(input, 'Contributor');
  return withOptional<ContributorSummary>(
    { slug: requiredString(row, 'slug'), name: requiredString(row, 'name'), role: requiredString(row, 'role') },
    { portraitUrl: optionalUrl(row, 'portrait_url'), portraitAlt: optionalString(row, 'portrait_alt') },
  );
}

/** Maps a contributor row with `bio`, `topics` and `article_count` (FR2.4, FR9.1). */
export function toContributor(input: unknown): Contributor {
  const row = asRow(input, 'Contributor');
  return {
    ...toContributorSummary(row),
    language: oneOf(row, 'language', isLanguage),
    bio: requiredString(row, 'bio'),
    topics: stringArray(row, 'topics'),
    articleCount: nonNegativeInt(row, 'article_count'),
  };
}

function optionalContributorSummary(row: Row): ContributorSummary | undefined {
  return row.contributor === null || row.contributor === undefined
    ? undefined
    : toContributorSummary(row.contributor);
}

/** Maps a summary row returned by `list` and `home`. */
export function toArticleSummary(input: unknown): ArticleSummary {
  const row = asRow(input, 'Article summary');
  const base: ArticleSummary = {
    id: requiredString(row, 'id'),
    slug: requiredString(row, 'slug'),
    language: oneOf(row, 'language', isLanguage),
    origin: oneOf(row, 'origin', isContentOrigin),
    sections: sections(row),
    headline: requiredString(row, 'headline'),
    readingMinutes: readingMinutesFromWords(nonNegativeInt(row, 'body_word_count')),
    publishedAt: requiredString(row, 'published_at'),
  };
  return withOptional(base, {
    format: knownFormat(row),
    coverageArea: coverageArea(row),
    topic: optionalString(row, 'topic'),
    standfirst: optionalString(row, 'standfirst'),
    leadImageUrl: optionalUrl(row, 'lead_image_url'),
    leadImageAlt: optionalString(row, 'lead_image_alt'),
    pairedArticleId: optionalString(row, 'paired_article_id'),
    contributor: optionalContributorSummary(row),
    sourceName: optionalString(row, 'source_name'),
    otherLanguage: toOtherLanguage(row.other_language),
  });
}

/** Only search hits have it, and not from an older function (translations NFR4). */
function toOtherLanguage(value: unknown): ArticleSummary['otherLanguage'] {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Other language');
  return { slug: requiredString(row, 'slug'), language: oneOf(row, 'language', isLanguage) };
}

function toPair(value: unknown): ArticlePair | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Pair');
  return withOptional<ArticlePair>(
    { slug: requiredString(row, 'slug'), headline: requiredString(row, 'headline') },
    { contributorName: optionalString(row, 'contributor_name') },
  );
}

/** Nothing when there is none, and when the function is older than this field (languages NFR3). */
function toLanguageVersion(value: unknown): LanguageVersion | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Language version');
  return {
    slug: requiredString(row, 'slug'),
    headline: requiredString(row, 'headline'),
    language: oneOf(row, 'language', isLanguage),
  };
}

/** Nothing without a link, and when the function is older than this field (translations NFR4). */
function toTranslation(value: unknown): Translation | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Translation');
  const mark = optionalString(row, 'mark');
  return withOptional<Translation>(
    { isTranslation: mark !== undefined },
    { mark: isTranslationMark(mark) ? mark : undefined, other: toLanguageVersion(row.other) },
  );
}

/** An address from a source, when it can be a link. */
function safeAddress(row: Row, key: string): string | undefined {
  const value = optionalString(row, key);
  return value !== undefined && isSafeAddress(value) ? value : undefined;
}

function list<T>(row: Row, key: string, map: (item: unknown) => T): T[] {
  const value = row[key];
  if (!Array.isArray(value)) throw new InvalidArticleDataError(`Field "${key}" must be an array.`);
  return value.map(map);
}

/** Whatever the answer says, an address that is not https never becomes a link (review FR3.3, NFR2). */
function toReference(input: unknown, nameKey: string): Reference {
  const row = asRow(input, 'Reference');
  const url = safeAddress(row, 'url');
  const state = isOneOf(REFERENCE_STATES, row.state) ? row.state : 'unusable';
  return withOptional<Reference>(
    { state: state === 'available' && url === undefined ? 'unusable' : state },
    {
      name: optionalString(row, nameKey),
      title: optionalString(row, 'title'),
      url: state === 'available' ? url : undefined,
    },
  );
}

function toCovers(value: unknown): { start: string; end: string } | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Period');
  return { start: requiredString(row, 'start'), end: requiredString(row, 'end') };
}

function toAnalysisProvenance(input: unknown): AnalysisProvenance {
  const row = asRow(input, 'Analysis provenance');
  return withOptional<AnalysisProvenance>(
    {
      source: requiredString(row, 'source'),
      version: requiredString(row, 'version'),
      documents: list(row, 'documents', (item) => toReference(item, 'id')),
      findingSources: list(row, 'finding_sources', (item) => toReference(item, 'name')),
    },
    {
      pageUrl: safeAddress(row, 'page_url'),
      publishedOn: optionalString(row, 'published_on'),
      changedOn: optionalString(row, 'changed_on'),
      covers: toCovers(row.covers),
    },
  );
}

function toBuiltOn(input: unknown): BuiltOnAnalysis {
  const row = asRow(input, 'Linked analysis');
  return withOptional<BuiltOnAnalysis>(
    {
      id: requiredString(row, 'id'),
      title: requiredString(row, 'title'),
      language: oneOf(row, 'language', isLanguage),
      source: requiredString(row, 'source'),
      version: requiredString(row, 'version'),
    },
    { pageUrl: safeAddress(row, 'page_url') },
  );
}

/** Maps the sources that readers see. Nothing when there are none, as before this existed (review NFR5). */
export function toProvenance(value: unknown): Provenance | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'Provenance');
  return withOptional<Provenance>(
    {},
    {
      analysis: row.analysis ? toAnalysisProvenance(row.analysis) : undefined,
      builtOn: row.built_on ? list(row, 'built_on', toBuiltOn) : undefined,
      writtenWithAi: row.ai ? true : undefined,
    },
  );
}

function toCorrection(input: unknown): Correction {
  const row = asRow(input, 'Correction');
  return {
    whatChanged: requiredString(row, 'what_changed'),
    why: requiredString(row, 'why'),
    publishedAt: requiredString(row, 'published_at'),
  };
}

/** Maps the full article returned by `get` (FR2, FR7). */
export function toArticle(input: unknown): Article {
  const row = asRow(input, 'Article');
  const base: Article = {
    id: requiredString(row, 'id'),
    slug: requiredString(row, 'slug'),
    language: oneOf(row, 'language', isLanguage),
    origin: oneOf(row, 'origin', isContentOrigin),
    sections: sections(row),
    headline: requiredString(row, 'headline'),
    body: requiredString(row, 'body'),
    publishedAt: requiredString(row, 'published_at'),
    updatedAt: requiredString(row, 'updated_at'),
    // None when the function is older than this field (corrections NFR4).
    corrections: row.corrections === undefined ? [] : list(row, 'corrections', toCorrection),
  };
  const isExternal = base.origin === 'external_analysis';
  return withOptional(base, {
    format: knownFormat(row),
    coverageArea: coverageArea(row),
    topic: optionalString(row, 'topic'),
    standfirst: optionalString(row, 'standfirst'),
    leadImageUrl: optionalUrl(row, 'lead_image_url'),
    leadImageAlt: optionalString(row, 'lead_image_alt'),
    leadImageCredit: optionalString(row, 'lead_image_credit'),
    leadImageSourceUrl: commonsPage(row, 'lead_image_source_url'),
    contributor:
      isExternal && (row.contributor === null || row.contributor === undefined)
        ? undefined
        : toContributor(row.contributor),
    pair: toPair(row.pair),
    languageVersion: toLanguageVersion(row.language_version),
    translation: toTranslation(row.translation),
    provenance: toProvenance(row.provenance),
    // Missing when the function is older than these fields (updates NFR3).
    firstPublishedAt: optionalString(row, 'first_published_at'),
    changedAt: optionalString(row, 'changed_at'),
  });
}

/** Maps an ad row (FR2.6). The link must be https. */
export function toAd(input: unknown): Ad {
  const row = asRow(input, 'Ad');
  const linkUrl = requiredString(row, 'link_url');
  if (!linkUrl.startsWith('https://')) throw new InvalidArticleDataError('Ad link must be https.');
  return withOptional<Ad>(
    {
      id: requiredString(row, 'id'),
      sponsorName: requiredString(row, 'sponsor_name'),
      headline: requiredString(row, 'headline'),
      linkUrl,
    },
    {
      body: optionalString(row, 'body'),
      imageUrl: optionalUrl(row, 'image_url'),
      imageAlt: optionalString(row, 'image_alt'),
    },
  );
}

function nullable<T>(value: unknown, map: (input: unknown) => T): T | null {
  return value === null || value === undefined ? null : map(value);
}

function toOpposingPair(value: unknown): OpposingPair | null {
  if (value === null || value === undefined) return null;
  const row = asRow(value, 'Opposing pair');
  return { first: toArticleSummary(row.first), second: toArticleSummary(row.second) };
}

/** Maps the `home` payload (FR6.1–FR6.3). */
export function toHomeSlots(input: unknown): HomeSlots {
  const row = asRow(input, 'Home');
  return {
    lead: nullable(row.lead, toArticleSummary),
    editorial: nullable(row.editorial, toArticleSummary),
    bigQuestion: nullable(row.big_question, toArticleSummary),
    opposing: toOpposingPair(row.opposing),
    notice: nullable(row.notice, toArticleSummary),
    euMonitor: nullable(row.eu_monitor, toArticleSummary),
    contributor: nullable(row.contributor, toContributor),
    ad: nullable(row.ad, toAd),
  };
}

/** Maps a `list` payload (FR8.3). */
export function toArticlePage(input: unknown): ArticlePage {
  const row = asRow(input, 'Article list');
  if (!Array.isArray(row.articles)) {
    throw new InvalidArticleDataError('Article list payload must contain an "articles" array.');
  }
  return { articles: row.articles.map(toArticleSummary), total: nonNegativeInt(row, 'total') };
}

/** Maps a `related` payload (FR1.1, FR1.4). */
export function toRelatedContent(input: unknown): RelatedContent {
  const row = asRow(input, 'Related content');
  if (!Array.isArray(row.articles) || !Array.isArray(row.contributors)) {
    throw new InvalidArticleDataError('Related content must contain "articles" and "contributors" arrays.');
  }
  return {
    articles: row.articles.map(toArticleSummary),
    contributors: row.contributors.map(toContributorSummary),
  };
}

/** Maps the list of a `saved` payload (US-0106 FR3.2). */
export function toSavedArticles(input: unknown): SavedArticle[] {
  return list({ saved: input }, 'saved', (item) => {
    const row = asRow(item, 'Saved article');
    return {
      slug: requiredString(row, 'slug'),
      versions: stringArray(row, 'versions'),
      article: toArticleSummary(row.article),
    };
  });
}

/** The known values that occur in the row's list, in the site's own order. */
function knownValues<T extends string>(known: readonly T[], row: Row, key: string): T[] {
  const values = stringArray(row, key);
  return known.filter((value) => values.includes(value));
}

/**
 * Maps a `filters` payload (FR3.4). Values the site does not know are dropped. Topics are
 * free text: kept exactly as entered, in Swedish alphabetical order.
 */
export function toFilterOptions(input: unknown): FilterOptions {
  const row = asRow(input, 'Filter options');
  return {
    formats: knownValues(FORMATS, row, 'formats'),
    coverageAreas: knownValues(COVERAGE_AREAS, row, 'coverage_areas'),
    topics: [...stringArray(row, 'topics')].sort((a, b) => a.localeCompare(b, 'sv')),
    languages: knownValues(LANGUAGES, row, 'languages'),
  };
}
