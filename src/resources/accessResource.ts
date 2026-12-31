// Inviting contributors, choosing a password with the link in an e-mail, and what editors see of what
// contributors have submitted (US-0201). The code of a link and a password are only sent, never logged.
import {
  type Access,
  type InviteOutcome,
  type LinkState,
  type PasswordOutcome,
  type PastSubmission,
  type PastSubmissions,
  type Waiting,
  toAccessList,
  toInviteOutcome,
  toLinkState,
  toPasswordOutcome,
  toReceived,
  toPastSubmissions,
  toTextRecords,
  toWaiting,
} from '../editorial/contributorModel';
import {
  type ConnectOutcome,
  type ContributorOutcome,
  type DecisionOutcome,
  type ReviewRecord,
  toConnectOutcome,
  toContributorOutcome,
  toContributorRow,
  toDecisionOutcome,
} from '../editorial/model';
import type { Language } from '../domain/article';
import { type Answer, PAGE_WAIT_MS, call, read } from './editorialCalls';
import { getEditorialClient } from './editorialClient';
import type { ContributorRequest } from './editorialResource';

/** Calls the function `access`, which checks for itself who may do what. */
function access<T>(
  action: string,
  fields: Record<string, string>,
  map: (value: unknown) => T,
): Answer<T> {
  const send = async () => {
    const { data, error, response } = await getEditorialClient().functions.invoke<unknown>(
      'access',
      { body: { action, ...fields } },
    );
    // Without a response there was no answer at all, which is a lost connection.
    return { data, failed: error !== null, status: response?.status ?? 0 };
  };
  return read(`access ${action}`, send, map, PAGE_WAIT_MS);
}

export interface InviteRequest {
  /** Chosen by the page, so that the same invitation sent twice invites once. */
  id: string;
  name: string;
  email: string;
  /** The language of the e-mails to the person. */
  language: Language;
}

export function inviteContributor({ id, name, email, language }: InviteRequest) {
  return access<InviteOutcome>('invite', { id, name, email, language }, toInviteOutcome);
}

/** Sends a new link. The earlier one stops working. */
export function resendInvitation(contributorId: string): Answer<InviteOutcome> {
  return access('resend', { contributor_id: contributorId }, toInviteOutcome);
}

/** Asks for a link to choose a new password. The answer never says whether the address has access. */
export function askForPassword(email: string, language: Language): Answer<'received'> {
  return access('forgot', { email: email.trim(), language }, toReceived);
}

/** Whether a link works, and what it is for. Asking does not use it up. */
export function openLink(code: string): Answer<LinkState> {
  return access('open', { code }, toLinkState);
}

/** Uses the link. The person then signs in with the address in the answer. */
export function choosePassword(code: string, password: string): Answer<PasswordOutcome> {
  return access('use', { code, password }, toPasswordOutcome);
}

/** Who has access, and who is invited. Only editors are answered. */
export function listAccess(): Answer<Access[]> {
  return call('editorial_access', {}, toAccessList, PAGE_WAIT_MS);
}

/** The submitted texts that wait for a decision. */
export function listWaiting(): Answer<Waiting> {
  return call('editorial_waiting', {}, toWaiting, PAGE_WAIT_MS);
}

/** Those that have left the list without being published, 20 at a time: the newest, or those after `last`. */
export function listPastSubmissions(last?: PastSubmission): Answer<PastSubmissions> {
  const args = { p_before_at: last?.at ?? null, p_before_id: last?.recordId ?? null };
  return call('editorial_past_submissions', args, toPastSubmissions, PAGE_WAIT_MS);
}

/** What has been decided about a text, also when it cannot be opened. Null when nobody has submitted it. */
export function getRecords(id: string): Answer<ReviewRecord[] | null> {
  return call('editorial_records', { p_id: id }, toTextRecords, PAGE_WAIT_MS);
}

/** Gives a text back to the contributor, or declines it for good, with a comment (decisions BR2.4, BR2.5). */
export function decideOnText(
  kind: 'return' | 'decline',
  id: string,
  revision: number,
  comment: string,
): Answer<DecisionOutcome> {
  const args = { p_id: id, p_revision: revision, p_comment: comment };
  return call(`editorial_${kind}`, args, toDecisionOutcome, PAGE_WAIT_MS);
}

/** Connects a contributor to a profile that nobody has (decisions BR4.4). */
export function connectProfile(contributorId: string, profileId: string): Answer<ConnectOutcome> {
  const args = { p_contributor: contributorId, p_profile: profileId };
  return call('editorial_connect_profile', args, toConnectOutcome, PAGE_WAIT_MS);
}

/** Writes a contributor's profile, or changes it. A new one is hidden from readers (decisions BR4.2). */
export function saveProfile(
  contributorId: string,
  request: ContributorRequest,
): Answer<ContributorOutcome> {
  const args = {
    p_contributor: contributorId,
    p_id: request.id,
    p_updated_at: request.updatedAt,
    p_profile: toContributorRow(request.content, request.slug),
  };
  return call('editorial_save_profile', args, toContributorOutcome, PAGE_WAIT_MS);
}
