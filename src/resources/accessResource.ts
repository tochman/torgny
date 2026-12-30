// Inviting contributors, choosing a password with the link in an e-mail, and what editors see of what
// contributors have submitted (US-0201). The code of a link and a password are only sent, never logged.
import {
  type Access,
  type InviteOutcome,
  type LinkState,
  type PasswordOutcome,
  type Submission,
  type Waiting,
  toAccessList,
  toInviteOutcome,
  toLinkState,
  toPasswordOutcome,
  toReceived,
  toSubmission,
  toWaiting,
} from '../editorial/contributorModel';
import type { Language } from '../domain/article';
import { type Answer, PAGE_WAIT_MS, call, read } from './editorialCalls';
import { getEditorialClient } from './editorialClient';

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

/** One of them, or null when it does not wait any more. */
export function getSubmission(id: string): Answer<Submission | null> {
  return call('editorial_submission', { p_id: id }, toSubmission, PAGE_WAIT_MS);
}
