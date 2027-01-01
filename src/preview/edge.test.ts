import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';
import netlifyToml from '../../netlify.toml?raw';
import { sv } from '../i18n/dictionaries';
import { makeArticleRow } from '../test/factories';
import linkPreview, { config } from './edge';

const request = (path: string, method = 'GET') =>
  new Request(`https://torgny.example${path}`, { method });

const page = (body = indexHtml, init: ResponseInit = {}) =>
  new Response(body, {
    ...init,
    headers: {
      'content-type': 'text/html; charset=UTF-8',
      'cache-control': 'public,max-age=0,must-revalidate',
      etag: '"abc"',
      'content-length': '900',
      'strict-transport-security': 'max-age=31536000',
      ...init.headers,
    },
  });

const run = (path: string, response: Response, method?: string) =>
  linkPreview(request(path, method), { next: () => Promise.resolve(response) });

/** Asks as Facebook does. The file server answers with a part only when it is asked for one. */
const runInPart = (path: string) => {
  const original = new Request(request(path), { headers: { Range: 'bytes=0-524287' } });
  return linkPreview(original, {
    next: (asked = original) =>
      Promise.resolve(
        asked.headers.has('range')
          ? page(indexHtml.slice(0, 200), {
              status: 206,
              headers: { 'content-range': `bytes 0-199/${indexHtml.length}` },
            })
          : page(),
      ),
  });
};

const api = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', api);
  vi.stubEnv('VITE_SUPABASE_URL', 'https://project.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-key');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  api.mockReset();
});

describe('the edge function', () => {
  it('writes the article into the first HTML and keeps the page (FR1.1)', async () => {
    api.mockResolvedValue(Response.json({ article: makeArticleRow() }));
    const response = await run('/articles/x', page());
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain('content="Skribent: Europas energipolitik kräver nya prioriteringar"');
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('<script type="module"');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/name="description"/g)).toHaveLength(1);
  });

  it.each([
    ['an article', '/articles/x', 'Skribent: Europas energipolitik kräver nya prioriteringar'],
    ['the front page', '/', sv['home.title']],
  ])('sends the whole of %s when a part is asked for (US-0002)', async (_, path, title) => {
    api.mockImplementation(() => Promise.resolve(Response.json({ article: makeArticleRow() })));
    const response = await runInPart(path);
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-range')).toBeNull();
    expect(html).toContain(`<meta property="og:title" content="${title}"`);
    expect(html).toBe(await (await run(path, page())).text());
  });

  it('sends the whole page when a part is asked for and the article cannot be fetched (US-0002)', async () => {
    api.mockRejectedValue(new TypeError('offline'));
    const response = await runInPart('/articles/x');
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('/images/link-preview.jpg');
  });

  it('keeps the headers, except those of the old page, and sets the security headers (NFR2)', async () => {
    const { headers } = await run('/', page());
    expect(headers.get('strict-transport-security')).toBe('max-age=31536000');
    expect(headers.get('etag')).toBeNull();
    expect(headers.get('content-length')).toBeNull();
    for (const name of ['X-Frame-Options', 'Content-Security-Policy']) {
      // The same value as in netlify.toml.
      expect(netlifyToml).toContain(`${name} = "${headers.get(name)}"`);
    }
  });

  it('is not cached, so a change is seen at once (FR2.4, FR5.1)', async () => {
    expect(config).not.toHaveProperty('cache');
    const { headers } = await run('/', page());
    expect(headers.get('cache-control')).toBe('public,max-age=0,must-revalidate');
  });

  it.each([
    ['a file', '/torgny-wordmark.svg', { headers: { 'content-type': 'image/svg+xml' } }, 'GET'],
    ['an error page', '/eu', { status: 500 }, 'GET'],
    ['another method', '/eu', {}, 'POST'],
  ])('sends %s on untouched (NFR3)', async (_, path, init, method) => {
    const original = page('innehåll', init);
    expect(await run(path, original, method)).toBe(original);
  });

  it('leaves the editor tool and the files alone (NFR3)', () => {
    expect(config.excludedPath).toEqual(
      expect.arrayContaining([
        '/redaktion',
        '/redaktion/*',
        '/assets/*',
        '/images/*',
        '/bilder/*',
        // Without this the films cannot be searched in (US-0214 NFR6).
        '/guide/*',
        '/torgny-wordmark.svg',
      ]),
    );
    expect(config.onError).toBe('bypass');
  });

  it("sends contributors' pictures to their function before everything else goes to the page (US-0201)", () => {
    const rule = netlifyToml.indexOf('from = "/bilder/*"');
    expect(rule).toBeGreaterThan(0);
    expect(rule).toBeLessThan(netlifyToml.indexOf('from = "/*"'));
    expect(netlifyToml).toContain(
      'to = "https://SUPABASE_PROJECT_REF.supabase.co/functions/v1/pictures/:splat?forceFunctionRegion=eu-central-1"',
    );
  });

  it('gives the reader the page when the article cannot be fetched (FR5.3)', async () => {
    api.mockRejectedValue(new TypeError('offline'));
    const response = await run('/articles/x', page());
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('/images/link-preview.jpg');
    expect(html).not.toContain('canonical');
  });

  it('sends the page as it was after an unexpected error (FR5.3)', async () => {
    const original = new Request('https://torgny.example/eu');
    const broken = { method: 'GET', headers: original.headers, url: 'not an address' } as Request;
    const response = await linkPreview(broken, { next: () => Promise.resolve(page()) });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(indexHtml);
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    expect(console.error).toHaveBeenCalledOnce();
  });
});
