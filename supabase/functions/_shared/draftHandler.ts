// The logic of the function `write-draft`: an editor asks for a draft, and Claude writes it in the
// background (US-0711, FR2, NFR4). No Deno or Supabase imports: everything outside is given as a
// parameter, so that it can be tested without a network.
//
// The platform's own key check is off for this function. The sign-in is checked here, and the
// database checks that the person is an editor right now. Nothing is written before both have passed.
import {
  NO_USAGE,
  UNKNOWN_USAGE,
  type Usage,
  type Writer,
  type WriterFailure,
} from './claudeWriter.ts';
import { type Draft, DraftFormatError, readDraft } from './draftFormat.ts';
import {
  type Reference,
  type WritingRequest,
  referencesOf,
  writingRequest,
} from './draftPrompt.ts';
import type { EditorialLine, LineLanguage } from './editorialLine.ts';
import { type FeedAnalysis, isVersion } from './feedFormat.ts';
import type { Attitudes } from './partyAttitudes.ts';

const MAX_REQUEST_BYTES = 1_000;
/** For everything that is sent to the writer. The analyses so far are about 50,000 bytes. */
const MAX_WRITING_BYTES = 200_000;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Which version of which analysis, and in which language. */
export interface Wanted {
  analysisId: string;
  version: string;
  language: LineLanguage;
}

/** Why the database says no (editorial.draft_refusal, draft_start). */
export type Refusal =
  | 'refused'
  | 'not_found'
  | 'new_version'
  | 'withdrawn'
  | 'not_selected'
  | 'no_evidence'
  | 'running'
  | 'budget';

export type DraftFailure = WriterFailure | 'not_stored';

/** What a draft is written from. */
export interface Material {
  sourceName: string;
  content: FeedAnalysis;
  /** The newest attitudes to the parties with their version, or null before any are saved (US-0713). */
  attitudes: { version: number; values: Attitudes } | null;
}

export interface DraftRepository {
  material(
    editor: string,
    wanted: Wanted,
  ): Promise<{ outcome: Refusal } | ({ outcome: 'ready' } & Material)>;
  start(
    editor: string,
    wanted: Wanted,
    terms: { lineVersion: number; attitudesVersion: number; model: string; maxCostUsd: number },
  ): Promise<{ outcome: Refusal } | { outcome: 'started'; id: string }>;
  /** False when the attempt is no longer waiting: then nothing is to be written. */
  writing(run: string): Promise<boolean>;
  /** The id of the article, or null when the attempt had been given up. */
  finish(run: string, draft: Draft, usage: Usage): Promise<string | null>;
  fail(run: string, failure: DraftFailure, detail: string | undefined, usage: Usage): Promise<void>;
}

/** Only ever given ids and reasons: never a text, a name or a key (NFR3). */
export interface DraftLog {
  info(message: string): void;
  error(message: string): void;
}

export interface DraftSurroundings {
  repository: DraftRepository;
  /** The id of the person that a sign-in belongs to, or null when it is not valid. */
  signedIn: (token: string) => Promise<string | null>;
  /** The key to the AI service, when the product owner has set one. */
  key: () => string | undefined;
  writer: (key: string) => Writer;
  line: EditorialLine;
  log: DraftLog;
}

export interface DraftAnswer {
  response: Response;
  /** The writing itself, once the answer has been sent (FR2.4). Never rejects. */
  work?: () => Promise<void>;
}

const answer = (status: number, body: Record<string, unknown>): DraftAnswer => ({
  response: Response.json(body, { status }),
});
/** Every answer to an editor who is allowed to ask: what happened, or why nothing did. */
const outcome = (name: string): DraftAnswer => answer(200, { outcome: name });

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

/** Reads a request's body, but never more than the limit, whatever its headers say. */
async function readText(body: ReadableStream<Uint8Array> | null): Promise<string | null> {
  if (!body) return null;
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let text = '';
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > MAX_REQUEST_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text;
}

function toWanted(body: string | null): Wanted | null {
  let content: Record<string, unknown> | null;
  try {
    content = JSON.parse(body ?? '') as Record<string, unknown> | null;
  } catch {
    return null;
  }
  const { analysisId, version, language } = content ?? {};
  if (typeof analysisId !== 'string' || !UUID.test(analysisId) || !isVersion(version)) return null;
  if (language !== 'sv' && language !== 'en') return null;
  return { analysisId, version, language };
}

const sizeOf = ({ instructions, material }: WritingRequest) =>
  new TextEncoder().encode(instructions + material).byteLength;

async function ask(request: Request, around: DraftSurroundings): Promise<DraftAnswer> {
  const { repository, line, log } = around;
  if (request.method !== 'POST') return answer(405, { error: 'method' });
  const wanted = toWanted(await readText(request.body));

  const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  const editor = token ? await around.signedIn(token) : null;
  if (!editor) {
    log.info('refused: not signed in');
    return answer(401, { error: 'refused' });
  }
  if (!wanted) return answer(400, { error: 'invalid' });

  const found = await repository.material(editor, wanted);
  if (found.outcome === 'refused') {
    log.info('refused: not an editor');
    return answer(403, { error: 'refused' });
  }
  if (found.outcome !== 'ready') return outcome(found.outcome);

  const key = around.key()?.trim();
  if (!key) return outcome('not_set_up');
  if (line.approvedOn === null) return outcome('line_not_approved');
  const { attitudes } = found;
  if (!attitudes) return outcome('no_attitudes');

  const writing = writingRequest(
    found.content,
    found.sourceName,
    line,
    attitudes.values,
    wanted.language,
  );
  if (sizeOf(writing) > MAX_WRITING_BYTES) return outcome('too_large');
  const writer = around.writer(key);
  const started = await repository.start(editor, wanted, {
    lineVersion: line.version,
    attitudesVersion: attitudes.version,
    model: writer.model,
    maxCostUsd: writer.highestCost(writing),
  });
  if (started.outcome === 'refused') return answer(403, { error: 'refused' });
  if (started.outcome !== 'started') return outcome(started.outcome);
  log.info(`${started.id} started for ${wanted.analysisId} ${wanted.version} ${wanted.language}`);
  return {
    ...outcome('started'),
    work: () => write(started.id, writing, referencesOf(found.content), writer, around),
  };
}

/** Writes one draft. However it ends, the attempt says so, or is given up after 8 minutes (FR2.7). */
async function write(
  run: string,
  writing: WritingRequest,
  references: Map<string, Reference>,
  writer: Writer,
  { repository, log }: DraftSurroundings,
): Promise<void> {
  let usage = NO_USAGE;
  const fail = async (failure: DraftFailure, detail?: string) => {
    log.error(`${run} failed: ${failure}${detail ? ` (${detail})` : ''}`);
    try {
      await repository.fail(run, failure, detail, usage);
    } catch (error) {
      log.error(`${run}: the failure was not recorded: ${describe(error)}`);
    }
  };

  try {
    if (!(await repository.writing(run))) {
      log.info(`${run} is no longer waiting`);
      return;
    }
    usage = UNKNOWN_USAGE;
    const written = await writer.write(writing);
    usage = written.usage;
    if (!written.ok) return await fail(written.failure, written.detail);

    let draft: Draft;
    try {
      draft = readDraft(written.content, references);
    } catch (error) {
      if (!(error instanceof DraftFormatError)) throw error;
      return await fail('invalid_answer', error.message);
    }
    const article = await repository.finish(run, draft, usage);
    log.info(article ? `${run} finished as ${article}` : `${run} had been given up`);
  } catch (error) {
    await fail('not_stored', describe(error));
  }
}

/** Answers one request. The caller runs `work`, if there is any, after the answer (FR2.4). */
export async function handleDraftRequest(
  request: Request,
  around: DraftSurroundings,
): Promise<DraftAnswer> {
  try {
    return await ask(request, around);
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return answer(500, { error: 'failed' });
  }
}
