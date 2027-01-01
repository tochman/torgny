// A contributor's change to a text that is published (US-0211), as its writer and the editors see it, with checks of
// the database's answers.
import { type Language, isLanguage } from '../domain/article';
import {
  CHANGE_STATES,
  type ChangeState,
  type OwnText,
  type TextContent,
  isOneOf,
  toOwnText,
  toTextProblems,
  words,
} from './contributorModel';
import {
  type ArticleContent,
  type ChangeRecord,
  EMPTY_CONTENT,
  InvalidAnswerError,
  type Problem,
  type Row,
  asRow,
  check,
  isBoolean,
  isChangeKind,
  isNumber,
  isString,
  optional,
  toChangeRecord,
  toChangeRecords,
  toProblems,
} from './model';

/** What a change can alter (FR1.2). The address, the language and everything else stay as they are. */
export type ChangeContent = Pick<
  TextContent,
  'headline' | 'standfirst' | 'body' | 'leadImageUrl' | 'leadImageAlt' | 'leadImageCredit'
>;
/** With what is changed and why, which only the editors read (FR2.1). */
export type WrittenChange = ChangeContent & { explanation: string };

const toChangeContent = (row: Row): ChangeContent => ({
  headline: words(row, 'headline'),
  standfirst: words(row, 'standfirst'),
  body: words(row, 'body'),
  leadImageUrl: words(row, 'lead_image_url'),
  leadImageAlt: words(row, 'lead_image_alt'),
  leadImageCredit: words(row, 'lead_image_credit'),
});

/** What is said about a picture counts only with the picture, as in the database. */
const tidy = (content: ChangeContent & { explanation?: string }): string => {
  const { headline, standfirst, body, leadImageUrl, leadImageAlt, leadImageCredit } = content;
  const about = leadImageUrl ? [leadImageAlt, leadImageCredit] : [];
  return JSON.stringify([
    ...[headline, standfirst, leadImageUrl, ...about].map((part) => part.trim()),
    body.replace(/\r\n?/g, '\n'),
    content.explanation?.replace(/\r\n?/g, '\n').trim(),
  ]);
};
/** Whether two changes are the same once the database has tidied them. The explanation counts if both have one. */
export const sameChange = <T extends ChangeContent>(a: T, b: T): boolean => tidy(a) === tidy(b);

export const toChangeRow = (content: ChangeContent & { explanation?: string }): Row => ({
  headline: content.headline,
  standfirst: content.standfirst,
  body: content.body,
  lead_image_url: content.leadImageUrl,
  lead_image_alt: content.leadImageAlt,
  lead_image_credit: content.leadImageCredit,
  ...(content.explanation !== undefined && { explanation: content.explanation }),
});

/** As an article, for the preview and the comparison, which show articles. */
export const asArticle = (content: ChangeContent, language: Language | ''): ArticleContent => ({
  ...EMPTY_CONTENT,
  language,
  origin: 'contributor',
  format: 'column',
  headline: content.headline,
  standfirst: content.standfirst,
  body: content.body,
  leadImageUrl: content.leadImageUrl,
  leadImageAlt: content.leadImageAlt,
  leadImageCredit: content.leadImageCredit,
});

/** What readers see now. */
export interface SeenText {
  language: Language;
  articleAddress: string;
  /** When an editor last published a change of their own in it. */
  changedByEditorsAt?: string;
  content: ChangeContent;
}

const toSeenText = (value: unknown): SeenText => {
  const row = asRow(value, 'published');
  return {
    language: check(row, 'language', isLanguage),
    articleAddress: check(row, 'article_address', isString),
    changedByEditorsAt: optional(row, 'changed_by_editors_at'),
    content: toChangeContent(asRow(row.content, 'content')),
  };
};

export interface TextChange {
  state: ChangeState;
  revision: number;
  savedAt: string;
  /** The published text is not the one that the change was started from (FR4.2). */
  publishedChanged: boolean;
  /** An editor's words came with the change when it last came back. */
  changedByEditor: boolean;
  content: WrittenChange;
}

const toTextChange = (value: unknown): TextChange => {
  const row = asRow(value, 'change');
  return {
    state: check(row, 'state', isOneOf(CHANGE_STATES)),
    revision: check(row, 'revision', isNumber),
    savedAt: check(row, 'saved_at', isString),
    publishedChanged: check(row, 'published_changed', isBoolean),
    changedByEditor: check(row, 'changed_by_editor', isBoolean),
    content: {
      ...toChangeContent(asRow(row.content, 'content')),
      explanation: words(row, 'explanation'),
    },
  };
};

/** Everything that the writer's page shows. */
export interface OwnChange {
  text: OwnText;
  /** Null when the text is not public, and there is then nothing to change. */
  published: SeenText | null;
  /** Null until it has been saved. */
  change: TextChange | null;
  /** What has happened to changes of this text, the oldest first. Never which editor it was. */
  records: Pick<ChangeRecord, 'kind' | 'at' | 'comment'>[];
}

const toOwnChange = (row: Row): OwnChange => {
  if (!Array.isArray(row.records)) throw new InvalidAnswerError('records');
  return {
    text: toOwnText(row.text),
    published: row.published == null ? null : toSeenText(row.published),
    change: row.change == null ? null : toTextChange(row.change),
    records: row.records.map((item) => {
      const record = asRow(item, 'records');
      return {
        kind: check(record, 'kind', isChangeKind),
        at: check(record, 'at', isString),
        comment: optional(record, 'comment'),
      };
    }),
  };
};

const WITH_PAGE = ['done', 'saved', 'submitted', 'taken_back', 'state_changed'] as const;
const PLAIN = ['unchanged', 'deleted', 'terms_required', 'not_found'] as const;
/**
 * The answer to everything that the writer can do. state_changed: the text is not public, or the change waits or is
 * gone. unchanged: it is the same as what readers see, so there is nothing to submit (FR2.2).
 */
export type ChangeOutcome =
  | { outcome: (typeof WITH_PAGE)[number]; page: OwnChange }
  | { outcome: 'problems'; problems: Problem[] }
  | { outcome: 'conflict'; changedAt: string }
  | { outcome: (typeof PLAIN)[number] };

export function toChangeOutcome(value: unknown): ChangeOutcome {
  const row = asRow(value, 'answer');
  const { outcome } = row;
  if (isOneOf(WITH_PAGE)(outcome)) return { outcome, page: toOwnChange(row) };
  if (outcome === 'problems') return { outcome, problems: toTextProblems(row.problems) };
  if (outcome === 'conflict') return { outcome, changedAt: check(row, 'changed_at', isString) };
  return { outcome: check(row, 'outcome', isOneOf(PLAIN)) };
}

/** A change that waits for a decision, with everything that the editors' page shows (FR3.2). */
export interface WaitingChange {
  /** Empty when the person's data is erased and there is no profile. */
  contributorName: string;
  submittedAt: string;
  /** The article that is shown beside it, which a decision says so that nobody decides about another one. */
  articleRevision: number;
  /** Editors have saved something in the article that is not published (FR4.3). */
  hasChanges: boolean;
  published: SeenText;
  change: TextChange;
  /** The oldest first. */
  records: ChangeRecord[];
}

const toWaitingChange = (row: Row): WaitingChange => ({
  contributorName: words(row, 'contributor_name'),
  submittedAt: check(row, 'submitted_at', isString),
  articleRevision: check(row, 'article_revision', isNumber),
  hasChanges: check(row, 'has_changes', isBoolean),
  published: toSeenText(row.published),
  change: toTextChange(row.change),
  records: toChangeRecords(row.records),
});

const DECIDED = [
  'done',
  'no_answer',
  'comment_missing',
  'has_changes',
  'unchanged',
  'not_found',
] as const;
/** The answer to everything that an editor can do. state_changed: it does not wait any more, and why. */
export type ReviewOutcome =
  | { outcome: 'waiting'; waiting: WaitingChange }
  | { outcome: 'state_changed'; contributorName: string; record: ChangeRecord }
  | { outcome: 'problems'; problems: Problem[] }
  | { outcome: 'conflict'; changedAt: string }
  | { outcome: (typeof DECIDED)[number] };

export function toReviewOutcome(value: unknown): ReviewOutcome {
  const row = asRow(value, 'answer');
  const { outcome } = row;
  // Both opening and saving answer with the change as it is now.
  if ((outcome === 'done' || outcome === 'saved') && row.change !== undefined) {
    return { outcome: 'waiting', waiting: toWaitingChange(row) };
  }
  if (outcome === 'state_changed') {
    return {
      outcome,
      contributorName: words(row, 'contributor_name'),
      record: toChangeRecord(row.record),
    };
  }
  if (outcome === 'problems') return { outcome, problems: toProblems(row.problems) };
  if (outcome === 'conflict') return { outcome, changedAt: check(row, 'changed_at', isString) };
  return { outcome: check(row, 'outcome', isOneOf(DECIDED)) };
}
