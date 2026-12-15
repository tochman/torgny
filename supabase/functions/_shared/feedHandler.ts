// The logic of the function `feed`: receives signed notifications from sources (FR1), and reads
// every source's feed once an hour (FR2). No Deno or Supabase imports: everything outside is given
// as a parameter, so that it can be tested with a fake source.
//
// The platform's own key check is off for this function, because a source has no Supabase key. The
// checks in `notification` and `hourlyRead` are the only guard: nothing is fetched, and the database
// is not asked for anything, before they have passed.
import {
  type FeedAnalysis,
  FeedFormatError,
  type IndexEntry,
  hasText,
  isAnalysisId,
  isVersion,
  readAnalysis,
  readIndex,
} from './feedFormat.ts';

const MAX_NOTIFICATION_BYTES = 2_000;
const MAX_FILE_BYTES = 2_000_000;
const FETCH_TIMEOUT_MS = 10_000;
/** How far off a notification's time may be, in either direction (FR1.3). */
const MAX_TIME_DIFFERENCE_S = 300;
const MIN_SECRET_LENGTH = 32;
/**
 * So many are fetched per read of a source, and so many of them at once. At the longest a read then
 * takes about a minute. The database waits longer than that (editorial.start_feed_read).
 */
const MAX_PER_READ = 25;
const AT_ONCE = 5;

const SOURCE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EVENTS: readonly unknown[] = ['published', 'changed', 'withdrawn'];

/** Why something could not be received. Shown to editors in their own language. */
export type FailureReason =
  'unreachable' | 'status' | 'too_large' | 'format' | 'wrong_id' | 'no_text' | 'not_stored';

export interface Source {
  id: string;
  feedUrl: string;
}

export interface KnownAnalysis {
  id: string;
  /** What the source said the last time Torgny asked. */
  version: string;
  withdrawn: boolean;
}

export interface FeedRepository {
  sources(): Promise<Source[]>;
  /** `failed`: ids whose last fetch failed, the one that was tried longest ago first. */
  known(source: string): Promise<{ analyses: KnownAnalysis[]; failed: string[] }>;
  store(source: string, analysis: FeedAnalysis): Promise<void>;
  recordFailure(source: string, id: string, reason: FailureReason, detail?: string): Promise<void>;
  /** The index was read. Failures about anything but `wanted` no longer apply. */
  recordRead(source: string, wanted: string[]): Promise<void>;
  recordFailedRead(source: string, reason: FailureReason, detail?: string): Promise<void>;
  isReadKey(key: string): Promise<boolean>;
}

/** Only ever given a source, an id and a reason: never a secret, a signature or a text (NFR3). */
export interface FeedLog {
  info(message: string): void;
  error(message: string): void;
}

export interface FeedSurroundings {
  repository: FeedRepository;
  /** A secret of the function, by its name. */
  secret: (name: string) => string | undefined;
  fetch: (address: string, options: RequestInit) => Promise<Response>;
  /** Milliseconds since 1970. */
  now: () => number;
  log: FeedLog;
}

export interface FeedAnswer {
  response: Response;
  /** What is left to do once the answer has been sent (NFR4). Never rejects. */
  work?: () => Promise<void>;
}

const answer = (status: number, body: Record<string, unknown>): FeedAnswer => ({
  response: Response.json(body, { status }),
});

class ReceiveError extends Error {
  readonly reason: FailureReason;
  readonly detail: string | undefined;
  constructor(reason: FailureReason, detail?: string) {
    super(detail ? `${reason} (${detail})` : reason);
    this.reason = reason;
    this.detail = detail;
  }
}

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

/** Reads a body, but never more than `limit` bytes of it, whatever its headers say. */
async function readBytes(
  body: ReadableStream<Uint8Array> | null,
  limit: number,
): Promise<Uint8Array<ArrayBuffer> | 'too_large'> {
  const parts: Uint8Array[] = [];
  let size = 0;
  if (body) {
    const reader = body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => undefined);
        return 'too_large';
      }
      parts.push(part.value);
    }
  }
  const bytes = new Uint8Array(size);
  let position = 0;
  for (const part of parts) {
    bytes.set(part, position);
    position += part.byteLength;
  }
  return bytes;
}

function parseJson(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

// Receiving a notification (FR1) ---------------------------------------------------------------

/** The name of a source's secret: FEED_SECRET_RIKSDAGSMONITOR for riksdagsmonitor (FR7.1). */
export const secretName = (source: string) =>
  `FEED_SECRET_${source.toUpperCase().replaceAll('-', '_')}`;

async function isSigned(
  secret: string,
  timestamp: string,
  body: Uint8Array,
  signature: string,
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const start = encoder.encode(`${timestamp}.`);
  const message = new Uint8Array(start.byteLength + body.byteLength);
  message.set(start);
  message.set(body, start.byteLength);
  const given = Uint8Array.from(signature.match(/../g) ?? [], (pair) => parseInt(pair, 16));
  // Takes the same time whatever the signature is.
  return crypto.subtle.verify('HMAC', key, given, message);
}

async function notification(request: Request, around: FeedSurroundings): Promise<FeedAnswer> {
  /** The answer never says what was wrong (FR1.3). The log does. */
  const refuse = (why: string): FeedAnswer => {
    around.log.info(`notification refused: ${why}`);
    return answer(401, { error: 'refused' });
  };

  if (request.method !== 'POST') return refuse('not a POST');
  const body = await readBytes(request.body, MAX_NOTIFICATION_BYTES);
  if (body === 'too_large') return refuse('too large');
  const source = request.headers.get('X-Feed-Source') ?? '';
  if (source.length > 50 || !SOURCE_ID.test(source)) return refuse('no source');
  const secret = around.secret(secretName(source));
  if (!secret) return refuse(`no secret for ${source}`);
  if (secret.length < MIN_SECRET_LENGTH) {
    around.log.error(`${secretName(source)} has fewer than ${MIN_SECRET_LENGTH} characters`);
    return refuse(`no usable secret for ${source}`);
  }
  const timestamp = request.headers.get('X-Feed-Timestamp') ?? '';
  if (
    !/^\d{1,12}$/.test(timestamp) ||
    Math.abs(around.now() / 1000 - Number(timestamp)) > MAX_TIME_DIFFERENCE_S
  )
    return refuse(`wrong time from ${source}`);
  const signature = /^sha256=([0-9a-f]{64})$/i.exec(request.headers.get('X-Feed-Signature') ?? '');
  if (!signature?.[1] || !(await isSigned(secret, timestamp, body, signature[1])))
    return refuse(`wrong signature from ${source}`);

  // From here on the source is known to have sent it.
  let content: Record<string, unknown> | null;
  try {
    content = parseJson(body) as Record<string, unknown> | null;
  } catch {
    content = null;
  }
  const { event, id, version } = content ?? {};
  if (!EVENTS.includes(event) || !isAnalysisId(id) || !isVersion(version)) {
    around.log.error(`notification from ${source} has the wrong form`);
    return answer(400, { error: 'invalid' });
  }
  return {
    ...answer(202, { status: 'accepted' }),
    work: () => notified(source, id, version, around),
  };
}

/**
 * A notification only says that something has happened. What is stored is what the feed's own file
 * says, so an old notification can never bring back an old version (FR1.4).
 */
async function notified(
  sourceId: string,
  id: string,
  version: string,
  around: FeedSurroundings,
): Promise<void> {
  try {
    const source = (await around.repository.sources()).find((item) => item.id === sourceId);
    if (!source) {
      around.log.error(`${sourceId} has a secret but no row in editorial.sources`);
      return;
    }
    const { analyses } = await around.repository.known(source.id);
    const known = analyses.find((analysis) => analysis.id === id);
    if (known?.version === version) return;
    await receive(source, id, known, around);
  } catch (error) {
    // The hourly read catches up.
    around.log.error(`notification from ${sourceId} about ${id} failed: ${describe(error)}`);
  }
}

// Fetching (FR2) ---------------------------------------------------------------------------------

/** Fetches one file of a source's feed (FR2.1, NFR2). */
async function fetchFile(source: Source, path: string, around: FeedSurroundings): Promise<unknown> {
  let bytes: Uint8Array | 'too_large';
  try {
    const response = await around.fetch(`${source.feedUrl}/${path}`, {
      // A redirect comes back as its own status, and is then a failure.
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined);
      throw new ReceiveError('status', String(response.status));
    }
    bytes = await readBytes(response.body, MAX_FILE_BYTES);
  } catch (error) {
    if (error instanceof ReceiveError) throw error;
    const timedOut = (error as { name?: unknown } | null)?.name === 'TimeoutError';
    throw new ReceiveError('unreachable', timedOut ? 'timeout' : undefined);
  }
  if (bytes === 'too_large') throw new ReceiveError('too_large');
  try {
    return parseJson(bytes);
  } catch {
    throw new ReceiveError('format', 'json');
  }
}

/** Reads content with one of the readers in feedFormat.ts. */
function checked<T>(read: (value: unknown) => T, value: unknown): T {
  try {
    return read(value);
  } catch (error) {
    if (error instanceof FeedFormatError)
      throw new ReceiveError('format', error.message || undefined);
    throw error;
  }
}

/** Fetches, checks and stores one analysis. What goes wrong is recorded (FR2.5), never thrown. */
async function receive(
  source: Source,
  id: string,
  known: KnownAnalysis | undefined,
  around: FeedSurroundings,
): Promise<void> {
  try {
    const analysis = checked(readAnalysis, await fetchFile(source, `articles/${id}.json`, around));
    if (analysis.id !== id) throw new ReceiveError('wrong_id');
    if (analysis.status === 'published' && !hasText(analysis)) {
      // Without text it is none of those that Torgny receives (FR2.3).
      if (!known || known.withdrawn) return;
      throw new ReceiveError('no_text');
    }
    try {
      await around.repository.store(source.id, analysis);
    } catch (error) {
      throw new ReceiveError('not_stored', describe(error));
    }
  } catch (error) {
    const failure =
      error instanceof ReceiveError ? error : new ReceiveError('not_stored', describe(error));
    await recordFailure(source, id, failure, around);
  }
}

async function recordFailure(
  source: Source,
  id: string,
  { reason, detail, message }: ReceiveError,
  around: FeedSurroundings,
): Promise<void> {
  around.log.error(`${source.id} ${id}: ${message}`);
  try {
    await around.repository.recordFailure(source.id, id, reason, detail);
  } catch (error) {
    around.log.error(`${source.id} ${id}: the failure was not recorded: ${describe(error)}`);
  }
}

// The hourly read (FR2.2) --------------------------------------------------------------------------

async function inTurn<T>(items: T[], work: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

/** Whether an analysis in the index is one that Torgny should fetch now. */
function isWanted(entry: IndexEntry, known: KnownAnalysis | undefined): boolean {
  if (entry.version === known?.version) return false;
  if (entry.status === 'withdrawn') return known !== undefined;
  return entry.hasText || known?.withdrawn === false;
}

async function readSource(source: Source, around: FeedSurroundings): Promise<void> {
  const { repository, log } = around;
  try {
    const { analyses, failed } = await repository.known(source.id);
    const known = new Map(analyses.map((analysis) => [analysis.id, analysis]));
    let index;
    try {
      index = checked(readIndex, await fetchFile(source, 'index.json', around));
    } catch (error) {
      if (!(error instanceof ReceiveError)) throw error;
      log.error(`${source.id} index: ${error.message}`);
      await repository.recordFailedRead(source.id, error.reason, error.detail);
      return;
    }

    const wanted = index.entries.filter((entry) => isWanted(entry, known.get(entry.id)));
    await repository.recordRead(source.id, [
      ...wanted.map((entry) => entry.id),
      ...index.faults.map((fault) => fault.id),
    ]);
    await inTurn(index.faults, (fault) =>
      recordFailure(source, fault.id, new ReceiveError('format', fault.field), around),
    );

    // Those that failed the last time go last, so that they cannot stand in the way of new ones.
    const turn = new Map(failed.map((id, place) => [id, place + 1]));
    const next = wanted
      .map((entry) => entry.id)
      .sort((a, b) => (turn.get(a) ?? 0) - (turn.get(b) ?? 0))
      .slice(0, MAX_PER_READ);
    await inTurn(next, (id) => receive(source, id, known.get(id), around));
    log.info(`${source.id} read: ${next.length} of ${wanted.length} wanted were fetched`);
  } catch (error) {
    // Seen by editors as a read that did not happen (FR4.5).
    log.error(`${source.id} was not read: ${describe(error)}`);
  }
}

async function hourlyRead(key: string, around: FeedSurroundings): Promise<FeedAnswer> {
  if (!/^[0-9a-f]{64}$/.test(key) || !(await around.repository.isReadKey(key))) {
    around.log.info('hourly call refused: wrong key');
    return answer(401, { error: 'refused' });
  }
  const sources = await around.repository.sources();
  await Promise.all(sources.map((source) => readSource(source, around)));
  return answer(200, { status: 'read' });
}

/** Answers one request. The caller runs `work`, if there is any, after the answer (NFR4). */
export async function handleFeedRequest(
  request: Request,
  around: FeedSurroundings,
): Promise<FeedAnswer> {
  try {
    const key = request.headers.get('X-Feed-Read-Key');
    return await (key === null ? notification(request, around) : hourlyRead(key, around));
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return answer(500, { error: 'failed' });
  }
}
