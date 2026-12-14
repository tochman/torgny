// A local stand-in for the `articles` Supabase Edge Function, for the Lighthouse
// check (NFR3). It runs the real request handler over the sample site data, so the
// pages render as they do in production. Run with: node scripts/articles-stub-server.ts
// Local only: it binds to 127.0.0.1 and holds no secrets.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { handleArticlesRequest } from '../supabase/functions/_shared/articleHandler.ts';
import { SITE } from '../cypress/fixtures/site.ts';
import { createInMemoryRepository } from '../cypress/support/inMemoryRepository.ts';

const PORT = Number(process.env.ARTICLES_STUB_PORT ?? 54321);
const PATH = '/functions/v1/articles';
const MAX_BODY_BYTES = 16 * 1024;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const repository = createInMemoryRepository(SITE);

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
  if (path !== PATH) {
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
