// What contributors write, and what editors see of it and of who has access (US-0201), with checks of the
// database's answers. Snake case in the database, camel case here.
import { LANGUAGES, type Language, SECTIONS, type Section, isLanguage } from '../domain/article';
import {
  type ChangeRecord,
  type ContributorState,
  type EditorialArticle,
  InvalidAnswerError,
  type Problem,
  type ReviewRecord,
  type Row,
  asRow,
  check,
  contributorStateIn,
  isBoolean,
  isNumber,
  isRecordKind,
  isString,
  optional,
  toChangeRecords,
  toEditorialArticle,
  toProblems,
  toRecords,
} from './model';

export const isOneOf =
  <T extends string>(allowed: readonly T[]) =>
  (value: unknown): value is T =>
    (allowed as readonly unknown[]).includes(value);

/** One of the allowed words, or nothing: null in the database is an empty choice in a form. */
const choice = <T extends string>(row: Row, name: string, allowed: readonly T[]): T | '' =>
  row[name] === null ? '' : check(row, name, isOneOf(allowed));
export const words = (row: Row, name: string): string => optional(row, name) ?? '';

/** The terms that somebody has to accept before writing (entry BR1.2). */
export interface TermsToAccept {
  /** Must be the version that the page shows, or the person would accept something else (entry BR1.3). */
  version: string;
  /** Whether the person has never accepted any. */
  first: boolean;
}

/** What readers see as the writer. All but the name is missing while the profile is hidden (pictures NFR4.17). */
export interface Byline {
  name: string;
  slug?: string;
  role?: string;
  portraitUrl?: string;
  portraitAlt?: string;
}

function toByline(value: unknown): Byline {
  const row = asRow(value, 'byline');
  return {
    name: check(row, 'name', isString),
    slug: optional(row, 'slug'),
    role: optional(row, 'role'),
    portraitUrl: optional(row, 'portrait_url'),
    portraitAlt: optional(row, 'portrait_alt'),
  };
}

/** Who is signed in: the database says it at every start of the tool (writing BR3.1). */
export type Person =
  | { role: 'editor'; name: string }
  | {
      role: 'contributor';
      name: string;
      contributorId: string;
      /** The language that the person was invited in. */
      language: Language;
      byline: Byline;
      /** Null when there is nothing to accept. */
      terms: TermsToAccept | null;
    }
  | { role: 'none' };

function toTerms(value: unknown): TermsToAccept | null {
  if (value === undefined || value === null) return null;
  const row = asRow(value, 'terms');
  if (!check(row, 'must_accept', isBoolean)) return null;
  return { version: check(row, 'version', isString), first: check(row, 'first', isBoolean) };
}

export function toPerson(value: unknown): Person {
  const row = asRow(value, 'person');
  switch (row.role) {
    case 'editor':
      return { role: 'editor', name: check(row, 'name', isString) };
    case 'contributor':
      return {
        role: 'contributor',
        name: check(row, 'name', isString),
        contributorId: check(row, 'contributor_id', isString),
        language: check(row, 'language', isLanguage),
        byline: toByline(row.byline),
        terms: toTerms(row.terms),
      };
    case 'none':
      return { role: 'none' };
    default:
      throw new InvalidAnswerError('role');
  }
}

/** newer_version: the version that was shown is not the one that applies any more (entry BR1.3). */
export type AcceptOutcome = 'accepted' | 'newer_version';
export const toAcceptOutcome = (value: unknown): AcceptOutcome =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(['accepted', 'newer_version'] as const));

/** The formats and sections that a contributor may suggest. The other formats are the editors' own. */
export const SUGGESTED_FORMATS = ['analysis', 'column', 'explainer', 'interview'] as const;
export type SuggestedFormat = (typeof SUGGESTED_FORMATS)[number];

export interface TextContent {
  /** Never chosen in advance, whatever language the tool is shown in (writing BR4.10). */
  language: Language | '';
  headline: string;
  standfirst: string;
  body: string;
  suggestedFormat: SuggestedFormat | '';
  suggestedSection: Section | '';
  leadImageUrl: string;
  leadImageAlt: string;
  leadImageCredit: string;
}

export const EMPTY_TEXT: TextContent = {
  language: '',
  headline: '',
  standfirst: '',
  body: '',
  suggestedFormat: '',
  suggestedSection: '',
  leadImageUrl: '',
  leadImageAlt: '',
  leadImageCredit: '',
};

/** draft, returned: the contributor can change it. The others are only read. */
export const TEXT_STATES = [
  'draft',
  'waiting',
  'returned',
  'declined',
  'scheduled',
  'published',
] as const;
export type TextState = (typeof TEXT_STATES)[number];
export const isWritable = (state: TextState): boolean => state === 'draft' || state === 'returned';

/** What happened last to a text. It never says which editor it was (decisions BR3.2). */
export type LastRecord = Pick<ReviewRecord, 'kind' | 'at' | 'comment' | 'publishAt'>;

function toLastRecord(value: unknown): LastRecord | undefined {
  if (value === null || value === undefined) return undefined;
  const row = asRow(value, 'record');
  return {
    kind: check(row, 'kind', isRecordKind),
    at: check(row, 'at', isString),
    comment: optional(row, 'comment'),
    publishAt: row.publish_at == null ? undefined : check(row, 'publish_at', isString),
  };
}

/** draft, returned: the contributor can go on with it (US-0211). */
export const CHANGE_STATES = ['draft', 'waiting', 'returned'] as const;
export type ChangeState = (typeof CHANGE_STATES)[number];
/** Where a change to a published text is (US-0211 FR5.3). */
export interface ChangeSummary {
  state: ChangeState;
  /** When it was saved, for a draft. Otherwise when it came to stand where it does. */
  at: string;
  /** It waited when the text was taken down, and has not been submitted since. */
  closed: boolean;
}

function toChangeSummary(value: unknown): ChangeSummary {
  const row = asRow(value, 'change');
  return {
    state: check(row, 'state', isOneOf(CHANGE_STATES)),
    at: check(row, 'at', isString),
    closed: check(row, 'closed', isBoolean),
  };
}

/** What follows from where a text stands (pictures BR4.3, BR4.4, BR6.3). */
interface Standing {
  /** When a scheduled or published text becomes or became public. */
  publishAt?: string;
  /** Where a published text is on the site. */
  articleAddress?: string;
  /** The day that a declined text is deleted. */
  deleteOn?: string;
  /** Readers have been able to open it at some time, so the contributor cannot delete it. */
  oncePublic: boolean;
  /** Missing for a text that has never been submitted. */
  record?: LastRecord;
  /** When an editor took it down or took its time away, until it is submitted. The record says which (after BR3.6). */
  takenDownAt?: string;
  /** The person has not seen that it was taken down. */
  takeDownUnseen: boolean;
  /** Missing when there is none, and until the database has been updated. */
  change?: ChangeSummary;
  /** When an editor last published a change of their own in a text that is public (US-0211 FR5.4). */
  changedByEditorsAt?: string;
}

const toStanding = (row: Row): Standing => ({
  publishAt: optional(row, 'publish_at'),
  articleAddress: optional(row, 'article_address'),
  deleteOn: optional(row, 'delete_on'),
  oncePublic: check(row, 'once_public', isBoolean),
  record: toLastRecord(row.record),
  // Not there until the database has been updated.
  takenDownAt: row.taken_down_at == null ? undefined : check(row, 'taken_down_at', isString),
  takeDownUnseen: row.take_down_unseen === true,
  change: row.change == null ? undefined : toChangeSummary(row.change),
  changedByEditorsAt:
    row.changed_by_editors_at == null ? undefined : check(row, 'changed_by_editors_at', isString),
});

export interface OwnTextSummary extends Standing {
  id: string;
  state: TextState;
  /** When it was last saved, or submitted. */
  savedAt: string;
  headline: string;
  language: Language | '';
}

export interface OwnText extends Standing {
  id: string;
  revision: number;
  state: TextState;
  savedAt: string;
  /** An editor's saved changes came with the text when it last came back. */
  changedByEditor: boolean;
  content: TextContent;
}

const tidy = (content: TextContent): string =>
  JSON.stringify(
    (Object.keys(EMPTY_TEXT) as (keyof TextContent)[]).map((key) =>
      key === 'body' ? content.body.replace(/\r\n?/g, '\n') : content[key].trim(),
    ),
  );
/** Whether two texts are the same once the database has tidied them. */
export const sameText = (a: TextContent, b: TextContent): boolean => tidy(a) === tidy(b);

export function toOwnTexts(value: unknown): OwnTextSummary[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('texts');
  return value.map((item) => {
    const row = asRow(item, 'texts');
    const content = asRow(row.content, 'content');
    return {
      id: check(row, 'id', isString),
      state: check(row, 'state', isOneOf(TEXT_STATES)),
      savedAt: check(row, 'saved_at', isString),
      headline: words(content, 'headline'),
      language: choice(content, 'language', LANGUAGES),
      ...toStanding(row),
    };
  });
}

export function toOwnText(value: unknown): OwnText {
  const row = asRow(value, 'text');
  const content = asRow(row.content, 'content');
  return {
    id: check(row, 'id', isString),
    revision: check(row, 'revision', isNumber),
    state: check(row, 'state', isOneOf(TEXT_STATES)),
    savedAt: check(row, 'saved_at', isString),
    ...toStanding(row),
    changedByEditor: check(row, 'changed_by_editor', isBoolean),
    content: {
      language: choice(content, 'language', LANGUAGES),
      headline: words(content, 'headline'),
      standfirst: words(content, 'standfirst'),
      body: words(content, 'body'),
      suggestedFormat: choice(content, 'suggested_format', SUGGESTED_FORMATS),
      suggestedSection: choice(content, 'suggested_section', SECTIONS),
      leadImageUrl: words(content, 'lead_image_url'),
      leadImageAlt: words(content, 'lead_image_alt'),
      leadImageCredit: words(content, 'lead_image_credit'),
    },
  };
}

export const toContentRow = (content: TextContent): Row => ({
  language: content.language || null,
  headline: content.headline,
  standfirst: content.standfirst,
  body: content.body,
  suggested_format: content.suggestedFormat || null,
  suggested_section: content.suggestedSection || null,
  lead_image_url: content.leadImageUrl,
  lead_image_alt: content.leadImageAlt,
  lead_image_credit: content.leadImageCredit,
});

type NotStored =
  | { outcome: 'problems'; problems: Problem[] }
  | { outcome: 'conflict'; changedAt: string }
  /** It is not a draft any more. The text is as it is now. */
  | { outcome: 'state_changed'; text: OwnText }
  /** terms_required: there are terms to accept first, and nothing was changed (entry BR1.2). */
  | { outcome: 'not_found' | 'terms_required' };
export type SaveTextOutcome = { outcome: 'saved'; text: OwnText } | NotStored;
export type SubmitTextOutcome = { outcome: 'submitted'; text: OwnText } | NotStored;

const THINGS_TO_DO: Partial<Record<string, string>> = {
  missing: 'write',
  image_alt_missing: 'describe',
};
/** What is missing is said as something to do, unlike in the editors' own list of problems. */
export const toTextProblems = (value: unknown): Problem[] =>
  toProblems(value).map((problem) => ({
    ...problem,
    reason: THINGS_TO_DO[problem.reason] ?? problem.reason,
  }));

function toNotStored(row: Row): NotStored {
  switch (row.outcome) {
    case 'problems':
      return { outcome: 'problems', problems: toTextProblems(row.problems) };
    case 'conflict':
      return { outcome: 'conflict', changedAt: check(row, 'changed_at', isString) };
    case 'state_changed':
      return { outcome: 'state_changed', text: toOwnText(row.text) };
    case 'not_found':
    case 'terms_required':
      return { outcome: row.outcome };
    default:
      throw new InvalidAnswerError('outcome');
  }
}

export function toSaveTextOutcome(value: unknown): SaveTextOutcome {
  const row = asRow(value, 'answer');
  return row.outcome === 'saved'
    ? { outcome: 'saved', text: toOwnText(row.text) }
    : toNotStored(row);
}

export function toSubmitTextOutcome(value: unknown): SubmitTextOutcome {
  const row = asRow(value, 'answer');
  return row.outcome === 'submitted'
    ? { outcome: 'submitted', text: toOwnText(row.text) }
    : toNotStored(row);
}

/** state_changed: an editor has decided already. The text is as it is now. */
export type TakeBackOutcome =
  { outcome: 'taken_back' | 'state_changed'; text: OwnText } | { outcome: 'not_found' };

export function toTakeBackOutcome(value: unknown): TakeBackOutcome {
  const row = asRow(value, 'answer');
  const outcome = check(
    row,
    'outcome',
    isOneOf(['taken_back', 'state_changed', 'not_found'] as const),
  );
  return outcome === 'not_found' ? { outcome } : { outcome, text: toOwnText(row.text) };
}

const ROOM = [
  'ok',
  'text_full',
  'day_full',
  'state_changed',
  'terms_required',
  'not_found',
] as const;
/** Whether a text can have one more picture, or why not (pictures BR1.3). */
export type PictureRoom = (typeof ROOM)[number];
export const toPictureRoom = (value: unknown): PictureRoom =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(ROOM));

/** Nothing is deleted but for `deleted`. not_found: it is already gone (pictures BR6.1, BR6.4). */
export type DeleteTextOutcome =
  | { outcome: 'deleted' | 'once_public' | 'not_found' | 'conflict' }
  | { outcome: 'state_changed'; text: OwnText };

export function toDeleteTextOutcome(value: unknown): DeleteTextOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'state_changed') {
    return { outcome: 'state_changed', text: toOwnText(row.text) };
  }
  const plain = ['deleted', 'once_public', 'not_found', 'conflict'] as const;
  return { outcome: check(row, 'outcome', isOneOf(plain)) };
}

/** What waits for a decision, the oldest first (writing BR6.1). */
export interface Waiting {
  /** Texts and changes together. */
  count: number;
  /** Changes to published texts (US-0211). Missing until the database has been updated. */
  changes?: {
    id: string;
    contributorName: string;
    headline: string;
    language: Language;
    submittedAt: string;
    /** The change has been submitted before, and has come back. */
    submittedBefore: boolean;
  }[];
  texts: {
    id: string;
    contributorName: string;
    headline: string;
    language: Language;
    submittedAt: string;
    /** It has been submitted before, and has come back. */
    submittedBefore: boolean;
    profileMissing: boolean;
  }[];
}

export function toWaiting(value: unknown): Waiting {
  const row = asRow(value, 'waiting');
  if (!Array.isArray(row.texts)) throw new InvalidAnswerError('texts');
  if (row.changes !== undefined && !Array.isArray(row.changes)) {
    throw new InvalidAnswerError('changes');
  }
  const changes = (row.changes as unknown[] | undefined)?.map((item) => {
    const change = asRow(item, 'changes');
    return {
      id: check(change, 'id', isString),
      contributorName: check(change, 'contributor_name', isString),
      headline: check(change, 'headline', isString),
      language: check(change, 'language', isLanguage),
      submittedAt: check(change, 'submitted_at', isString),
      submittedBefore: check(change, 'submitted_before', isBoolean),
    };
  });
  return {
    count: check(row, 'count', isNumber) + (changes?.length ?? 0),
    changes,
    texts: row.texts.map((item) => {
      const text = asRow(item, 'texts');
      return {
        id: check(text, 'id', isString),
        contributorName: check(text, 'contributor_name', isString),
        headline: check(text, 'headline', isString),
        language: check(text, 'language', isLanguage),
        submittedAt: check(text, 'submitted_at', isString),
        submittedBefore: check(text, 'submitted_before', isBoolean),
        profileMissing: check(text, 'profile_missing', isBoolean),
      };
    }),
  };
}

const LEFT_KINDS = ['returned', 'declined', 'taken_back'] as const;
/** A text that has left Inkommet without being published (decisions BR3.3). Never what is in it. */
export interface PastSubmission {
  id: string;
  recordId: number;
  contributorName: string;
  headline: string;
  kind: (typeof LEFT_KINDS)[number];
  at: string;
}
export interface PastSubmissions {
  texts: PastSubmission[];
  /** Whether there are older ones. */
  more: boolean;
}

export function toPastSubmissions(value: unknown): PastSubmissions {
  const row = asRow(value, 'answer');
  if (!Array.isArray(row.texts)) throw new InvalidAnswerError('texts');
  return {
    more: check(row, 'more', isBoolean),
    texts: row.texts.map((item) => {
      const text = asRow(item, 'texts');
      return {
        id: check(text, 'id', isString),
        recordId: check(text, 'record_id', isNumber),
        contributorName: check(text, 'contributor_name', isString),
        headline: check(text, 'headline', isString),
        kind: check(text, 'kind', isOneOf(LEFT_KINDS)),
        at: check(text, 'at', isString),
      };
    }),
  };
}

/** What editors know about a text that they cannot open, and never what is in it (after BR4.8). */
export interface TextRecords {
  /** The last one that editors had. */
  headline: string;
  /** Empty when the person's data is erased and there is no profile. */
  contributorName: string;
  contributorState?: ContributorState;
  /** Whether the contributor loses the text if it is deleted. */
  hasAccess: boolean;
  records: ReviewRecord[];
  /** About changes to the published text (US-0211). Missing until the database has been updated. */
  changes?: ChangeRecord[];
  /** The article's version, which a deletion says (leaving BR4.2). Missing when there is no article. */
  revision?: number;
  oncePublic: boolean;
  /** Whether the signed-in administrator can delete it for good (leaving BR4.1). */
  canDelete: boolean;
  /** Only when somebody without access has it: the day when it becomes the editors' (leaving BR4.4). */
  editorsFrom?: string;
  /** The same, for a text that was never accepted: the day when it is deleted (leaving BR3.2). */
  deletedOn?: string;
}

/** Null when no such text has been submitted. */
export function toTextRecords(value: unknown): TextRecords | null {
  const row = asRow(value, 'answer');
  if (row.outcome === 'not_found') return null;
  if (row.outcome !== 'done') throw new InvalidAnswerError('outcome');
  return {
    headline: check(row, 'headline', isString),
    contributorName: optional(row, 'contributor_name') ?? '',
    contributorState: contributorStateIn(row),
    hasAccess: row.has_access === true,
    records: toRecords(row.records),
    changes: row.changes === undefined ? undefined : toChangeRecords(row.changes),
    revision: row.revision == null ? undefined : check(row, 'revision', isNumber),
    oncePublic: row.once_public === true,
    canDelete: row.can_delete === true,
    editorsFrom: optional(row, 'editors_from'),
    deletedOn: optional(row, 'deleted_on'),
  };
}

/** A declined text from the list of articles, only to read (leaving BR4.3). Null when there is none. */
export function toDeclinedText(value: unknown): EditorialArticle | null {
  const row = asRow(value, 'answer');
  const outcome = check(row, 'outcome', isOneOf(['done', 'not_found'] as const));
  return outcome === 'done' ? toEditorialArticle(row.article) : null;
}

/** The answer that a text has been opened. Nothing on the page depends on it. */
export const toOpened = (value: unknown): 'done' | 'not_found' =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(['done', 'not_found'] as const));

export const ACCESS_STATES = ['invited', 'active', 'removed'] as const;
/** Somebody who can write for Torgny, or could, or is invited to (writing BR6.4). */
export interface Access {
  contributorId: string;
  name: string;
  email: string;
  state: (typeof ACCESS_STATES)[number];
  since: string;
  /** Whether the e-mail with the newest link was sent. */
  wasSent: boolean;
  /** Missing while the person has no profile. */
  profileId?: string;
  /** Whether the profile can be exchanged: until a text is accepted (pictures BR7.2). */
  mayChangeProfile: boolean;
  /** Only for somebody removed: the day until which the access can be given back (leaving BR2.6). */
  restoreUntil?: string;
}

export function toAccessList(value: unknown): Access[] {
  if (!Array.isArray(value)) throw new InvalidAnswerError('access');
  return value.map((item) => {
    const row = asRow(item, 'access');
    return {
      contributorId: check(row, 'contributor_id', isString),
      name: check(row, 'name', isString),
      email: check(row, 'email', isString),
      state: check(row, 'state', isOneOf(ACCESS_STATES)),
      since: check(row, 'since', isString),
      wasSent: check(row, 'was_sent', isBoolean),
      profileId: row.profile_id == null ? undefined : check(row, 'profile_id', isString),
      mayChangeProfile: check(row, 'may_change_profile', isBoolean),
      restoreUntil: optional(row, 'restore_until'),
    };
  });
}

/** What happens if the access is removed now (leaving BR1.2). Every text is in one of the last five numbers. */
export interface RemovalPreview {
  termsAccepted: boolean;
  hasProfile: boolean;
  /** The first day when something can be deleted. */
  deleteOn: string;
  /** Those that wait for a decision. */
  toTakeBack: number;
  toDelete: number;
  /** Once public or accepted, so editors keep them. */
  toKeep: number;
  /** Something in those has not been accepted, and is deleted. */
  unsubmittedChanges: boolean;
  /** Accepted once, never public and declined: deleted 12 months after the decision whatever happens. */
  declined: number;
  published: number;
  scheduled: number;
  /** Changes to published texts, which are deleted (US-0211). Missing until the database has been updated. */
  changes?: number;
}

/** Null when there is no such person. */
export function toRemovalPreview(value: unknown): RemovalPreview | null {
  const row = asRow(value, 'answer');
  if (check(row, 'outcome', isOneOf(['done', 'not_found'] as const)) === 'not_found') return null;
  return {
    termsAccepted: check(row, 'terms_accepted', isBoolean),
    hasProfile: check(row, 'has_profile', isBoolean),
    deleteOn: check(row, 'delete_on', isString),
    toTakeBack: check(row, 'to_take_back', isNumber),
    toDelete: check(row, 'to_delete', isNumber),
    toKeep: check(row, 'to_keep', isNumber),
    unsubmittedChanges: check(row, 'unsubmitted_changes', isBoolean),
    declined: check(row, 'declined', isNumber),
    published: check(row, 'published', isNumber),
    scheduled: check(row, 'scheduled', isNumber),
    changes: row.changes === undefined ? undefined : check(row, 'changes', isNumber),
  };
}

/** state_changed: somebody else was first (leaving BR1.9). */
const REMOVED = ['removed', 'state_changed', 'not_found'] as const;
export type RemoveOutcome = (typeof REMOVED)[number];
export const toRemoveOutcome = (value: unknown): RemoveOutcome =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(REMOVED));

/** must_be_invited: the person is invited again, and the page sends the invitation (leaving BR2.2). */
const RESTORED = ['active', 'must_be_invited', 'is_editor', 'state_changed', 'not_found'] as const;
export type RestoreOutcome = (typeof RESTORED)[number];
export const toRestoreOutcome = (value: unknown): RestoreOutcome =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(RESTORED));

const PLAIN_INVITE = [
  'sent',
  'not_sent',
  'limit',
  'busy',
  'is_editor',
  /** The person is not invited any more, so there is nothing to send again. */
  'state_changed',
] as const;
const KNOWN_ADDRESS = ['already_invited', 'already_active'] as const;
/** Somebody whose access was removed, and can be given back instead (leaving BR2.4). */
export interface RemovedPerson {
  outcome: 'was_removed';
  contributorId: string;
  name: string;
  since: string;
  /** Whether a new invitation is sent when the access is given back. */
  mustBeInvited: boolean;
  /** The day when unpublished texts are or were deleted. */
  textsUntil: string;
  /** Whether that day is still to come. */
  textsKept: boolean;
}
export type InviteOutcome =
  | { outcome: (typeof PLAIN_INVITE)[number] }
  | { outcome: (typeof KNOWN_ADDRESS)[number]; name: string; since: string }
  | RemovedPerson;

export function toInviteOutcome(value: unknown): InviteOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'was_removed') {
    return {
      outcome: 'was_removed',
      contributorId: check(row, 'contributor_id', isString),
      name: check(row, 'name', isString),
      since: check(row, 'since', isString),
      mustBeInvited: check(row, 'must_be_invited', isBoolean),
      textsUntil: check(row, 'texts_until', isString),
      textsKept: check(row, 'texts_kept', isBoolean),
    };
  }
  if (isOneOf(KNOWN_ADDRESS)(row.outcome)) {
    return {
      outcome: row.outcome,
      name: check(row, 'name', isString),
      since: check(row, 'since', isString),
    };
  }
  return { outcome: check(row, 'outcome', isOneOf(PLAIN_INVITE)) };
}

/** password: a link for somebody who has forgotten the password. */
const LINK_STATES = ['invitation', 'password', 'invalid'] as const;
export type LinkState = (typeof LINK_STATES)[number];
export const toLinkState = (value: unknown): LinkState =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(LINK_STATES));

/** The answer to asking for a new password is the same for every address (entry BR3.1). */
export const toReceived = (value: unknown): 'received' =>
  check(asRow(value, 'answer'), 'outcome', isOneOf(['received'] as const));

const REFUSED_PASSWORD = ['too_short', 'too_long', 'too_common'] as const;
export type PasswordOutcome =
  | { outcome: 'done'; email: string }
  | { outcome: 'password_refused'; reason: (typeof REFUSED_PASSWORD)[number] }
  | { outcome: 'account_exists' | 'busy' | 'invalid' };

export function toPasswordOutcome(value: unknown): PasswordOutcome {
  const row = asRow(value, 'answer');
  if (row.outcome === 'done') return { outcome: 'done', email: check(row, 'email', isString) };
  if (row.outcome === 'password_refused') {
    return { outcome: 'password_refused', reason: check(row, 'reason', isOneOf(REFUSED_PASSWORD)) };
  }
  return {
    outcome: check(row, 'outcome', isOneOf(['account_exists', 'busy', 'invalid'] as const)),
  };
}
