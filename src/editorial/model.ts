// What the editor tool works with, and the checks of what the database answers.
// Form fields are always strings; an empty one means that nothing is chosen or written yet.
import {
  type Article,
  type ContentOrigin,
  type CoverageArea,
  type Format,
  type Language,
  type Provenance,
  type Section,
  type TranslationMark,
  isContentOrigin,
  isCoverageArea,
  isFormat,
  isLanguage,
  isSection,
  isTranslationMark,
  toProvenance,
} from '../domain/article';

/** The fields that an editor writes (FR3.1). */
export interface ArticleContent {
  headline: string;
  slug: string;
  standfirst: string;
  body: string;
  language: Language | '';
  format: Format;
  sections: Section[];
  coverageArea: CoverageArea | '';
  topic: string;
  contributorId: string;
  origin: ContentOrigin;
  pairedArticleId: string;
  leadImageUrl: string;
  leadImageAlt: string;
  leadImageCredit: string;
  /** The lead image's page on Wikimedia Commons; empty for an uploaded image (commons FR3.2). */
  leadImageSourceUrl: string;
}

export const EMPTY_CONTENT: ArticleContent = {
  headline: '',
  slug: '',
  standfirst: '',
  body: '',
  language: '',
  format: 'editorial',
  sections: [],
  coverageArea: '',
  topic: '',
  contributorId: '',
  origin: 'editorial',
  pairedArticleId: '',
  leadImageUrl: '',
  leadImageAlt: '',
  leadImageCredit: '',
  leadImageSourceUrl: '',
};

/** What readers see of an article right now (FR2.2). */
export const ARTICLE_STATES = ['draft', 'scheduled', 'published'] as const;
export type ArticleState = (typeof ARTICLE_STATES)[number];

/** What a claim in a draft rests on, as the source gave it (drafts FR3.3). */
export type ClaimPointer =
  | { kind: 'document'; id: string | null; title: string | null; url: string | null }
  | { kind: 'finding'; statement: string; sources: { name: string; url: string | null }[] };

export interface Claim {
  claim: string;
  /** False: it points to nothing that is in the analysis (drafts FR3.4). */
  supported: boolean;
  pointers: ClaimPointer[];
}

/** How an article came about that the job has written from an analysis (US-0711). */
export interface WrittenDraft {
  analysis: { id: string; sourceName: string; withdrawn: boolean };
  writtenFrom: string;
  newestVersion: string;
  /** The analysis has changed or been withdrawn, and nobody has reviewed that (drafts FR6.1). */
  flagged: boolean;
  claims: Claim[];
  markedClaims: number;
  /**
   * The version of the attitudes to the parties that it was written with, and when that was saved
   * (attitudes FR4.2). Missing when it is not recorded (attitudes FR4.3).
   */
  attitudes?: { version: number; savedAt: string };
}

/** What can happen to a contributor's text between the contributor and the editors (US-0201). */
const RECORD_KINDS = [
  'submitted',
  'taken_back',
  'returned',
  'declined',
  'accepted',
  'time_changed',
  'taken_down',
  'time_cancelled',
  /** The contributor lost access while the text waited, so it was taken back (leaving BR1.4). */
  'access_removed',
] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/**
 * Who has a contributor's text (after BR4.7). unchanged: it was taken down, and the contributor has not saved a change, so
 * editors still have it too. working: only the contributor has it. left: only somebody without access has it (leaving BR4.4).
 */
const CONTRIBUTOR_STATES = [
  'unchanged',
  'working',
  'waiting',
  'returned',
  'declined',
  'left',
] as const;
export type ContributorState = (typeof CONTRIBUTOR_STATES)[number];

export interface ReviewRecord {
  id: number;
  kind: RecordKind;
  at: string;
  /** The contributor or the editor who did it. Nobody did it when an invitation was not used for a year. */
  by?: string;
  /** Whether it is the signed-in editor's own decision. */
  own: boolean;
  comment?: string;
  /** The time that the text becomes or became public. When it was taken down: the time that no longer applies. */
  publishAt?: string;
}

const CHANGE_KINDS = [
  'submitted',
  'taken_back',
  'returned',
  'published',
  /** The text was taken down while the change waited (US-0211 FR4.4). */
  'closed',
  /** The contributor lost access while the change waited. */
  'access_removed',
] as const;

/** What was done with a contributor's change to a published text, by whom and when (US-0211 FR3.7). */
export interface ChangeRecord extends Omit<ReviewRecord, 'kind' | 'publishAt'> {
  kind: (typeof CHANGE_KINDS)[number];
}

/** What is known about an article that a contributor has submitted. */
export interface Submission {
  contributorId: string;
  /** Empty when the person's data is erased and there is no profile (leaving NFR7.107). */
  contributorName: string;
  /** draft: it was taken down. declined: it can only be read (leaving BR4.3). */
  state: 'waiting' | 'accepted' | 'draft' | 'declined';
  /** Missing for an accepted text, and for one that was taken down when the person has no access (after BR3.7). */
  contributorState?: ContributorState;
  /** Whether the person can still write, and so gets the text back and an e-mail. */
  hasAccess: boolean;
  /** Readers have been able to open it at some time. */
  oncePublic: boolean;
  /** Whether the signed-in administrator can delete it for good without archiving it (leaving BR4.1). */
  canDelete: boolean;
  /** Missing when the person's data is erased. */
  submittedAt?: string;
  suggestedFormat: Format | '';
  suggestedSection: Section | '';
  /** The contributor has no profile, so the text has no byline and cannot be published. */
  profileMissing: boolean;
  /** What editors have saved in it would go along if it went back now. */
  changed: boolean;
  /** The oldest first. */
  records: ReviewRecord[];
  /** The same for changes to it since it was published. Missing until the database has been updated. */
  changes?: ChangeRecord[];
}

export interface EditorialArticle {
  id: string;
  /** Goes up with every change, so that nobody overwrites what somebody else did (FR3.8). */
  revision: number;
  state: ArticleState;
  /** The working version differs from the one that is published or scheduled. */
  hasChanges: boolean;
  publishedAt?: string;
  slugLocked: boolean;
  content: ArticleContent;
  createdAt: string;
  createdBy?: string;
  savedAt: string;
  savedBy?: string;
  /** When and by whom the published or scheduled version was published or scheduled. */
  releasedAt?: string;
  releasedBy?: string;
  /** Publishes this version of an analysis unchanged (review FR4.3). Missing for all other articles. */
  analysis?: { id: string; version: string; sourceName: string };
  /** Written by the job from an analysis (drafts FR4.3). Missing for all other articles. */
  draft?: WrittenDraft;
  /** The sources as readers would see them if the article were published now (review FR5.4, FR6.1). */
  provenance?: Provenance;
  /** They are not the ones that readers see, or will see, as it is now (review FR6.2). */
  sourcesChanged: boolean;
  /** Taken off the site and locked until it is restored (archive FR2.1, FR2.2). */
  archived: boolean;
  /** The signed-in editor is an administrator, who may delete it permanently (archive FR3.3). */
  mayDelete: boolean;
  /** Missing for Torgny's own articles. */
  submission?: Submission;
}

/** One row in the article list (FR2.1). */
export interface ArticleListItem {
  id: string;
  slug: string;
  headline: string;
  language?: Language;
  format: Format;
  contributorName?: string;
  state: ArticleState;
  hasChanges: boolean;
  publishedAt?: string;
  changedAt: string;
  /**
   * Builds on an analysis that has been withdrawn, or changed when the job wrote the article, and
   * nobody has handled it (US-0710 FR6.3, drafts FR6.1).
   */
  flagged: boolean;
  writtenWithAi: boolean;
  /** Archived articles are only shown under "Arkiverade" (archive FR2.1). */
  archived: boolean;
  /** Only for a contributor's text that is not accepted now. */
  contributorState?: ContributorState;
}

/** The fields of a contributor that an editor writes (FR8.1). */
export interface ContributorContent {
  name: string;
  role: string;
  language: Language | '';
  bio: string;
  topics: string[];
  portraitUrl: string;
  portraitAlt: string;
}

export interface EditorialContributor extends ContributorContent {
  id: string;
  slug: string;
  /** Kept as the database wrote it: a Date would lose the last decimals. */
  updatedAt: string;
  /** Readers cannot see it until the contributor's first text is public (decisions BR4.1). */
  hidden: boolean;
  /** The contributor who has it as their profile. */
  belongsTo?: string;
  /** A contributor can get it: nobody has it, and it is not Torgny's own (decisions BR4.4). */
  free: boolean;
}

/** Something that stops a save or a publication, and the field it concerns (FR7.1). */
export interface Problem {
  field: string;
  reason: string;
  detail?: string;
}

export interface Conflict {
  outcome: 'conflict';
  changedAt: string;
  changedBy?: string;
  /** What happened last to a contributor's text. Missing for Torgny's own articles. */
  record?: ReviewRecord;
}

/** The article is not as it was when the page was opened. `record`: what happened to a contributor's text. */
export interface StateChanged {
  outcome: 'state_changed';
  record?: ReviewRecord;
  contributorState?: ContributorState;
}

export type SaveOutcome =
  | { outcome: 'saved'; article: EditorialArticle }
  | { outcome: 'problems'; problems: Problem[] }
  | Conflict
  | StateChanged
  | { outcome: 'slug_taken' | 'slug_locked' | 'origin_protected' | 'not_found' };

export type PublishAction = 'publish' | 'schedule' | 'reschedule' | 'update';

export type PublishOutcome =
  /** wasPublic: only for taking down. A time can pass while the question is open (after BR3.3). */
  | { outcome: 'done'; article: EditorialArticle; wasPublic: boolean }
  | { outcome: 'problems'; problems: Problem[] }
  | Conflict
  | StateChanged
  | { outcome: 'time_passed' | 'time_invalid' | 'not_found' };

/** What came of returning or declining a text. */
export type DecisionOutcome =
  Conflict | StateChanged | { outcome: 'done' | 'comment_missing' | 'not_found' };

export type ContributorOutcome =
  | { outcome: 'saved'; contributor: EditorialContributor }
  | { outcome: 'problems'; problems: Problem[] }
  | Conflict
  /** has_texts: readers have met the person with another profile (decisions BR4.4). */
  | { outcome: 'not_found' | 'has_texts' };

/** An answer that does not have the agreed form. The message names the field, never its content (NFR8). */
export class InvalidAnswerError extends Error {
  constructor(field: string) {
    super(`Unexpected value in "${field}".`);
    this.name = 'InvalidAnswerError';
  }
}

export type Row = Record<string, unknown>;

export function asRow(value: unknown, field: string): Row {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InvalidAnswerError(field);
  }
  return value as Row;
}

export function check<T>(row: Row, field: string, guard: (value: unknown) => value is T): T {
  const value = row[field];
  if (!guard(value)) throw new InvalidAnswerError(field);
  return value;
}

export const isString = (value: unknown): value is string => typeof value === 'string';
export const isNumber = (value: unknown): value is number => typeof value === 'number';
export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
export const isState = (value: unknown): value is ArticleState =>
  (ARTICLE_STATES as readonly unknown[]).includes(value);
const isSections = (value: unknown): value is Section[] =>
  Array.isArray(value) && value.every(isSection);
export const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);

/** Null in the database is an empty field in a form. */
function field(row: Row, name: string): string {
  return row[name] === null ? '' : check(row, name, isString);
}

function choice<T extends string>(row: Row, name: string, guard: (v: unknown) => v is T): T | '' {
  return row[name] === null ? '' : check(row, name, guard);
}

export const optional = (row: Row, name: string): string | undefined =>
  field(row, name) || undefined;

function toPublishedAnalysis(value: unknown): EditorialArticle['analysis'] {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'analysis');
  return {
    id: check(row, 'id', isString),
    version: check(row, 'version', isString),
    sourceName: check(row, 'source_name', isString),
  };
}

function toPointer(value: unknown): ClaimPointer {
  const row = asRow(value, 'pointers');
  const orNull = (item: Row, name: string) => optional(item, name) ?? null;
  if (row.kind === 'document') {
    return {
      kind: 'document',
      id: orNull(row, 'id'),
      title: orNull(row, 'title'),
      url: orNull(row, 'url'),
    };
  }
  if (row.kind !== 'finding' || !Array.isArray(row.sources)) {
    throw new InvalidAnswerError('pointers');
  }
  return {
    kind: 'finding',
    statement: check(row, 'statement', isString),
    sources: row.sources.map((item) => {
      const source = asRow(item, 'sources');
      return { name: check(source, 'name', isString), url: orNull(source, 'url') };
    }),
  };
}

function toDraftAttitudes(value: unknown): WrittenDraft['attitudes'] {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'attitudes');
  return { version: check(row, 'version', isNumber), savedAt: check(row, 'saved_at', isString) };
}

function toWrittenDraft(value: unknown): WrittenDraft | undefined {
  // Not there until the database has been updated. The page must work without it.
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'draft');
  const analysis = asRow(row.analysis, 'draft');
  if (!Array.isArray(row.claims)) throw new InvalidAnswerError('claims');
  return {
    analysis: {
      id: check(analysis, 'id', isString),
      sourceName: check(analysis, 'source_name', isString),
      withdrawn: check(analysis, 'withdrawn', isBoolean),
    },
    writtenFrom: check(row, 'written_from', isString),
    newestVersion: check(row, 'newest_version', isString),
    flagged: check(row, 'flagged', isBoolean),
    claims: row.claims.map((item) => {
      const claim = asRow(item, 'claims');
      if (!Array.isArray(claim.pointers)) throw new InvalidAnswerError('pointers');
      return {
        claim: check(claim, 'claim', isString),
        supported: check(claim, 'supported', isBoolean),
        pointers: claim.pointers.map(toPointer),
      };
    }),
    markedClaims: check(row, 'marked_claims', isNumber),
    attitudes: toDraftAttitudes(row.attitudes),
  };
}

export const isRecordKind = (value: unknown): value is RecordKind =>
  (RECORD_KINDS as readonly unknown[]).includes(value);

function toRecord(value: unknown): ReviewRecord {
  const row = asRow(value, 'record');
  return {
    id: check(row, 'id', isNumber),
    kind: check(row, 'kind', isRecordKind),
    at: check(row, 'at', isString),
    by: optional(row, 'by'),
    own: check(row, 'own', isBoolean),
    comment: optional(row, 'comment'),
    publishAt: optional(row, 'publish_at'),
  };
}

export function toRecords(value: unknown): ReviewRecord[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('records');
  return value.map(toRecord);
}

export const isChangeKind = (value: unknown): value is ChangeRecord['kind'] =>
  (CHANGE_KINDS as readonly unknown[]).includes(value);

export function toChangeRecord(value: unknown): ChangeRecord {
  const row = asRow(value, 'record');
  return {
    id: check(row, 'id', isNumber),
    kind: check(row, 'kind', isChangeKind),
    at: check(row, 'at', isString),
    by: optional(row, 'by'),
    own: check(row, 'own', isBoolean),
    comment: optional(row, 'comment'),
  };
}

export function toChangeRecords(value: unknown): ChangeRecord[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('changes');
  return value.map(toChangeRecord);
}

/** Only in answers about a contributor's text. */
const recordIn = (row: Row): ReviewRecord | undefined =>
  row.record == null ? undefined : toRecord(row.record);

const isContributorState = (value: unknown): value is ContributorState =>
  (CONTRIBUTOR_STATES as readonly unknown[]).includes(value);

/** Empty for Torgny's own articles, and not there until the database has been updated. */
export const contributorStateIn = (row: Row): ContributorState | undefined =>
  row.contributor_state == null ? undefined : check(row, 'contributor_state', isContributorState);

function toSubmission(value: unknown): Submission | undefined {
  // Not there until the database has been updated.
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'submission');
  if (
    row.state !== 'waiting' &&
    row.state !== 'accepted' &&
    row.state !== 'draft' &&
    row.state !== 'declined'
  ) {
    throw new InvalidAnswerError('state');
  }
  return {
    contributorId: check(row, 'contributor_id', isString),
    contributorName: optional(row, 'contributor_name') ?? '',
    state: row.state,
    contributorState: contributorStateIn(row),
    hasAccess: row.has_access === true,
    oncePublic: row.once_public === true,
    canDelete: row.can_delete === true,
    submittedAt: optional(row, 'submitted_at'),
    suggestedFormat: choice(row, 'suggested_format', isFormat),
    suggestedSection: choice(row, 'suggested_section', isSection),
    profileMissing: check(row, 'profile_missing', isBoolean),
    changed: check(row, 'changed', isBoolean),
    records: toRecords(row.records),
    changes: row.changes === undefined ? undefined : toChangeRecords(row.changes),
  };
}

/** The fields that an editor writes, from an article or a kept copy of one. */
function toContent(row: Row): ArticleContent {
  return {
    headline: check(row, 'headline', isString),
    slug: check(row, 'slug', isString),
    standfirst: field(row, 'standfirst'),
    body: check(row, 'body', isString),
    language: choice(row, 'language', isLanguage),
    format: check(row, 'format', isFormat),
    sections: check(row, 'sections', isSections),
    coverageArea: choice(row, 'coverage_area', isCoverageArea),
    topic: field(row, 'topic'),
    contributorId: field(row, 'contributor_id'),
    origin: check(row, 'origin', isContentOrigin),
    pairedArticleId: field(row, 'paired_article_id'),
    leadImageUrl: field(row, 'lead_image_url'),
    leadImageAlt: field(row, 'lead_image_alt'),
    leadImageCredit: field(row, 'lead_image_credit'),
    // Not there until the database has been updated (commons NFR7).
    leadImageSourceUrl:
      row.lead_image_source_url == null ? '' : field(row, 'lead_image_source_url'),
  };
}

export function toEditorialArticle(value: unknown): EditorialArticle {
  const row = asRow(value, 'article');
  return {
    id: check(row, 'id', isString),
    revision: check(row, 'revision', isNumber),
    state: check(row, 'state', isState),
    hasChanges: check(row, 'has_changes', isBoolean),
    publishedAt: optional(row, 'published_at'),
    slugLocked: check(row, 'slug_locked', isBoolean),
    content: toContent(row),
    createdAt: check(row, 'created_at', isString),
    createdBy: optional(row, 'created_by'),
    savedAt: check(row, 'saved_at', isString),
    savedBy: optional(row, 'saved_by'),
    releasedAt: optional(row, 'released_at'),
    releasedBy: optional(row, 'released_by'),
    analysis: toPublishedAnalysis(row.analysis),
    draft: toWrittenDraft(row.draft),
    provenance: toProvenance(row.provenance),
    sourcesChanged: row.sources_changed === true,
    // Not there until the database has been updated, and not in the answers of save and publish.
    archived: row.archived === true,
    mayDelete: row.may_delete === true,
    submission: toSubmission(row.submission),
  };
}

/** The row that editorial_save reads. `slugProposed`: the address comes from the headline (FR3.4). */
export function toArticleRow(content: ArticleContent, slugProposed: boolean): Row {
  return {
    headline: content.headline,
    slug: content.slug,
    slug_proposed: slugProposed,
    standfirst: content.standfirst || null,
    body: content.body,
    language: content.language || null,
    format: content.format,
    sections: content.sections,
    coverage_area: content.coverageArea || null,
    topic: content.topic || null,
    contributor_id: content.contributorId || null,
    origin: content.origin,
    paired_article_id: content.pairedArticleId || null,
    lead_image_url: content.leadImageUrl || null,
    lead_image_alt: content.leadImageAlt || null,
    lead_image_credit: content.leadImageCredit || null,
    lead_image_source_url: content.leadImageSourceUrl || null,
  };
}

// Kept versions (US-0609) ---------------------------------------------------------------------------

/** The events that keep a copy of the text (versions FR1.1). */
const VERSION_ACTIONS = ['imported', 'published', 'scheduled', 'changes_published'] as const;
export type VersionAction = (typeof VERSION_ACTIONS)[number];
const isVersionAction = (value: unknown): value is VersionAction =>
  (VERSION_ACTIONS as readonly unknown[]).includes(value);

/** An article as it was when it was published, scheduled, updated or imported. */
export interface ArticleVersion {
  id: number;
  action: VersionAction;
  at: string;
  /** The publication time that the version was given. */
  publishAt?: string;
  /** Missing for an imported version, which nobody published in the tool (versions FR1.2). */
  actor?: string;
  content: ArticleContent;
}

/** When readers see that an article was first published and last updated (updates FR4.3). */
export type ArticleDates = Pick<Article, 'firstPublishedAt' | 'changedAt'>;

/** The answer is a list with one row, or none for an article that readers cannot see. */
export function toArticleDates(value: unknown): ArticleDates {
  if (!Array.isArray(value)) throw new InvalidAnswerError('dates');
  if (value.length === 0) return {};
  const row = asRow(value[0], 'dates');
  return {
    firstPublishedAt: optional(row, 'first_published_at'),
    changedAt: optional(row, 'changed_at'),
  };
}

export function toArticleVersions(value: unknown): ArticleVersion[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('versions');
  // An old copy lacks the fields that came later: they count as empty (versions FR2.5).
  const empty = toArticleRow(EMPTY_CONTENT, false);
  return value.map((item) => {
    const row = asRow(item, 'versions');
    return {
      id: check(row, 'id', isNumber),
      action: check(row, 'action', isVersionAction),
      at: check(row, 'at', isString),
      publishAt: optional(row, 'publish_at'),
      actor: optional(row, 'actor'),
      content: toContent({ ...empty, ...asRow(row.content, 'content') }),
    };
  });
}

/** The articles that can be the other side of the article with this id. */
export function choosablePairs(articles: ArticleListItem[], id: string): ArticleListItem[] {
  return articles.filter((item) => item.id !== id && item.state !== 'draft');
}

// Images from Wikimedia Commons (US-0614) ----------------------------------------------------------

/** One search result (commons FR1.2, FR1.4). Without author or licence it cannot be picked. */
export interface CommonsResult {
  title: string;
  thumbUrl: string;
  pageUrl: string;
  author?: string;
  licence?: string;
  available: boolean;
}

/** Why a search or a pick gave nothing (commons FR5). */
export type CommonsFailure =
  'busy' | 'not_found' | 'not_free' | 'not_allowed' | 'too_large' | 'not_stored';
const COMMONS_FAILURES: readonly string[] = [
  'busy',
  'not_found',
  'not_free',
  'not_allowed',
  'too_large',
  'not_stored',
];

/** Why there was no AI help (commons FR4.4). */
export type NoHelp = 'not_set_up' | 'budget' | 'ai_failed';
const NO_HELP: readonly string[] = ['not_set_up', 'budget', 'ai_failed'];
const isNoHelp = (value: unknown): value is NoHelp => NO_HELP.includes(value as string);

export type CommonsSearchOutcome =
  { outcome: 'found'; results: CommonsResult[]; next: number | null } | { outcome: CommonsFailure };

/**
 * A picked file, with its stored address, or a PNG in base64 that the tool draws again and stores
 * as an uploaded file (commons FR2.1).
 */
export type CommonsPick =
  | {
      outcome: 'picked';
      url?: string;
      png?: string;
      credit: string;
      sourceUrl: string;
      alt?: string;
      noHelp?: NoHelp;
    }
  | { outcome: CommonsFailure };

export type CommonsWords =
  { outcome: 'suggested'; words: string[] } | { outcome: 'no_help'; reason: NoHelp };

const startsWith =
  (prefix: string) =>
  (value: unknown): value is string =>
    typeof value === 'string' && value.startsWith(prefix);
const isUploadAddress = startsWith('https://upload.wikimedia.org/');
const isCommonsPage = startsWith('https://commons.wikimedia.org/');

function commonsFailure(row: Row): { outcome: CommonsFailure } {
  const outcome = check(row, 'outcome', isString);
  if (!COMMONS_FAILURES.includes(outcome)) throw new InvalidAnswerError('outcome');
  return { outcome: outcome as CommonsFailure };
}

export function toCommonsSearch(value: unknown): CommonsSearchOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome !== 'found') return commonsFailure(row);
  if (!Array.isArray(row.results)) throw new InvalidAnswerError('results');
  const next = row.next === null ? null : check(row, 'next', isNumber);
  return {
    outcome: 'found',
    next,
    results: row.results.map((item) => {
      const result = asRow(item, 'results');
      return {
        title: check(result, 'title', isString),
        thumbUrl: check(result, 'thumbUrl', isUploadAddress),
        pageUrl: check(result, 'pageUrl', isCommonsPage),
        author: optional(result, 'author'),
        licence: optional(result, 'licence'),
        available: check(result, 'available', isBoolean),
      };
    }),
  };
}

export function toCommonsPick(value: unknown): CommonsPick {
  const row = asRow(value, 'answer');
  if (row.outcome !== 'picked') return commonsFailure(row);
  const url = row.url == null ? undefined : check(row, 'url', startsWith('https://'));
  const png = row.png == null ? undefined : check(row, 'png', isString);
  if (!url === !png) throw new InvalidAnswerError('url');
  return {
    outcome: 'picked',
    url,
    png,
    credit: check(row, 'credit', isString),
    sourceUrl: check(row, 'sourceUrl', isCommonsPage),
    alt: optional(row, 'alt'),
    noHelp: row.noHelp == null ? undefined : check(row, 'noHelp', isNoHelp),
  };
}

export function toCommonsWords(value: unknown): CommonsWords {
  const row = asRow(value, 'answer');
  if (row.outcome === 'suggested')
    return { outcome: 'suggested', words: check(row, 'words', isStrings) };
  if (row.outcome === 'no_help')
    return { outcome: 'no_help', reason: check(row, 'reason', isNoHelp) };
  throw new InvalidAnswerError('outcome');
}

export function toArticleList(value: unknown): ArticleListItem[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('list');
  return value.map((item) => {
    const row = asRow(item, 'list');
    return {
      id: check(row, 'id', isString),
      slug: check(row, 'slug', isString),
      headline: check(row, 'headline', isString),
      language: choice(row, 'language', isLanguage) || undefined,
      format: check(row, 'format', isFormat),
      contributorName: optional(row, 'contributor_name'),
      state: check(row, 'state', isState),
      hasChanges: check(row, 'has_changes', isBoolean),
      publishedAt: optional(row, 'published_at'),
      changedAt: check(row, 'changed_at', isString),
      // Not there until the database has been updated. The list must work without them.
      flagged: row.flagged === true,
      writtenWithAi: row.written_with_ai === true,
      archived: row.archived === true,
      contributorState: contributorStateIn(row),
    };
  });
}

function toContributor(value: unknown): EditorialContributor {
  const row = asRow(value, 'contributor');
  return {
    id: check(row, 'id', isString),
    slug: check(row, 'slug', isString),
    updatedAt: check(row, 'updated_at', isString),
    name: check(row, 'name', isString),
    role: check(row, 'role', isString),
    language: check(row, 'language', isLanguage),
    bio: check(row, 'bio', isString),
    topics: check(row, 'topics', isStrings),
    portraitUrl: field(row, 'portrait_url'),
    portraitAlt: field(row, 'portrait_alt'),
    // Not there until the database has been updated.
    hidden: row.hidden === true,
    belongsTo: row.belongs_to == null ? undefined : check(row, 'belongs_to', isString),
    free: row.free === true,
  };
}

export function toContributors(value: unknown): EditorialContributor[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('contributors');
  return value.map(toContributor);
}

/** The row that editorial_save_contributor reads. The address is only used for a new one (FR8.3). */
export function toContributorRow(content: ContributorContent, slug: string): Row {
  return {
    slug,
    name: content.name,
    role: content.role,
    language: content.language || null,
    bio: content.bio,
    topics: content.topics,
    portrait_url: content.portraitUrl || null,
    portrait_alt: content.portraitAlt || null,
  };
}

export function toProblems(value: unknown): Problem[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('problems');
  return value.map((item) => {
    const row = asRow(item, 'problems');
    return {
      field: check(row, 'field', isString),
      reason: check(row, 'reason', isString),
      detail: optional(row, 'detail'),
    };
  });
}

/**
 * Reads the answer to a change. `success` is the outcome that carries the stored row; `plain` are
 * the outcomes that say everything by their name.
 */
export function readOutcome<Success, Plain extends string>(
  value: unknown,
  success: (row: Row) => Success | undefined,
  plain: readonly Plain[],
): Success | { outcome: 'problems'; problems: Problem[] } | Conflict | { outcome: Plain } {
  const row = asRow(value, 'answer');
  const outcome = check(row, 'outcome', isString);
  const result = success(row);
  if (result) return result;
  if (outcome === 'problems') return { outcome, problems: toProblems(row.problems) };
  if (outcome === 'conflict') {
    return {
      outcome,
      changedAt: check(row, 'changed_at', isString),
      changedBy: optional(row, 'changed_by'),
      record: recordIn(row),
    };
  }
  const known = plain.find((name) => name === outcome);
  if (!known) throw new InvalidAnswerError('outcome');
  return { outcome: known };
}

/** `article`: only how it came about and its sources are new, never what is written. */
export type ReviewOutcome =
  { outcome: 'done'; article: EditorialArticle } | { outcome: 'not_found' | 'new_version' };

export function toReviewOutcome(value: unknown): ReviewOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'done') return { outcome: 'done', article: toEditorialArticle(row.article) };
  if (row.outcome === 'not_found' || row.outcome === 'new_version') return { outcome: row.outcome };
  throw new InvalidAnswerError('outcome');
}

const toStateChanged = (row: Row): StateChanged | undefined =>
  row.outcome === 'state_changed'
    ? {
        outcome: 'state_changed',
        record: recordIn(row),
        contributorState: contributorStateIn(row),
      }
    : undefined;

export function toSaveOutcome(value: unknown): SaveOutcome {
  return readOutcome(
    value,
    (row): SaveOutcome | undefined =>
      row.outcome === 'saved'
        ? { outcome: 'saved', article: toEditorialArticle(row.article) }
        : toStateChanged(row),
    ['slug_taken', 'slug_locked', 'origin_protected', 'not_found'] as const,
  );
}

export function toPublishOutcome(value: unknown): PublishOutcome {
  return readOutcome(
    value,
    (row): PublishOutcome | undefined =>
      row.outcome === 'done'
        ? {
            outcome: 'done',
            article: toEditorialArticle(row.article),
            wasPublic: row.was_public === true,
          }
        : toStateChanged(row),
    ['time_passed', 'time_invalid', 'not_found'] as const,
  );
}

export function toDecisionOutcome(value: unknown): DecisionOutcome {
  const result = readOutcome(value, toStateChanged, [
    'done',
    'comment_missing',
    'not_found',
  ] as const);
  if (result.outcome === 'problems') throw new InvalidAnswerError('outcome');
  return result;
}

/** The answer to archive and restore (archive FR1, FR2.3). */
export type ArchiveOutcome =
  | { outcome: 'done'; article: EditorialArticle }
  | Conflict
  | StateChanged
  | { outcome: 'not_found' | 'already_archived' | 'not_archived' };

/** What editorial_delete answers: `images` are the files that the tool is to remove (archive FR4.6). */
export type DeleteAnswer =
  | { outcome: 'done'; images: string[] }
  | Conflict
  | StateChanged
  | { outcome: 'not_found' | 'not_archived' | 'not_allowed' };

/** The outcome of a permanent delete. `imagesLeft`: some files could not be removed (archive NFR2). */
export type DeleteOutcome =
  { outcome: 'done'; imagesLeft: boolean } | Exclude<DeleteAnswer, { outcome: 'done' }>;

export function toArchiveOutcome(value: unknown): ArchiveOutcome {
  const result = readOutcome(
    value,
    (row) =>
      row.outcome === 'done'
        ? { outcome: 'done' as const, article: toEditorialArticle(row.article) }
        : toStateChanged(row),
    ['not_found', 'already_archived', 'not_archived'] as const,
  );
  if (result.outcome === 'problems') throw new InvalidAnswerError('outcome');
  return result;
}

export function toDeleteAnswer(value: unknown): DeleteAnswer {
  const result = readOutcome(
    value,
    (row) =>
      row.outcome === 'done'
        ? { outcome: 'done' as const, images: check(row, 'images', isStrings) }
        : toStateChanged(row),
    ['not_found', 'not_archived', 'not_allowed'] as const,
  );
  if (result.outcome === 'problems') throw new InvalidAnswerError('outcome');
  return result;
}

export function toContributorOutcome(value: unknown): ContributorOutcome {
  return readOutcome(
    value,
    (row) =>
      row.outcome === 'saved'
        ? { outcome: 'saved' as const, contributor: toContributor(row.contributor) }
        : undefined,
    ['not_found', 'has_texts'] as const,
  );
}

const CONNECTED = ['done', 'profile_taken', 'has_texts', 'not_found'] as const;
/** What came of connecting a contributor to a profile that exists. */
export type ConnectOutcome = (typeof CONNECTED)[number];
const isConnected = (value: unknown): value is ConnectOutcome =>
  (CONNECTED as readonly unknown[]).includes(value);
export const toConnectOutcome = (value: unknown): ConnectOutcome =>
  check(asRow(value, 'answer'), 'outcome', isConnected);

// Language versions (US-0103) ----------------------------------------------------------------------

/** The link between a translation and its original, seen from one of them (translations FR1.3). */
export interface TranslationLink {
  /** What the article that was asked about is. */
  role: 'translation' | 'original';
  other: {
    id: string;
    headline: string;
    language?: Language;
    state: ArticleState;
    archived: boolean;
  };
  mark: TranslationMark;
  markedAt: string;
  markedBy?: string;
  /** The headline, standfirst or text is another one than when the mark was set (translations FR2.3). */
  translationChanged: boolean;
  originalChanged: boolean;
}

export interface TranslationOverview {
  link?: TranslationLink;
  /** The articles that this one can be a translation of. Empty when it has a link (translations FR1.2). */
  originals: { id: string; headline: string; state: ArticleState }[];
}

const TRANSLATION_REFUSALS = [
  'not_found',
  'archived',
  'same_language',
  'origin_protected',
  'already_linked',
] as const;

export type TranslationOutcome =
  | { outcome: 'done'; overview: TranslationOverview }
  | { outcome: (typeof TRANSLATION_REFUSALS)[number] };

const isRole = (value: unknown): value is TranslationLink['role'] =>
  value === 'translation' || value === 'original';

function toTranslationLink(value: unknown): TranslationLink | undefined {
  if (value === null) return undefined;
  const row = asRow(value, 'translation');
  const other = asRow(row.other, 'other');
  return {
    role: check(row, 'role', isRole),
    other: {
      id: check(other, 'id', isString),
      headline: check(other, 'headline', isString),
      language: choice(other, 'language', isLanguage) || undefined,
      state: check(other, 'state', isState),
      archived: check(other, 'archived', isBoolean),
    },
    mark: check(row, 'mark', isTranslationMark),
    markedAt: check(row, 'marked_at', isString),
    markedBy: optional(row, 'marked_by'),
    translationChanged: check(row, 'translation_changed', isBoolean),
    originalChanged: check(row, 'original_changed', isBoolean),
  };
}

export function toTranslationOutcome(value: unknown): TranslationOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome !== 'done') {
    const refusal = TRANSLATION_REFUSALS.find((name) => name === row.outcome);
    if (!refusal) throw new InvalidAnswerError('outcome');
    return { outcome: refusal };
  }
  if (!Array.isArray(row.originals)) throw new InvalidAnswerError('originals');
  return {
    outcome: 'done',
    overview: {
      link: toTranslationLink(row.translation),
      originals: row.originals.map((item) => {
        const original = asRow(item, 'originals');
        return {
          id: check(original, 'id', isString),
          headline: check(original, 'headline', isString),
          state: check(original, 'state', isState),
        };
      }),
    },
  };
}

/** Only for an article that the page has already loaded, so "not_found" is not expected. */
export function toTranslationOverview(value: unknown): TranslationOverview {
  const result = toTranslationOutcome(value);
  if (result.outcome !== 'done') throw new InvalidAnswerError('outcome');
  return result.overview;
}

/** Whether readers can clap for an article (US-0311 FR4.2). */
export interface ClapsSetting {
  on: boolean;
  /** Who turned claps off and when. */
  turnedOff?: { by: string; at: string };
  /** The setting covers another language version too. */
  otherVersion: boolean;
}

/** Only for an article that the page has open, so that it is missing or archived is not expected. */
export function toClapsSetting(value: unknown): ClapsSetting {
  const row = asRow(value, 'claps');
  if (row.outcome !== 'done') throw new InvalidAnswerError('outcome');
  const on = check(row, 'on', isBoolean);
  return {
    on,
    turnedOff: on
      ? undefined
      : { by: check(row, 'turned_off_by', isString), at: check(row, 'turned_off_at', isString) },
    otherVersion: check(row, 'other_version', isBoolean),
  };
}

/** Whether two versions of the fields are the same. Used for "Unsaved changes" (FR3.6). */
export function sameContent(a: ArticleContent, b: ArticleContent): boolean {
  return (Object.keys(EMPTY_CONTENT) as (keyof ArticleContent)[]).every((key) =>
    key === 'sections'
      ? [...a.sections].sort().join() === [...b.sections].sort().join()
      : a[key] === b[key],
  );
}
