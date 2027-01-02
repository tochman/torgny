// A local stand-in for the `articles` Supabase Edge Function, for the Lighthouse
// check (NFR3). It runs the real request handler over the sample site data, so the
// pages render as they do in production. Run with: node scripts/articles-stub-server.ts
// Local only: it binds to 127.0.0.1 and holds no secrets.
import { existsSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { handleArticlesRequest } from '../supabase/functions/_shared/articleHandler.ts';
import {
  handlePicturesRequest,
  type PicturesRepository,
} from '../supabase/functions/_shared/picturesHandler.ts';
import { SITE } from '../cypress/fixtures/site.ts';
import { createClapsStub } from '../cypress/support/clapsStub.ts';
import { createInMemoryRepository } from '../cypress/support/inMemoryRepository.ts';

const PORT = Number(process.env.ARTICLES_STUB_PORT ?? 54321);
const PATH = '/functions/v1/articles';
/** An article's claps, so that what they cost is measured too (US-0311 NFR2). */
const CLAPS_PATH = '/functions/v1/claps';
const answerClaps = createClapsStub();
const MAX_BODY_BYTES = 16 * 1024;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// The article that Lighthouse opens has a contributor's own pictures (US-0201), so that the time to load them
// is measured. They are sent by the real function's code. On the site they are at /bilder/ (vite.config.ts).
const PICTURES_PATH = '/functions/v1/pictures/';
const SAMPLE = '/images/sample/turbines.webp';
const NAME = '8f0e1c52-3b7a-4d7e-9a51-0c2f6d9b1e34';
const PICTURE = `/bilder/${NAME}/${NAME}.webp`;
const MEASURED = 'europas-energipolitik-kraver-nya-prioriteringar';
const pictureFile = new Blob([readFileSync(new URL(`../public${SAMPLE}`, import.meta.url))]);
const picturesRepository: PicturesRepository = {
  isPublic: async (text, picture) => `/bilder/${text}/${picture}` === PICTURE,
  file: async () => pictureFile,
  begin: async () => null,
  remove: async () => 0,
  removeImages: async () => 0,
  finish: async () => undefined,
  late: async () => false,
};

const repository = createInMemoryRepository({
  ...SITE,
  articles: SITE.articles.map((article) =>
    article.slug === MEASURED
      ? { ...article, lead_image_url: PICTURE, body: article.body.replaceAll(SAMPLE, PICTURE) }
      : article,
  ),
});

// Netlify's image service (src/lib/pictureSizes.ts). The smaller pictures were made by the real service, so that
// their size is right. A size that is not saved here is answered with the whole picture, which is slower.
const IMAGES_PATH = '/.netlify/images';

function sendSmallerPicture(query: URLSearchParams, res: ServerResponse) {
  const name = /^\/images\/sample\/([a-z-]+)\.webp$/.exec(query.get('url') ?? '')?.[1];
  if (!name) {
    send(res, 404, { error: 'Not found.' });
    return;
  }
  const size = [query.get('w'), query.get('h')].filter((side) => /^\d+$/.test(side ?? '')).join('x');
  const smaller = new URL(`./lighthouse-pictures/${name}-${size}.webp`, import.meta.url);
  const isSaved = existsSync(smaller);
  if (!isSaved) console.warn(`articles stub: no ${name}-${size}.webp, sending the whole picture`);
  res.writeHead(200, { 'Content-Type': 'image/webp' });
  res.end(readFileSync(isSaved ? smaller : new URL(`../public/images/sample/${name}.webp`, import.meta.url)));
}

async function sendPicture(path: string, res: ServerResponse) {
  const { response } = await handlePicturesRequest(new Request(`http://127.0.0.1${path}`), {
    repository: picturesRepository,
    log: console,
  });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request body too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = createServer((req, res) => {
  const path = (req.url ?? '').split('?')[0];
  if (req.method === 'GET' && path?.startsWith(PICTURES_PATH)) {
    sendPicture(path, res).catch((error: unknown) => {
      console.error('articles stub: a picture failed', error);
      res.destroy();
    });
    return;
  }
  if (req.method === 'GET' && path === IMAGES_PATH) {
    sendSmallerPicture(new URL(req.url ?? '', 'http://127.0.0.1').searchParams, res);
    return;
  }
  if (path !== PATH && path !== CLAPS_PATH) {
    send(res, 404, { error: 'Not found.' });
    return;
  }
  if (req.method === 'OPTIONS') {
    send(res, 204);
    return;
  }
  if (req.method !== 'POST') {
    send(res, 405, { error: 'Method not allowed.' });
    return;
  }
  readBody(req)
    .then((text) => {
      let input: unknown;
      try {
        input = text === '' ? null : JSON.parse(text);
      } catch {
        send(res, 400, { error: 'Request body must be JSON.' });
        return;
      }
      if (path === CLAPS_PATH) {
        send(res, 200, answerClaps(input));
        return;
      }
      return handleArticlesRequest(input, repository, console).then((response) => send(res, response.status, response.body));
    })
    .catch((error: unknown) => {
      console.error('articles stub: request failed', error);
      if (!res.headersSent) send(res, 500, { error: 'Internal error.' });
    });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`articles stub listening on http://127.0.0.1:${PORT}${PATH}`);
});
