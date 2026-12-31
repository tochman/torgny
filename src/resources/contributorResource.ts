// A contributor's own texts (US-0201). Saving and submitting say which contributor the page was opened for,
// so that a text never ends up with somebody else who has signed in since (writing NFR1.14).
import {
  type OwnText,
  type OwnTextSummary,
  type SaveTextOutcome,
  type SubmitTextOutcome,
  type TakeBackOutcome,
  type TextContent,
  toContentRow,
  toOwnText,
  toOwnTexts,
  toSaveTextOutcome,
  toSubmitTextOutcome,
  toTakeBackOutcome,
} from '../editorial/contributorModel';
import { type Answer, PAGE_WAIT_MS, call } from './editorialCalls';

/** The person's own texts, the last changed first. */
export function listOwnTexts(): Answer<OwnTextSummary[]> {
  return call('contributor_texts', {}, toOwnTexts, PAGE_WAIT_MS);
}

/** One of them, or null when the person has none with that id. */
export function getOwnText(id: string): Answer<OwnText | null> {
  return call(
    'contributor_text',
    { p_id: id },
    (value) => (value === null ? null : toOwnText(value)),
    PAGE_WAIT_MS,
  );
}

export interface SaveTextRequest {
  contributorId: string;
  id: string;
  /** The revision that the page started from; null for a new text. */
  revision: number | null;
  content: TextContent;
}

export function saveOwnText(request: SaveTextRequest): Answer<SaveTextOutcome> {
  const args = {
    p_contributor: request.contributorId,
    p_id: request.id,
    p_revision: request.revision,
    p_content: toContentRow(request.content),
  };
  return call('contributor_save', args, toSaveTextOutcome, PAGE_WAIT_MS);
}

/** Sends the saved revision to the editors. */
export function submitOwnText(
  contributorId: string,
  id: string,
  revision: number,
): Answer<SubmitTextOutcome> {
  const args = { p_contributor: contributorId, p_id: id, p_revision: revision };
  return call('contributor_submit', args, toSubmitTextOutcome, PAGE_WAIT_MS);
}

/** Takes back a text that waits. It is a draft again, with what editors have saved in it (decisions BR3.5). */
export function takeBackText(contributorId: string, id: string): Answer<TakeBackOutcome> {
  const args = { p_contributor: contributorId, p_id: id };
  return call('contributor_take_back', args, toTakeBackOutcome, PAGE_WAIT_MS);
}
