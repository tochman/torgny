// Received analyses as the tool shows them (US-0701, US-0710), and the checks of what the database
// answers. What the source did not give is null and is never filled in (FR3.2). The content itself
// was checked when it was received (supabase/functions/_shared/feedFormat.ts).
import type { Language } from '../domain/article';
import {
  type ArticleState,
  InvalidAnswerError,
  type Row,
  asRow,
  check,
  isBoolean,
  isState,
  isString,
  optional,
} from './model';

/** Corrected: the source has published a later version than the first one received (FR4.2). */
export const ANALYSIS_STATUSES = ['new', 'corrected', 'withdrawn'] as const;
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

export type InLanguages<T> = Record<Language, T | null>;

/** What the list, the reading page and an article's panel all show. */
export interface AnalysisSummary {
  id: string;
  /** The source's own id. */
  externalId: string;
  sourceName: string;
  /** The source's own name for the kind of analysis, such as "interpellations". */
  type: string;
  title: InLanguages<string>;
  publishedOn: string;
  receivedAt: string;
  status: AnalysisStatus;
  withdrawnAt?: string;
}

/** Where analyses come from, and how the last read of its index went (FR4.5). */
export interface AnalysisSource {
  id: string;
  name: string;
  readAt?: string;
  failedAt?: string;
  failure?: string;
  failureDetail?: string;
}

/** An analysis that could not be fetched (FR4.4). */
export interface FetchFailure {
  sourceName: string;
  externalId: string;
  reason: string;
  detail?: string;
  failedAt: string;
}

export interface AnalysesOverview {
  sources: AnalysisSource[];
  analyses: AnalysisSummary[];
  failures: FetchFailure[];
}

export interface AnalysisLanguage {
  title: string;
  summary: string | null;
  pageUrl: string;
  body: string | null;
}

export const CONFIDENCES = ['high', 'medium', 'low'] as const;
export type Confidence = (typeof CONFIDENCES)[number];

export interface Finding {
  statement: string;
  confidence: Confidence;
  evidence: { source: string; excerpt: string | null; url: string | null }[];
}

export interface Specialist {
  role: string;
  summary: string | null;
  confidence: Confidence;
  findings: Finding[];
  openQuestions: string[];
}

export interface AnalysisChange {
  on: string;
  kind: 'corrected' | 'withdrawn';
  reason: string;
}

/** An article that builds on an analysis (FR6.2). */
export interface LinkedArticle {
  id: string;
  headline: string;
  state: ArticleState;
  flagged: boolean;
}

/** One analysis to read (FR5.1). */
export interface Analysis extends AnalysisSummary {
  version: string;
  changedOn: string;
  covers: { start: string; end: string } | null;
  languages: InLanguages<AnalysisLanguage>;
  documents: { id: string; title: string | null; url: string | null }[];
  /** Null: the source has not given any. */
  specialists: Specialist[] | null;
  /** Corrections and a withdrawal, the oldest first. */
  changes: AnalysisChange[];
  articles: LinkedArticle[];
}

/** An analysis that an article builds on (FR6). */
export interface LinkedAnalysis extends AnalysisSummary {
  linkedAt: string;
  linkedBy?: string;
  handledAt?: string;
  handledBy?: string;
  /** Withdrawn, and nobody has handled that (FR6.3). */
  flagged: boolean;
}

export type LinkOutcome =
  { outcome: 'done'; analyses: LinkedAnalysis[] } | { outcome: 'not_found' };

/** The title in the language that was asked for, or else in the other one. */
export function titleIn(
  title: InLanguages<string>,
  wanted: Language,
): { text: string; language: Language } {
  const language = title[wanted] ? wanted : other(wanted);
  return { text: title[language] ?? '', language };
}

export const other = (language: Language): Language => (language === 'sv' ? 'en' : 'sv');

// Reading the answers ---------------------------------------------------------------------

const isOneOf =
  <T extends string>(values: readonly T[]) =>
  (value: unknown): value is T =>
    (values as readonly unknown[]).includes(value);
const isStatus = isOneOf(ANALYSIS_STATUSES);
const isConfidence = isOneOf(CONFIDENCES);
const isKind = isOneOf(['corrected', 'withdrawn'] as const);

const orNull = (row: Row, name: string): string | null => optional(row, name) ?? null;

function rows<T>(value: unknown, field: string, read: (row: Row) => T): T[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError(field);
  return value.map((item) => read(asRow(item, field)));
}

function toSummary(row: Row): AnalysisSummary {
  return {
    id: check(row, 'id', isString),
    externalId: check(row, 'external_id', isString),
    sourceName: check(row, 'source_name', isString),
    type: check(row, 'type', isString),
    title: { sv: orNull(row, 'title_sv'), en: orNull(row, 'title_en') },
    publishedOn: check(row, 'published_on', isString),
    receivedAt: check(row, 'received_at', isString),
    status: check(row, 'status', isStatus),
    withdrawnAt: optional(row, 'withdrawn_at'),
  };
}

export function toAnalysesOverview(value: unknown): AnalysesOverview {
  const row = asRow(value, 'analyses');
  return {
    sources: rows(row.sources, 'sources', (source) => ({
      id: check(source, 'id', isString),
      name: check(source, 'name', isString),
      readAt: optional(source, 'read_at'),
      failedAt: optional(source, 'failed_at'),
      failure: optional(source, 'failure'),
      failureDetail: optional(source, 'failure_detail'),
    })),
    analyses: rows(row.analyses, 'analyses', toSummary),
    failures: rows(row.failures, 'failures', (failure) => ({
      sourceName: check(failure, 'source_name', isString),
      externalId: check(failure, 'external_id', isString),
      reason: check(failure, 'reason', isString),
      detail: optional(failure, 'detail'),
      failedAt: check(failure, 'failed_at', isString),
    })),
  };
}

function toLanguage(value: unknown): AnalysisLanguage | null {
  if (value === null) return null;
  const row = asRow(value, 'languages');
  return {
    title: check(row, 'title', isString),
    summary: orNull(row, 'summary'),
    pageUrl: check(row, 'pageUrl', isString),
    body: orNull(row, 'body'),
  };
}

function toSpecialists(value: unknown): Specialist[] | null {
  const evidence = asRow(value, 'evidence');
  if (evidence.status !== 'available') return null;
  return rows(evidence.specialists, 'specialists', (row) => ({
    role: check(row, 'role', isString),
    summary: orNull(row, 'summary'),
    confidence: check(row, 'confidence', isConfidence),
    findings: rows(row.findings, 'findings', (finding) => ({
      statement: check(finding, 'statement', isString),
      confidence: check(finding, 'confidence', isConfidence),
      evidence: rows(finding.evidence, 'evidence', (item) => ({
        source: check(item, 'source', isString),
        excerpt: orNull(item, 'excerpt'),
        url: orNull(item, 'url'),
      })),
    })),
    openQuestions: check(
      row,
      'openQuestions',
      (item): item is string[] => Array.isArray(item) && item.every(isString),
    ),
  }));
}

export function toAnalysis(value: unknown): Analysis {
  const row = asRow(value, 'analysis');
  const content = asRow(row.content, 'content');
  const languages = asRow(content.languages, 'languages');
  const covers = content.covers === null ? null : asRow(content.covers, 'covers');
  return {
    ...toSummary(row),
    version: check(row, 'version', isString),
    changedOn: check(content, 'changedOn', isString),
    covers: covers && {
      start: check(covers, 'start', isString),
      end: check(covers, 'end', isString),
    },
    languages: { sv: toLanguage(languages.sv), en: toLanguage(languages.en) },
    documents: rows(content.documents, 'documents', (document) => ({
      id: check(document, 'id', isString),
      title: orNull(document, 'title'),
      url: orNull(document, 'url'),
    })),
    specialists: toSpecialists(content.evidence),
    changes: rows(row.changes, 'changes', (change) => ({
      on: check(change, 'on', isString),
      kind: check(change, 'kind', isKind),
      reason: check(change, 'reason', isString),
    })),
    articles: rows(row.articles, 'articles', (article) => ({
      id: check(article, 'id', isString),
      headline: check(article, 'headline', isString),
      state: check(article, 'state', isState),
      flagged: check(article, 'flagged', isBoolean),
    })),
  };
}

export function toLinkedAnalyses(value: unknown): LinkedAnalysis[] {
  return rows(value, 'analyses', (row) => ({
    ...toSummary(row),
    linkedAt: check(row, 'linked_at', isString),
    linkedBy: optional(row, 'linked_by'),
    handledAt: optional(row, 'handled_at'),
    handledBy: optional(row, 'handled_by'),
    flagged: check(row, 'flagged', isBoolean),
  }));
}

export function toLinkOutcome(value: unknown): LinkOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'done') return { outcome: 'done', analyses: toLinkedAnalyses(row.analyses) };
  if (row.outcome === 'not_found') return { outcome: 'not_found' };
  throw new InvalidAnswerError('outcome');
}
