// A contributor's own texts (US-0201). Saving and submitting say which contributor the page was opened for,
// so that a text never ends up with somebody else who has signed in since (writing NFR1.14).
import { err, ok } from '../domain/article';
import {
  type ChangeOutcome,
  type WrittenChange,
  toChangeOutcome,
  toChangeRow,
} from '../editorial/changeModel';
import {
  type DeleteTextOutcome,
  type OwnText,
  type OwnTextSummary,
  type PictureRoom,
  type SaveTextOutcome,
  type SubmitTextOutcome,
  type TakeBackOutcome,
  type TextContent,
  toContentRow,
  toDeleteTextOutcome,
  toOpened,
  toOwnText,
  toOwnTexts,
  toPictureRoom,
  toSaveTextOutcome,
  toSubmitTextOutcome,
  toTakeBackOutcome,
} from '../editorial/contributorModel';
import { type Answer, PAGE_WAIT_MS, call, read } from './editorialCalls';
import { getEditorialClient } from './editorialClient';
import { PICTURE_BUCKET, PICTURE_PATH } from './editorialResource';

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

/** Says that the person has opened a text, so that the message that it was taken down goes (after BR3.6). */
export function markOpened(contributorId: string, id: string): Answer<'done' | 'not_found'> {
  const args = { p_contributor: contributorId, p_id: id };
  return call('contributor_opened', args, toOpened, PAGE_WAIT_MS);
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

/** Deletes a draft or returned text that has never been public, with everything about it (pictures BR6.1). */
export function deleteOwnText(
  contributorId: string,
  id: string,
  revision: number,
): Answer<DeleteTextOutcome> {
  const args = { p_contributor: contributorId, p_id: id, p_revision: revision };
  return call('contributor_delete', args, toDeleteTextOutcome, PAGE_WAIT_MS);
}

/** One's own text with the change to it, if there is one, and what readers see now (US-0211). */
export function getOwnChange(id: string): Answer<ChangeOutcome> {
  return call('contributor_change', { p_id: id }, toChangeOutcome, PAGE_WAIT_MS);
}

export interface SaveChangeRequest {
  contributorId: string;
  id: string;
  /** The revision of the change that the page started from; null for a new one. */
  revision: number | null;
  content: WrittenChange;
}

/** Readers see the published text as it is until an editor has published the change. */
export function saveOwnChange(request: SaveChangeRequest): Answer<ChangeOutcome> {
  const args = {
    p_contributor: request.contributorId,
    p_id: request.id,
    p_revision: request.revision,
    p_content: toChangeRow(request.content),
  };
  return call('contributor_save_change', args, toChangeOutcome, PAGE_WAIT_MS);
}

/** Sends the saved revision of a change to the editors. */
export function submitOwnChange(
  contributorId: string,
  id: string,
  revision: number,
): Answer<ChangeOutcome> {
  const args = { p_contributor: contributorId, p_id: id, p_revision: revision };
  return call('contributor_submit_change', args, toChangeOutcome, PAGE_WAIT_MS);
}

export function takeBackChange(contributorId: string, id: string): Answer<ChangeOutcome> {
  const args = { p_contributor: contributorId, p_id: id };
  return call('contributor_take_back_change', args, toChangeOutcome, PAGE_WAIT_MS);
}

/** Deletes a change that does not wait. The published text stays. */
export function deleteOwnChange(
  contributorId: string,
  id: string,
  revision: number,
): Answer<ChangeOutcome> {
  const args = { p_contributor: contributorId, p_id: id, p_revision: revision };
  return call('contributor_delete_change', args, toChangeOutcome, PAGE_WAIT_MS);
}

/** With the address that the picture has in the text, or why it cannot be added. */
export type AddPictureOutcome =
  { outcome: 'stored'; address: string } | { outcome: Exclude<PictureRoom, 'ok'> };

/** Stores a prepared picture for a saved text, under a random name (pictures BR1.3). */
export async function addPicture(
  contributorId: string,
  textId: string,
  picture: Blob,
): Answer<AddPictureOutcome> {
  const room = () =>
    call(
      'contributor_picture_room',
      { p_contributor: contributorId, p_id: textId },
      toPictureRoom,
      PAGE_WAIT_MS,
    );
  // Before the file is sent, so that it is not sent for nothing.
  const before = await room();
  if (!before.ok) return before;
  if (before.data !== 'ok') return ok({ outcome: before.data });

  const ending = picture.type === 'image/webp' ? 'webp' : 'jpg';
  const name = `${textId}/${crypto.randomUUID()}.${ending}`;
  const send = async () => {
    const { data, error } = await getEditorialClient()
      .storage.from(PICTURE_BUCKET)
      .upload(name, picture, { contentType: picture.type });
    const { status = 0, statusCode } = (error ?? {}) as { status?: number; statusCode?: string };
    return { data, failed: error !== null, status, code: statusCode };
  };
  const stored = await read('picture upload', send, () => PICTURE_PATH + name, PAGE_WAIT_MS);
  if (stored.ok) return ok({ outcome: 'stored', address: stored.data });
  if (stored.error === 'network') return stored;
  // The storage service gives the same answer to every refusal, so ask the database why.
  const after = await room();
  if (!after.ok) return after;
  return after.data === 'ok' ? err('invalid') : ok({ outcome: after.data });
}
