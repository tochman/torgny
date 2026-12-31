// How the tool's resource modules send a request and read its answer. Failures are logged with their status
// and code only: never an article's text, an e-mail address or a password, and so never an error's message
// (NFR8).
import { type Result, err, ok } from '../domain/article';
import { InvalidAnswerError } from '../editorial/model';
import { getEditorialClient } from './editorialClient';

/**
 * session_ended: nobody is signed in any more. no_access: signed in, but not an editor.
 * invalid: the request was refused. network: no answer, or the service has a fault.
 */
export type EditorialError = 'session_ended' | 'no_access' | 'invalid' | 'network' | 'invalid_data';

export type Answer<T> = Promise<Result<T, EditorialError>>;

/** How long a page waits for an answer before it says that none came (writing NFR7.1). */
export const PAGE_WAIT_MS = 15_000;

export function logFailure(what: string, status?: number, code?: string) {
  console.error(
    `[editorialResource] ${what} failed (status ${status ?? '-'}, code ${code ?? '-'})`,
  );
}

function errorFor(status: number): EditorialError {
  if (status === 401) return 'session_ended';
  if (status === 403) return 'no_access';
  return status >= 400 && status < 500 ? 'invalid' : 'network';
}

/** What came back from a request: the error as its code only. */
export interface Reply {
  data: unknown;
  failed: boolean;
  status: number;
  code?: string;
}

/** Waits no longer than this, whatever takes the time: the request, or renewing the sign-in before it. */
async function within<T>(waitMs: number | undefined, work: Promise<T>): Promise<T> {
  if (waitMs === undefined) return work;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('no answer in time')), waitMs);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** Sends a request and checks the form of its answer. */
export async function read<T>(
  name: string,
  send: () => Promise<Reply>,
  map: (value: unknown) => T,
  waitMs?: number,
): Answer<T> {
  let answer: unknown;
  try {
    const { data, failed, status, code } = await within(waitMs, send());
    if (failed) {
      logFailure(name, status, code);
      return err(errorFor(status));
    }
    answer = data;
  } catch {
    logFailure(name);
    return err('network');
  }
  try {
    return ok(map(answer));
  } catch (error) {
    const reason = error instanceof InvalidAnswerError ? error.message : '';
    console.error(`[editorialResource] ${name} gave an unexpected answer. ${reason}`);
    return err('invalid_data');
  }
}

/** Runs one of the tool's database functions. */
export function call<T>(
  name: string,
  args: Record<string, unknown>,
  map: (value: unknown) => T,
  waitMs?: number,
): Answer<T> {
  const send = async () => {
    const { data, error, status } = await getEditorialClient().rpc(name, args);
    return { data: data as unknown, failed: error !== null, status, code: error?.code };
  };
  return read(name, send, map, waitMs);
}
