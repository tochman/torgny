// Reports of errors and complaints, and the corrections that readers get (US-0607), as the editor tool
// shows and changes them, and the checks of what the database answers. Ids such as "corrections FR2.1" are
// those of that work's requirements.
import { InvalidAnswerError, asRow, check, isBoolean, isString, optional } from './model';

/** What came of a report (corrections FR2.2). */
export const REPORT_OUTCOMES = ['corrected', 'no_error', 'other'] as const;
export type ReportOutcome = (typeof REPORT_OUTCOMES)[number];

const DECISIONS = [...REPORT_OUTCOMES, 'reopened'] as const;
export type ReportDecisionOutcome = (typeof DECISIONS)[number];

/** The article that a report or a correction is about. A deleted one is kept by name (corrections FR5.3). */
export interface CorrectedArticle {
  id: string;
  headline: string;
  slug: string;
  deleted: boolean;
}

/** Each time a report was closed, or opened again. It is never changed (corrections FR2.4). */
export interface ReportDecision {
  outcome: ReportDecisionOutcome;
  note?: string;
  actor: string;
  at: string;
}

export interface ArticleReport {
  id: string;
  article: CorrectedArticle;
  summary: string;
  /** A day, such as "2026-12-23". */
  receivedOn: string;
  createdBy: string;
  createdAt: string;
  open: boolean;
  /** The latest first. */
  decisions: ReportDecision[];
}

export interface ArticleCorrection {
  id: string;
  article: CorrectedArticle;
  /** The report that led to it (corrections FR3.6). */
  reportId?: string;
  whatChanged: string;
  why: string;
  publishedBy: string;
  publishedAt: string;
  /** Readers no longer see it (corrections FR3.5). */
  withdrawn?: { by: string; at: string; note: string };
}

/** Both newest first. */
export interface CorrectionsOverview {
  reports: ArticleReport[];
  corrections: ArticleCorrection[];
}

const REFUSALS = [
  'not_found',
  'already_closed',
  'already_open',
  'not_published',
  'already_withdrawn',
] as const;

/** `overview`: how it is for the article after the change. */
export type CorrectionsOutcome =
  { outcome: 'done'; overview: CorrectionsOverview } | { outcome: (typeof REFUSALS)[number] };

const isDecision = (value: unknown): value is ReportDecisionOutcome =>
  (DECISIONS as readonly unknown[]).includes(value);

function rows<T>(value: unknown, field: string, map: (row: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError(field);
  return value.map((item) => map(asRow(item, field)));
}

function toArticle(value: unknown): CorrectedArticle {
  const row = asRow(value, 'article');
  return {
    id: check(row, 'id', isString),
    headline: check(row, 'headline', isString),
    slug: check(row, 'slug', isString),
    deleted: check(row, 'deleted', isBoolean),
  };
}

const toReport = (row: Record<string, unknown>): ArticleReport => ({
  id: check(row, 'id', isString),
  article: toArticle(row.article),
  summary: check(row, 'summary', isString),
  receivedOn: check(row, 'received_on', isString),
  createdBy: check(row, 'created_by', isString),
  createdAt: check(row, 'created_at', isString),
  open: check(row, 'open', isBoolean),
  decisions: rows(row.decisions, 'decisions', (item) => ({
    outcome: check(item, 'outcome', isDecision),
    note: optional(item, 'note'),
    actor: check(item, 'actor', isString),
    at: check(item, 'at', isString),
  })),
});

const toCorrection = (row: Record<string, unknown>): ArticleCorrection => ({
  id: check(row, 'id', isString),
  article: toArticle(row.article),
  reportId: optional(row, 'report_id'),
  whatChanged: check(row, 'what_changed', isString),
  why: check(row, 'why', isString),
  publishedBy: check(row, 'published_by', isString),
  publishedAt: check(row, 'published_at', isString),
  withdrawn: optional(row, 'withdrawn_at')
    ? {
        at: check(row, 'withdrawn_at', isString),
        by: check(row, 'withdrawn_by', isString),
        note: check(row, 'withdrawal_note', isString),
      }
    : undefined,
});

export function toCorrectionsOverview(value: unknown): CorrectionsOverview {
  const row = asRow(value, 'corrections');
  return {
    reports: rows(row.reports, 'reports', toReport),
    corrections: rows(row.corrections, 'corrections', toCorrection),
  };
}

export function toCorrectionsOutcome(value: unknown): CorrectionsOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'done') return { outcome: 'done', overview: toCorrectionsOverview(row) };
  const refusal = REFUSALS.find((name) => name === row.outcome);
  if (!refusal) throw new InvalidAnswerError('outcome');
  return { outcome: refusal };
}
