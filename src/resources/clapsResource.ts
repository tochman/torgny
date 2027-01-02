// Claps resource: an article's total, and the reader's own claps (US-0311). The reader's code is never
// logged. Nothing here throws: a clap that fails must never stop anybody from reading (NFR3).
import { getLastingClient } from './supabaseClient';

/** A reader is never left waiting for longer than this. */
const TIMEOUT_MS = 15_000;

/** What the function answered, or nothing when it did not, or not in a way that is understood. */
async function call(
  action: 'get' | 'save' | 'take_back',
  values: Record<string, unknown>,
): Promise<Record<string, unknown> | undefined> {
  try {
    const { data, error } = await getLastingClient().functions.invoke<unknown>('claps', {
      body: { action, ...values },
      timeout: TIMEOUT_MS,
    });
    if (error) throw error;
    if (typeof data === 'object' && data !== null) return data as Record<string, unknown>;
    throw new Error('unknown answer');
  } catch (error) {
    console.error(`[clapsResource] ${action} failed`, error);
    return undefined;
  }
}

const isNumber = (value: unknown): value is number => Number.isInteger(value);

/** The total, or nothing when it cannot be fetched or readers cannot clap for the article (FR3.4, FR4.3). */
export async function getClaps(article: string): Promise<number | undefined> {
  const answer = await call('get', { article });
  return isNumber(answer?.total) ? answer.total : undefined;
}

export type SaveClapsResult = { claps: number; total: number } | 'limit' | 'failed';

/** Saves how many claps the reader has given in all, so a call that comes twice is harmless (FR3.2). */
export async function saveClaps(
  article: string,
  code: string,
  claps: number,
): Promise<SaveClapsResult> {
  const answer = await call('save', { article, code, claps });
  if (answer?.outcome === 'limit') return 'limit';
  if (answer?.outcome === 'saved' && isNumber(answer.claps) && isNumber(answer.total)) {
    return { claps: answer.claps, total: answer.total };
  }
  return 'failed';
}

/** Takes all the reader's claps back (FR1.4). The total is missing when readers can no longer clap. */
export async function takeBackClaps(
  article: string,
  code: string,
): Promise<{ total?: number } | 'failed'> {
  const answer = await call('take_back', { article, code });
  if (answer?.outcome !== 'taken_back') return 'failed';
  return isNumber(answer.total) ? { total: answer.total } : {};
}
