// The logic of the function `pictures`: shows readers the pictures in contributors' published texts, and
// deletes files that nothing uses (US-0201). No Deno or Supabase imports: everything outside is given as a
// parameter, so that it can be tested without a network.
//
// Anybody may call it. The database is asked at every request whether the picture is public right now, and
// every refusal is the same, so that nobody can find out what exists (pictures NFR1.42).
import { readContent } from './contactHandler.ts';

const MAX_REQUEST_BYTES = 1_000;
const ID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const PICTURE_PATH = new RegExp(`/pictures/(${ID})/(${ID}\\.(jpg|webp))$`);
const TYPES: Record<string, string> = { jpg: 'image/jpeg', webp: 'image/webp' };

/** A file is never read as a page, whatever is in it (pictures NFR1.41). */
const SAFE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; sandbox",
};
/** Together at most five minutes after a picture stops being public (pictures NFR2.9). */
const SHOWN_HEADERS = {
  ...SAFE_HEADERS,
  'Cache-Control': 'public, max-age=180',
  'Netlify-CDN-Cache-Control': 'public, max-age=120',
  'X-Torgny-Pictures': 'shown',
};
const NOT_SAVED_HEADERS = {
  ...SAFE_HEADERS,
  'Cache-Control': 'no-store',
  'Netlify-CDN-Cache-Control': 'no-store',
};

export interface PicturesRepository {
  /** Whether a published article shows the picture right now. */
  isPublic(text: string, picture: string): Promise<boolean>;
  /** The file, or null when there is none. */
  file(text: string, picture: string): Promise<Blob | null>;
  /**
   * Begins a cleaning: the contributors' files that nothing uses, and the files in Torgny's open storage that deleted
   * texts left. An older database does not give the second list. Null when none is due.
   */
  begin(): Promise<{ run: number; names: string[]; images?: string[] } | null>;
  /** Deletes contributors' files and says how many they were. */
  remove(names: string[]): Promise<number>;
  /** The same in Torgny's open storage. */
  removeImages(names: string[]): Promise<number>;
  finish(run: number, files: number): Promise<void>;
  /** Whether no cleaning has succeeded for three days. */
  late(): Promise<boolean>;
}

export interface PicturesSurroundings {
  repository: PicturesRepository;
  /** Only ever given codes and numbers: never an address (pictures NFR4.14). */
  log: { info(message: string): void; error(message: string): void };
}

export interface PicturesAnswer {
  response: Response;
  /** The cleaning, once the answer has been given. Never rejects. */
  work?: () => Promise<void>;
}

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

const refusal = (status: 404 | 502): PicturesAnswer => ({
  response: new Response(null, {
    status,
    headers: { ...NOT_SAVED_HEADERS, 'X-Torgny-Pictures': status === 404 ? 'none' : 'failed' },
  }),
});

const answer = (status: number, body: Record<string, unknown>): PicturesAnswer => ({
  response: Response.json(body, { status, headers: NOT_SAVED_HEADERS }),
});

async function show(
  request: Request,
  { repository }: PicturesSurroundings,
): Promise<PicturesAnswer> {
  const [, text, picture, ending] = PICTURE_PATH.exec(new URL(request.url).pathname) ?? [];
  if (!text || !picture || !ending) return refusal(404);
  if (!(await repository.isPublic(text, picture))) return refusal(404);
  const file = await repository.file(text, picture);
  if (!file) return refusal(404);
  return {
    // The type is given here, so that the file's own is never used.
    response: new Response(file, {
      headers: { ...SHOWN_HEADERS, 'Content-Type': TYPES[ending] as string },
    }),
  };
}

async function clean({ repository, log }: PicturesSurroundings): Promise<void> {
  try {
    const due = await repository.begin();
    if (!due) return log.info('no cleaning is due');
    const { names, images = [] } = due;
    const files =
      (names.length > 0 ? await repository.remove(names) : 0) +
      (images.length > 0 ? await repository.removeImages(images) : 0);
    await repository.finish(due.run, files);
    log.info(`cleaned: ${files} files`);
  } catch (error) {
    // The run is not recorded as done, so the next night tries again.
    log.error(`the cleaning failed: ${describe(error)}`);
  }
}

async function ask(request: Request, around: PicturesSurroundings): Promise<PicturesAnswer> {
  if (request.method === 'GET' || request.method === 'HEAD') return show(request, around);
  if (request.method !== 'POST') return refusal(404);
  const { action } = await readContent(request, MAX_REQUEST_BYTES);
  switch (action) {
    case 'clean':
      return { ...answer(202, { outcome: 'received' }), work: () => clean(around) };
    case 'late':
      return answer(200, { late: await around.repository.late() });
    default:
      return answer(400, { error: 'invalid' });
  }
}

/** Answers one request. The caller runs `work`, if there is any, after the answer. */
export async function handlePicturesRequest(
  request: Request,
  around: PicturesSurroundings,
): Promise<PicturesAnswer> {
  try {
    return await ask(request, around);
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return refusal(502);
  }
}
