// Searching Wikimedia Commons and fetching a picked file, for the function `commons-images` (US-0614).
// No Deno or Supabase imports: the network is given as a parameter, so that it can be tested without one.
// Everything that comes from Commons is data: it is checked here and never followed as an address
// unless it is a file on upload.wikimedia.org (NFR3).

/** Who Torgny is, in every call to Wikimedia (NFR2). Torgny's name and site, no personal data. */
export const USER_AGENT = 'Torgny/1.0 (https://torgnymagasin.se)';
export const PAGE_SIZE = 12;
/** Wide enough for a lead image (assumption in the requirements). */
export const FILE_WIDTH = 1600;
/** What the search dialog shows of each result (NFR2: thumbnails at the size it needs). */
export const LIST_WIDTH = 330;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const API = 'https://commons.wikimedia.org/w/api.php';
const PAGE = 'https://commons.wikimedia.org/wiki/';
const TIME_LIMIT_MS = 15_000;
/** The credit field in the database takes 300 characters. */
const MAX_AUTHOR = 150;

/** busy: Commons is busy or does not answer (FR5.1). The others concern one file (NFR3, FR1.4). */
export type CommonsFailure = 'busy' | 'not_found' | 'not_free' | 'not_allowed' | 'too_large';

export class CommonsError extends Error {
  constructor(readonly failure: CommonsFailure) {
    super(`commons: ${failure}`);
    this.name = 'CommonsError';
  }
}

/** One result as the tool shows it (FR1.2, FR1.4). */
export interface CommonsResult {
  title: string;
  thumbUrl: string;
  pageUrl: string;
  /** Null when it cannot be read: the result can then not be picked (FR1.4). */
  author: string | null;
  licence: string | null;
  available: boolean;
}

/** One file with what it takes to store and credit it (FR2.1, FR3.1). */
export interface CommonsFile {
  title: string;
  /** A file on upload.wikimedia.org, at most FILE_WIDTH wide. */
  fileUrl: string;
  pageUrl: string;
  description: string;
  credit: string;
}

// Reading what Commons says -----------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** The text of a piece of Commons markup, without tags (FR3.1). */
export function plainText(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
      if (name.startsWith('#')) {
        const code =
          name[1] === 'x' || name[1] === 'X'
            ? parseInt(name.slice(2), 16)
            : parseInt(name.slice(1), 10);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
      }
      return ENTITIES[name.toLowerCase()] ?? entity;
    })
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();
}

/**
 * The licence as it is shown in the credit, or null when it is not one that Torgny may use: public
 * domain, CC0, CC BY or CC BY-SA in any version (FR1.4).
 */
export function freeLicence(shortName: string): string | null {
  const name = plainText(shortName);
  if (/^cc0\b/i.test(name)) return 'CC0';
  if (/^(public domain|pd\b)/i.test(name)) return 'Public domain';
  if (/^cc by(-sa)? \d(\.\d)?( [a-z]{2,3})?$/i.test(name))
    return name.replace(/^cc by(-sa)?/i, (mark) => mark.toUpperCase());
  return null;
}

/** "Foto: <author>, <licence>, via Wikimedia Commons" (FR3.1). */
export function creditOf(author: string, licence: string): string {
  const short = author.length > MAX_AUTHOR ? `${author.slice(0, MAX_AUTHOR - 1)}…` : author;
  return `Foto: ${short}, ${licence}, via Wikimedia Commons`;
}

/**
 * The file's page on Commons. Parentheses are written as codes, so that the address can stand in the
 * text's link format (FR3.4).
 */
export function pageUrlOf(title: string): string {
  const name = title.replace(/^File:/, '').replaceAll(' ', '_');
  return `${PAGE}File:${encodeURIComponent(name).replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
}

/**
 * The address to fetch a file from, or null when it is anywhere but upload.wikimedia.org. Commons
 * gives thumbnails on thumb.wikimedia.org, which serves the same path as upload.wikimedia.org.
 */
export function allowedFileUrl(address: string): string | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  if (url.hostname === 'thumb.wikimedia.org') url.hostname = 'upload.wikimedia.org';
  if (url.hostname !== 'upload.wikimedia.org') return null;
  url.search = '';
  url.hash = '';
  return url.toString();
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const metadata = (info: Json, name: string): string => {
  const field = isObject(info.extmetadata) ? info.extmetadata[name] : undefined;
  return isObject(field) ? text(field.value) : '';
};

interface Page {
  title: string;
  index: number;
  info: Json;
}

function pagesOf(answer: unknown): Page[] {
  if (!isObject(answer)) throw new CommonsError('busy');
  const query = isObject(answer.query) ? answer.query : {};
  const pages = Array.isArray(query.pages) ? query.pages : [];
  return pages
    .filter(isObject)
    .map((page) => ({
      title: text(page.title),
      index: typeof page.index === 'number' ? page.index : 0,
      info: Array.isArray(page.imageinfo) && isObject(page.imageinfo[0]) ? page.imageinfo[0] : {},
    }))
    .filter(({ title, info }) => title.startsWith('File:') && FILE_TYPES.includes(text(info.mime)))
    .sort((a, b) => a.index - b.index);
}

function authorAndLicence(info: Json) {
  const author = plainText(metadata(info, 'Artist')) || null;
  const licence = freeLicence(metadata(info, 'LicenseShortName'));
  return { author, licence };
}

/** The results of one search, and where the next ones start, if there are more (FR1.2–FR1.5). */
export function readResults(answer: unknown): { results: CommonsResult[]; next: number | null } {
  const results = pagesOf(answer).flatMap(({ title, info }): CommonsResult[] => {
    const thumbUrl = allowedFileUrl(text(info.thumburl));
    if (!thumbUrl) return [];
    const { author, licence } = authorAndLicence(info);
    return [
      {
        title: title.replace(/^File:/, ''),
        thumbUrl,
        pageUrl: pageUrlOf(title),
        author,
        licence,
        available: author !== null && licence !== null,
      },
    ];
  });
  const more =
    isObject(answer) && isObject(answer.continue) ? answer.continue.gsroffset : undefined;
  return { results, next: typeof more === 'number' ? more : null };
}

/** One file, checked again on the server: the tool's own word for its licence is never taken (FR1.4). */
export function readFile(answer: unknown): CommonsFile {
  const [page] = pagesOf(answer);
  if (!page) throw new CommonsError('not_found');
  const { author, licence } = authorAndLicence(page.info);
  if (!author || !licence) throw new CommonsError('not_free');
  const fileUrl = allowedFileUrl(text(page.info.thumburl) || text(page.info.url));
  if (!fileUrl) throw new CommonsError('not_allowed');
  return {
    title: page.title.replace(/^File:/, ''),
    fileUrl,
    pageUrl: pageUrlOf(page.title),
    description: plainText(metadata(page.info, 'ImageDescription')).slice(0, 1000),
    credit: creditOf(author, licence),
  };
}

// Addresses -----------------------------------------------------------------------------------------

const IMAGE_INFO = {
  prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata',
  iiextmetadatafilter: 'Artist|LicenseShortName|ImageDescription',
  iiextmetadatalanguage: 'sv',
};

function apiUrl(values: Record<string, string>): string {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    ...IMAGE_INFO,
    ...values,
  }).toString();
  return url.toString();
}

/** One search: only files on Commons itself, 12 at a time (FR1.2, FR1.3, FR1.5). */
export function searchUrl(words: string, offset: number): string {
  return apiUrl({
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${words} filetype:bitmap`,
    gsrlimit: String(PAGE_SIZE),
    gsroffset: String(offset),
    iiurlwidth: String(LIST_WIDTH),
  });
}

/** One file by its title, with a thumbnail for the lead image (FR2.1). */
export function fileUrl(title: string): string {
  return apiUrl({ titles: `File:${title.replace(/^File:/, '')}`, iiurlwidth: String(FILE_WIDTH) });
}

// The network ----------------------------------------------------------------------------------------

export type Fetch = typeof fetch;

const isBusy = (answer: unknown) =>
  isObject(answer) &&
  isObject(answer.error) &&
  /busy|maxlag|ratelimited|readonly/i.test(text(answer.error.code));

/** Asks Commons once, and once more when it is busy or has a fault (FR5.1). */
export async function askCommons(address: string, send: Fetch): Promise<unknown> {
  for (let attempt = 1; ; attempt += 1) {
    let answer: unknown = null;
    try {
      const response = await send(address, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(TIME_LIMIT_MS),
      });
      if (response.ok) answer = await response.json();
      else if (response.status < 500 && response.status !== 429) throw new CommonsError('busy');
    } catch (error) {
      if (error instanceof CommonsError) throw error;
      // No answer, or not JSON: the same as busy.
    }
    if (answer !== null && !isBusy(answer)) {
      if (isObject(answer) && isObject(answer.error)) throw new CommonsError('busy');
      return answer;
    }
    if (attempt === 2) throw new CommonsError('busy');
  }
}

/** Reads at most `limit` bytes, whatever the headers say. */
async function readBytes(body: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      throw new CommonsError('too_large');
    }
    parts.push(part.value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.byteLength;
  }
  return bytes;
}

/**
 * Fetches a file from upload.wikimedia.org only, follows no other address, and takes only JPEG, PNG
 * or WebP of at most 15 MB (NFR3). Busy or a fault: once more (FR5.1).
 */
export async function fetchFile(
  address: string,
  send: Fetch,
): Promise<{ bytes: Uint8Array; type: string }> {
  const allowed = allowedFileUrl(address);
  if (!allowed) throw new CommonsError('not_allowed');
  for (let attempt = 1; ; attempt += 1) {
    let response: Response | null = null;
    try {
      response = await send(allowed, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'manual',
        signal: AbortSignal.timeout(TIME_LIMIT_MS),
      });
    } catch {
      // No answer: as busy.
    }
    if (response && (response.ok || (response.status < 500 && response.status !== 429))) {
      if (!response.ok || !response.body) throw new CommonsError('not_allowed');
      const type =
        (response.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
      if (!FILE_TYPES.includes(type)) throw new CommonsError('not_allowed');
      if (Number(response.headers.get('content-length') ?? 0) > MAX_FILE_BYTES) {
        throw new CommonsError('too_large');
      }
      return { bytes: await readBytes(response.body, MAX_FILE_BYTES), type };
    }
    if (attempt === 2) throw new CommonsError('busy');
  }
}
