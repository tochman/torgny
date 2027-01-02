// The editor tool's data: sign-in, articles, contributors and images (editor tool FR1 to FR8).
// Every outcome is a typed Result. Failures are logged with their status and code only: never an
// article's text, an e-mail address or a password, and so never an error's message (NFR8).
import { type Language, type Result, type TranslationMark, err, ok } from '../domain/article';
import {
  type AnalysesOverview,
  type Analysis,
  type DecideOutcome,
  type Decision,
  type DraftAnswer,
  type DraftsOverview,
  type LinkOutcome,
  type LinkedAnalysis,
  type MarkOutcome,
  type PrepareOutcome,
  toAnalysesOverview,
  toAnalysis,
  toDecideOutcome,
  toDraftAnswer,
  toDraftsOverview,
  toLinkOutcome,
  toLinkedAnalyses,
  toMarkOutcome,
  toPrepareOutcome,
} from '../editorial/analysisModel';
import {
  type AttitudeChoices,
  type AttitudesOutcome,
  type AttitudesOverview,
  PARTIES,
  toAttitudesOutcome,
  toAttitudesOverview,
} from '../editorial/attitudesModel';
import {
  type CorrectionsOutcome,
  type CorrectionsOverview,
  type ReportDecisionOutcome,
  toCorrectionsOutcome,
  toCorrectionsOverview,
} from '../editorial/correctionsModel';
import {
  type ArchiveOutcome,
  type ArticleContent,
  type ArticleDates,
  type ArticleListItem,
  type ArticleVersion,
  type ClapsSetting,
  type CommonsPick,
  type CommonsSearchOutcome,
  type CommonsWords,
  type ContributorContent,
  type ContributorOutcome,
  type ContributorState,
  type DeleteOutcome,
  type EditorialArticle,
  type EditorialContributor,
  InvalidAnswerError,
  type PublishAction,
  type PublishOutcome,
  type ReviewOutcome,
  type SaveOutcome,
  type TranslationOutcome,
  type TranslationOverview,
  toArchiveOutcome,
  toArticleDates,
  toArticleList,
  toArticleRow,
  toArticleVersions,
  toClapsSetting,
  toCommonsPick,
  toCommonsSearch,
  toCommonsWords,
  toContributorOutcome,
  toContributorRow,
  toContributors,
  toDeleteAnswer,
  toEditorialArticle,
  toPublishOutcome,
  toReviewOutcome,
  toSaveOutcome,
  toTranslationOutcome,
  toTranslationOverview,
} from '../editorial/model';
import {
  type AcceptOutcome,
  type Person,
  toAcceptOutcome,
  toPerson,
} from '../editorial/contributorModel';
import { type Answer, PAGE_WAIT_MS, call, logFailure, read } from './editorialCalls';
import { getEditorialClient } from './editorialClient';

export type { EditorialError } from './editorialCalls';

export type SignInError = 'wrong' | 'too_many' | 'network';

const IMAGE_BUCKET = 'images';
const ONE_YEAR_SECONDS = '31536000';

// Sign-in (FR1) --------------------------------------------------------------------

/** Every failed sign-in is "wrong", whichever of the address and password it was (FR1.3). */
export async function signIn(email: string, password: string): Promise<Result<null, SignInError>> {
  try {
    const { error } = await getEditorialClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (!error) return ok(null);
    logFailure('sign-in', error.status, error.code);
    if (error.status === 429) return err('too_many');
    return err(error.status && error.status >= 400 && error.status < 500 ? 'wrong' : 'network');
  } catch {
    logFailure('sign-in');
    return err('network');
  }
}

/** Forgets the session on this device first, so it also works without a connection (FR1.2). */
export async function signOut(): Promise<void> {
  try {
    const { error } = await getEditorialClient().auth.signOut({ scope: 'local' });
    if (error) logFailure('sign-out', error.status, error.code);
  } catch {
    logFailure('sign-out');
  }
}

/** Whether this device has a session. Whether it gives access is for the database to say. */
export async function hasSession(): Promise<boolean> {
  try {
    const { data } = await getEditorialClient().auth.getSession();
    return data.session !== null;
  } catch {
    logFailure('reading the session');
    return false;
  }
}

/** Tells when the session ends by itself, or in another tab. Returns a function that stops it. */
export function onSessionEnd(listener: () => void): () => void {
  try {
    const { data } = getEditorialClient().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') listener();
    });
    return () => data.subscription.unsubscribe();
  } catch {
    logFailure('listening to the session');
    return () => undefined;
  }
}

/** The id of the account that this device is signed in with, or null. */
export async function getAccount(): Promise<string | null> {
  try {
    const { data } = await getEditorialClient().auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    logFailure('reading the account');
    return null;
  }
}

/**
 * Tells which account is signed in each time somebody signs in, also in another tab (writing NFR1.13). It is
 * often the same as before. Returns a function that stops it.
 */
export function onAccount(listener: (account: string) => void): () => void {
  try {
    const { data } = getEditorialClient().auth.onAuthStateChange((_event, session) => {
      if (session) listener(session.user.id);
    });
    return () => data.subscription.unsubscribe();
  } catch {
    logFailure('listening to the account');
    return () => undefined;
  }
}

/** Who the signed-in person is: an editor, a contributor, or nobody with access (writing BR3.1). */
export function whoAmI(): Answer<Person> {
  return call('tool_me', {}, toPerson, PAGE_WAIT_MS);
}

/**
 * Accepts the terms for the contributor who was shown them, and in the version that was shown: never for
 * somebody else who has signed in since (entry BR1.3, writing NFR1.14).
 */
export function acceptTerms(contributorId: string, version: string): Answer<AcceptOutcome> {
  const args = { p_contributor: contributorId, p_version: version };
  return call('contributor_accept_terms', args, toAcceptOutcome, PAGE_WAIT_MS);
}

/** The signed-in editor's name, or null for an account that is not an editor (FR1.4). */
export function getEditorName(): Answer<string | null> {
  return call('editorial_me', {}, (value) => {
    if (value === null || typeof value === 'string') return value;
    throw new InvalidAnswerError('name');
  });
}

// Articles ----------------------------------------------------------------------------

export function listEditorialArticles(): Answer<ArticleListItem[]> {
  return call('editorial_list', {}, toArticleList);
}

/** One working version, or null when there is none with that id. */
export function getEditorialArticle(id: string): Answer<EditorialArticle | null> {
  return call('editorial_get', { p_id: id }, (value) =>
    value === null ? null : toEditorialArticle(value),
  );
}

/** Every kept version of an article with its text, the newest first (versions FR1.1). */
export function listArticleVersions(id: string): Answer<ArticleVersion[]> {
  return call('editorial_versions', { p_id: id }, toArticleVersions);
}

/**
 * When readers see that an article was first published and last updated, from the function that the
 * site itself uses (updates FR4.3).
 */
export function getArticleDates(id: string): Answer<ArticleDates> {
  return call('article_dates', { p_article: id }, toArticleDates);
}

export interface SaveRequest {
  id: string;
  /** The revision that the editor started from; null for a new article. */
  revision: number | null;
  content: ArticleContent;
  slugProposed: boolean;
}

export function saveArticle(request: SaveRequest): Answer<SaveOutcome> {
  const args = {
    p_id: request.id,
    p_revision: request.revision,
    p_article: toArticleRow(request.content, request.slugProposed),
  };
  return call('editorial_save', args, toSaveOutcome);
}

export function publishArticle(
  id: string,
  revision: number,
  action: PublishAction,
  publishAt?: string,
): Answer<PublishOutcome> {
  const args = {
    p_id: id,
    p_revision: revision,
    p_action: action,
    p_publish_at: publishAt ?? null,
  };
  return call('editorial_publish', args, toPublishOutcome);
}

/** Takes an article down, or returns a scheduled one to draft (FR7.5, FR7.8). */
export function unpublishArticle(id: string, revision: number): Answer<PublishOutcome> {
  return call('editorial_unpublish', { p_id: id, p_revision: revision }, toPublishOutcome);
}

/** Replaces the working version with the published or scheduled one (FR7.6). */
export function discardChanges(id: string, revision: number): Answer<PublishOutcome> {
  return call('editorial_discard', { p_id: id, p_revision: revision }, toPublishOutcome);
}

/** Archives an article, and takes it off the site if it is public (archive FR1). */
export function archiveArticle(
  id: string,
  revision: number,
  reason?: string,
): Answer<ArchiveOutcome> {
  const args = { p_id: id, p_revision: revision, p_reason: reason || null };
  return call('editorial_archive', args, toArchiveOutcome);
}

/** Restores an archived article as an unpublished draft (archive FR2.3). */
export function restoreArticle(
  id: string,
  revision: number,
  reason?: string,
): Answer<ArchiveOutcome> {
  const args = { p_id: id, p_revision: revision, p_reason: reason || null };
  return call('editorial_restore', args, toArchiveOutcome);
}

/**
 * Deletes an archived article for good, or a contributor's text that has been public, then removes the
 * image files that nothing else uses (archive FR4, leaving BR4.1). `contributorState` is who had the
 * text on the page: if that has changed, nothing is deleted (leaving BR4.2). The article is deleted even when the files cannot be removed: that is said with
 * `imagesLeft`, and the files can then only be reached by their exact address (archive NFR2).
 */
export async function deleteArticle(
  id: string,
  revision: number,
  reason?: string,
  contributorState?: ContributorState,
): Answer<DeleteOutcome> {
  const args = {
    p_id: id,
    p_revision: revision,
    p_reason: reason || null,
    p_contributor_state: contributorState ?? null,
  };
  const answer = await call('editorial_delete', args, toDeleteAnswer);
  if (!answer.ok) return answer;
  if (answer.data.outcome !== 'done') return ok(answer.data);
  const images = answer.data.images;
  if (images.length === 0) return ok({ outcome: 'done', imagesLeft: false });
  try {
    const { error } = await getEditorialClient().storage.from(IMAGE_BUCKET).remove(images);
    if (!error) return ok({ outcome: 'done', imagesLeft: false });
    const { status, statusCode } = error as { status?: number; statusCode?: string };
    logFailure('image removal', status, statusCode);
  } catch {
    logFailure('image removal');
  }
  return ok({ outcome: 'done', imagesLeft: true });
}

// Language versions (US-0103) ------------------------------------------------------------

/** What an article is a translation of, or what it can be linked to (translations FR1.2, FR1.3). */
export function getTranslation(articleId: string): Answer<TranslationOverview> {
  return call('editorial_translation', { p_id: articleId }, toTranslationOverview);
}

/**
 * Links a translation to its original, or sets the mark again on the same link. Readers see it at
 * once (translations FR1.1, FR1.5, FR2.1).
 */
export function setTranslation(
  articleId: string,
  originalId: string,
  mark: TranslationMark,
): Answer<TranslationOutcome> {
  const args = { p_article: articleId, p_original: originalId, p_mark: mark };
  return call('editorial_set_translation', args, toTranslationOutcome);
}

/** Removes the link, from either of the two articles (translations FR1.4). */
export function removeTranslation(articleId: string): Answer<TranslationOutcome> {
  return call('editorial_remove_translation', { p_article: articleId }, toTranslationOutcome);
}

// Reports and corrections (US-0607) --------------------------------------------------------

/** The reports and corrections of one article (corrections FR5.1). */
export function getCorrections(articleId: string): Answer<CorrectionsOverview> {
  return call('editorial_corrections', { p_article: articleId }, toCorrectionsOverview);
}

/** Those of every article, also of deleted ones (corrections FR5.2, FR5.3). */
export function listCorrections(): Answer<CorrectionsOverview> {
  return call('editorial_corrections', {}, toCorrectionsOverview);
}

/** Enters a report. `receivedOn` is a day, such as "2026-12-23" (corrections FR2.1). */
export function addReport(
  articleId: string,
  summary: string,
  receivedOn: string,
): Answer<CorrectionsOutcome> {
  const args = { p_article: articleId, p_summary: summary, p_received_on: receivedOn };
  return call('editorial_add_report', args, toCorrectionsOutcome);
}

/** Closes a report with its outcome and why, or opens it again (corrections FR2.2, FR2.4). */
export function decideReport(
  reportId: string,
  outcome: ReportDecisionOutcome,
  note: string,
): Answer<CorrectionsOutcome> {
  const args = { p_report: reportId, p_outcome: outcome, p_note: note };
  return call('editorial_decide_report', args, toCorrectionsOutcome);
}

/** Publishes a correction. Readers see it at once (corrections FR3.1, FR3.3). */
export function publishCorrection(
  articleId: string,
  whatChanged: string,
  why: string,
  reportId: string | null,
): Answer<CorrectionsOutcome> {
  const args = {
    p_article: articleId,
    p_what_changed: whatChanged,
    p_why: why,
    p_report: reportId,
  };
  return call('editorial_publish_correction', args, toCorrectionsOutcome);
}

/** Takes a correction away from the readers. It stays in the tool (corrections FR3.5). */
export function withdrawCorrection(correctionId: string, note: string): Answer<CorrectionsOutcome> {
  const args = { p_correction: correctionId, p_note: note };
  return call('editorial_withdraw_correction', args, toCorrectionsOutcome);
}

// Claps (US-0311) --------------------------------------------------------------------------

/** Whether readers can clap for an article, and who turned it off (claps FR4.2). */
export function getClapsSetting(articleId: string): Answer<ClapsSetting> {
  return call('editorial_claps', { p_article: articleId }, toClapsSetting);
}

/** Turns claps off or on, at once, also for the other language version (claps FR4.2). */
export function setClaps(articleId: string, on: boolean): Answer<ClapsSetting> {
  return call('editorial_set_claps', { p_article: articleId, p_on: on }, toClapsSetting);
}

// Contributors ---------------------------------------------------------------------------

export function listEditorialContributors(): Answer<EditorialContributor[]> {
  return call('editorial_contributors', {}, toContributors);
}

export interface ContributorRequest {
  id: string;
  /** `updatedAt` of the version that the editor started from; null for a new contributor. */
  updatedAt: string | null;
  slug: string;
  content: ContributorContent;
}

export function saveContributor(request: ContributorRequest): Answer<ContributorOutcome> {
  const args = {
    p_id: request.id,
    p_updated_at: request.updatedAt,
    p_contributor: toContributorRow(request.content, request.slug),
  };
  return call('editorial_save_contributor', args, toContributorOutcome);
}

// Analyses from other sites (US-0701, US-0710) -------------------------------------------------

/** Received analyses, where they come from, and those that could not be fetched. */
export function listAnalyses(): Answer<AnalysesOverview> {
  return call('editorial_analyses', {}, toAnalysesOverview);
}

/** One analysis to read, or null when there is none with that id. */
export function getAnalysis(id: string): Answer<Analysis | null> {
  return call('editorial_analysis', { p_id: id }, (value) =>
    value === null ? null : toAnalysis(value),
  );
}

/** Records a decision on the version that the editor has read (review FR1). */
export function decideOnAnalysis(
  { id, version }: Pick<Analysis, 'id' | 'version'>,
  decision: Decision,
  note: string,
): Answer<DecideOutcome> {
  const args = { p_analysis: id, p_version: version, p_decision: decision, p_note: note || null };
  return call('editorial_decide', args, toDecideOutcome);
}

/** Marks an address in an analysis as unavailable, or removes the mark (review FR3.4). */
export function markReference(
  analysisId: string,
  address: string,
  unavailable: boolean,
): Answer<MarkOutcome> {
  const args = { p_analysis: analysisId, p_address: address, p_unavailable: unavailable };
  return call('editorial_mark_reference', args, toMarkOutcome);
}

export interface PrepareRequest {
  analysis: Pick<Analysis, 'id' | 'version'>;
  language: Language;
  /** For a new article. Trying again with the same one cannot make two. */
  articleId: string;
  slug: string;
}

/** Makes the article that publishes a selected analysis unchanged (review FR4.1). Not public yet. */
export function prepareAnalysis(request: PrepareRequest): Answer<PrepareOutcome> {
  const args = {
    p_analysis: request.analysis.id,
    p_version: request.analysis.version,
    p_language: request.language,
    p_id: request.articleId,
    p_slug: request.slug,
  };
  return call('editorial_prepare_analysis', args, toPrepareOutcome);
}

/** The latest drafts from an analysis, and what drafts have cost this month (drafts FR2.5, FR7.4). */
export function getDrafts(analysisId: string): Answer<DraftsOverview> {
  return call('editorial_drafts', { p_analysis: analysisId }, toDraftsOverview);
}

/**
 * Asks for a draft from the version that the editor sees. It is written in the background: the
 * answer says only whether it has been started (drafts FR2.1, FR2.4).
 */
export function requestDraft(
  { id, version }: Pick<Analysis, 'id' | 'version'>,
  language: Language,
): Answer<DraftAnswer> {
  const send = async () => {
    const { data, error, response } = await getEditorialClient().functions.invoke<unknown>(
      'write-draft',
      { body: { analysisId: id, version, language } },
    );
    // Without a response there was no answer at all, which is a lost connection.
    return { data, failed: error !== null, status: response?.status ?? 0 };
  };
  return read('write-draft', send, toDraftAnswer);
}

// Images from Wikimedia Commons (US-0614) ------------------------------------------------------------

/** Calls the function `commons-images`, which checks the editor's sign-in itself (commons NFR1). */
function commons<T>(body: Record<string, unknown>, map: (value: unknown) => T): Answer<T> {
  const send = async () => {
    const { data, error, response } = await getEditorialClient().functions.invoke<unknown>(
      'commons-images',
      { body },
    );
    // Without a response there was no answer at all, which is a lost connection.
    return { data, failed: error !== null, status: response?.status ?? 0 };
  };
  return read('commons-images', send, map);
}

/** Up to 12 results from Commons, from `offset` on (commons FR1.2, FR1.5). */
export function searchCommons(words: string, offset: number): Answer<CommonsSearchOutcome> {
  return commons({ action: 'search', words, offset }, toCommonsSearch);
}

/** Copies a file into Torgny's storage, with its credit, Commons page and alt text (commons FR2.1). */
export function pickCommonsImage(title: string, language: Language): Answer<CommonsPick> {
  return commons({ action: 'pick', title, language }, toCommonsPick);
}

/** Search words from the saved article's headline and standfirst (commons FR4.1). */
export function suggestCommonsWords(articleId: string): Answer<CommonsWords> {
  return commons({ action: 'suggest', articleId }, toCommonsWords);
}

/** Says that an editor has reviewed an article against the newest version (drafts FR6.2). */
export function reviewDraft(articleId: string, version: string): Answer<ReviewOutcome> {
  return call(
    'editorial_review_draft',
    { p_article: articleId, p_version: version },
    toReviewOutcome,
  );
}

/** The analyses that an article builds on. */
export function listArticleAnalyses(articleId: string): Answer<LinkedAnalysis[]> {
  return call('editorial_article_analyses', { p_article: articleId }, toLinkedAnalyses);
}

/** Links an article to an analysis, or removes the link. The article itself is not changed. */
export function linkAnalysis(
  articleId: string,
  analysisId: string,
  linked: boolean,
): Answer<LinkOutcome> {
  const args = { p_article: articleId, p_analysis: analysisId, p_linked: linked };
  return call('editorial_link_analysis', args, toLinkOutcome);
}

/** Says that somebody has dealt with the withdrawal of an analysis that an article builds on. */
export function handleWithdrawal(articleId: string, analysisId: string): Answer<LinkOutcome> {
  const args = { p_article: articleId, p_analysis: analysisId };
  return call('editorial_handle_withdrawal', args, toLinkOutcome);
}

// Torgny's attitude to the parties (US-0713) ------------------------------------------------------

/** Every version of the attitudes, and who may change them (attitudes FR1). */
export function getAttitudes(): Answer<AttitudesOverview> {
  return call('editorial_attitudes', {}, toAttitudesOverview);
}

/**
 * Saves all eight attitudes as a new version (attitudes FR2). `version` is the one that the editor
 * started from, or null when there was none. Sent twice, it is still one version.
 */
export function saveAttitudes(
  version: number | null,
  choices: AttitudeChoices,
): Answer<AttitudesOutcome> {
  const attitudes = Object.fromEntries(PARTIES.map((party) => [party, choices[party] || null]));
  const args = { p_version: version, p_attitudes: attitudes };
  return call('editorial_save_attitudes', args, toAttitudesOutcome);
}

// Images (FR5) -------------------------------------------------------------------------------

/** The closed storage for contributors' pictures (US-0201), and how their addresses in a text begin. */
export const PICTURE_BUCKET = 'contributor-pictures';
export const PICTURE_PATH = '/bilder/';

/**
 * Fetches a contributor's picture with the person's sign-in, since its address only answers for public ones.
 * The storage refuses everything in the same way, so a refusal says nothing about the sign-in.
 */
export function getPicture(address: string): Answer<Blob> {
  const send = async () => {
    const { data, error } = await getEditorialClient()
      .storage.from(PICTURE_BUCKET)
      .download(address.slice(PICTURE_PATH.length));
    const { status = 0, statusCode } = (error ?? {}) as { status?: number; statusCode?: string };
    return { data, failed: error !== null, status, code: statusCode };
  };
  return read('picture', send, (file) => file as Blob, PAGE_WAIT_MS);
}

/** Stores a prepared image under a random name and gives its public address. */
export async function uploadImage(image: Blob): Answer<string> {
  const name = `${crypto.randomUUID()}.${image.type === 'image/webp' ? 'webp' : 'jpg'}`;
  try {
    const bucket = getEditorialClient().storage.from(IMAGE_BUCKET);
    const { error } = await bucket.upload(name, image, {
      contentType: image.type,
      cacheControl: ONE_YEAR_SECONDS,
    });
    if (!error) return ok(bucket.getPublicUrl(name).data.publicUrl);

    const { status, statusCode } = error as { status?: number; statusCode?: string };
    logFailure('image upload', status, statusCode);
    if (!status || status >= 500) return err('network');
    // The storage service gives the same answer to every refusal, so ask the database why.
    const editor = await getEditorName();
    if (!editor.ok) return editor;
    return err(editor.data === null ? 'no_access' : 'invalid');
  } catch {
    logFailure('image upload');
    return err('network');
  }
}
