// The tool's addresses.
export const LIST_PATH = '/redaktion';
export const PEOPLE_PATH = '/redaktion/skribenter';
export const ANALYSES_PATH = '/redaktion/analyser';
/** Torgny's attitude to the parties (US-0713). */
export const ATTITUDES_PATH = '/redaktion/partier';
/** Reports of errors, and the corrections (US-0607). */
export const REPORTS_PATH = '/redaktion/anmalningar';
export const analysisPath = (id: string) => `${ANALYSES_PATH}/${id}`;
/** Stands in the address of an article that is not saved yet. */
export const NEW_ARTICLE = 'ny';
export const articlePath = (id: string) => `/redaktion/artiklar/${id}`;
/** What contributors have submitted (US-0201). */
export const INBOX_PATH = '/redaktion/inkommet';
export const submissionPath = (id: string) => `${INBOX_PATH}/${id}`;
/** A contributor's own text. NEW_ARTICLE stands for one that is not saved yet here too. */
export const textPath = (id: string) => `/redaktion/texter/${id}`;
/** A contributor's change to their published text (US-0211). Also in the e-mails, supabase/functions/_shared/textMail.ts. */
export const changePath = (id: string) => `${textPath(id)}/andring`;
/** The same change for editors, who decide about it. */
export const submittedChangePath = (id: string) => `${submissionPath(id)}/andring`;
/** Where the link in an invitation leads. */
export const PASSWORD_PATH = '/redaktion/losenord';

/**
 * The search and filters that the lists were last shown with, such as "?q=eu&status=draft", so that
 * the way back from an article or an analysis returns to the same view (US-0613 FR1.4). Kept for as
 * long as the tool is open.
 */
export const lastListSearch = { articles: '', analyses: '' };

/** Sent along when only the address changes, not the page. */
export interface PlaceState {
  keepPlace?: boolean;
  /** An article was just deleted for good; "images_left": some of its files remain (US-0612 NFR2). */
  deleted?: 'done' | 'images_left';
  /** An editor has just returned or declined this contributor's text (US-0201). */
  decided?: { kind: 'return' | 'decline' | 'change_published' | 'change_returned'; name: string };
  /** A contributor has just deleted the change to this text, which is as it was (US-0211). */
  changeDeleted?: boolean;
}
