// The logic of the function `commons-images` (US-0614): search Wikimedia Commons, copy a picked file
// into Torgny's own storage, and suggest search words. No Deno or Supabase imports: everything outside
// is given as a parameter, so that it can be tested without a network.
//
// The platform's own key check is off for this function, as for `write-draft`. The sign-in is checked
// here, and the database checks that the person is an editor right now, before anything else (NFR1).
import {
  CommonsError,
  type Fetch,
  askCommons,
  fetchFile,
  fileUrl,
  readFile,
  readResults,
  searchUrl,
} from './commons.ts';
import {
  type HelpBudget,
  type Helper,
  type Language,
  type NoHelp,
  altRequest,
  help,
  readAlt,
  readWords,
  toBase64,
  wordsRequest,
} from './imageHelp.ts';

const MAX_REQUEST_BYTES = 2_000;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** As the stored copy's name says. PNG cannot be drawn again here: the tool does that (FR2.1). */
const STORED_TYPES = ['image/jpeg', 'image/webp'];

export type Wanted =
  | { action: 'search'; words: string; offset: number }
  | { action: 'pick'; title: string; language: Language }
  | { action: 'suggest'; articleId: string };

/** What search words are suggested from (FR4.1). The fields of a draft may still be empty. */
export interface CallerArticle {
  headline: string | null;
  standfirst: string | null;
  language: string | null;
}

export interface CommonsRepository {
  /** Null when the person is not an editor right now. Else the article, when one is asked for. */
  caller(editor: string, articleId?: string): Promise<{ article: CallerArticle | null } | null>;
  budget(editor: string): HelpBudget;
}

/** Only ever given ids, titles and reasons: never a key or an article's text. */
export interface CommonsLog {
  info(message: string): void;
  error(message: string): void;
}

export interface CommonsSurroundings {
  signedIn: (token: string) => Promise<string | null>;
  repository: CommonsRepository;
  fetch: Fetch;
  /** Null when no key to the AI service is set. */
  helper: () => Helper | null;
  /** Stores a JPEG or WebP file in the bucket `images` and gives its public address. */
  store: (bytes: Uint8Array, type: string) => Promise<string>;
  log: CommonsLog;
}

const answer = (status: number, body: Record<string, unknown>): Response =>
  Response.json(body, { status });
const outcome = (name: string, more: Record<string, unknown> = {}) =>
  answer(200, { outcome: name, ...more });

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

/** One line of words, or a title: no control characters, not blank, not too long. */
const isLine = (value: unknown, longest: number): value is string =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  value.length <= longest &&
  !/\p{Cc}/u.test(value);

export function toWanted(body: string | null): Wanted | null {
  let content: Record<string, unknown> | null;
  try {
    content = JSON.parse(body ?? '') as Record<string, unknown> | null;
  } catch {
    return null;
  }
  const { action, words, offset = 0, title, language = 'sv', articleId } = content ?? {};
  if (action === 'search' && isLine(words, 200)) {
    if (typeof offset !== 'number' || !Number.isInteger(offset) || offset < 0 || offset > 1_000)
      return null;
    return { action, words: words.trim(), offset };
  }
  if (action === 'pick' && isLine(title, 300) && (language === 'sv' || language === 'en')) {
    return { action, title: title.trim(), language };
  }
  if (action === 'suggest' && typeof articleId === 'string' && UUID.test(articleId)) {
    return { action, articleId };
  }
  return null;
}

async function search(wanted: Extract<Wanted, { action: 'search' }>, around: CommonsSurroundings) {
  const { results, next } = readResults(
    await askCommons(searchUrl(wanted.words, wanted.offset), around.fetch),
  );
  return outcome('found', { results, next });
}

async function pick(
  editor: string,
  wanted: Extract<Wanted, { action: 'pick' }>,
  around: CommonsSurroundings,
) {
  const file = readFile(await askCommons(fileUrl(wanted.title), around.fetch));
  const fetched = await fetchFile(file.fileUrl, around.fetch);

  const alt = await help(
    altRequest(file, wanted.language, fetched),
    around.helper(),
    around.repository.budget(editor),
    readAlt,
    around.log.info,
  );
  const picked = {
    credit: file.credit,
    sourceUrl: file.pageUrl,
    alt: alt.ok ? alt.value : null,
    noHelp: alt.ok ? null : alt.reason,
  };
  if (!STORED_TYPES.includes(fetched.type)) {
    // A PNG: the tool draws it again as WebP or JPEG and stores it, as an uploaded file (FR2.1).
    return outcome('picked', { ...picked, png: toBase64(fetched.bytes) });
  }
  let url: string;
  try {
    url = await around.store(fetched.bytes, fetched.type);
  } catch (error) {
    around.log.error(`storing failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    return outcome('not_stored');
  }
  around.log.info(`stored a copy of ${file.title}`);
  return outcome('picked', { ...picked, url });
}

async function suggest(editor: string, article: CallerArticle | null, around: CommonsSurroundings) {
  // A new article that has not been saved, or has no headline yet, gives nothing to go on.
  if (!article?.headline) return outcome('no_help', { reason: 'ai_failed' satisfies NoHelp });
  const words = await help(
    wordsRequest(
      article.headline,
      article.standfirst ?? '',
      article.language === 'en' ? 'en' : 'sv',
    ),
    around.helper(),
    around.repository.budget(editor),
    (text) => {
      const found = readWords(text);
      return found.length > 0 ? found : null;
    },
    around.log.info,
  );
  return words.ok
    ? outcome('suggested', { words: words.value })
    : outcome('no_help', { reason: words.reason });
}

async function handle(request: Request, around: CommonsSurroundings): Promise<Response> {
  if (request.method !== 'POST') return answer(405, { error: 'method' });
  const wanted = toWanted(await readText(request.body));

  const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  const editor = token ? await around.signedIn(token) : null;
  if (!editor) {
    around.log.info('refused: not signed in');
    return answer(401, { error: 'refused' });
  }
  if (!wanted) return answer(400, { error: 'invalid' });

  const caller = await around.repository.caller(
    editor,
    wanted.action === 'suggest' ? wanted.articleId : undefined,
  );
  if (!caller) {
    around.log.info('refused: not an editor');
    return answer(403, { error: 'refused' });
  }

  try {
    if (wanted.action === 'search') return await search(wanted, around);
    if (wanted.action === 'pick') return await pick(editor, wanted, around);
    return await suggest(editor, caller.article, around);
  } catch (error) {
    if (!(error instanceof CommonsError)) throw error;
    around.log.info(`${wanted.action}: ${error.failure}`);
    return outcome(error.failure);
  }
}

/** Answers one request. Whatever goes wrong is an answer, never an exception. */
export async function handleCommonsRequest(
  request: Request,
  around: CommonsSurroundings,
): Promise<Response> {
  try {
    return await handle(request, around);
  } catch (error) {
    around.log.error(`request failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    return answer(500, { error: 'failed' });
  }
}
