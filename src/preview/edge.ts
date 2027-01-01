// The Netlify edge function in front of the public pages (US-0111). `npm run build` bundles it into
// netlify/edge-functions/link-preview.js (vite.edge.config.ts), with the public address and key of
// Supabase from the same VITE_* values as the site.
import { insertPreview, previewFor } from './linkPreview';

/** The part of Netlify's context that is used here. */
interface EdgeContext {
  next(request?: Request): Promise<Response>;
}

/** As in netlify.toml, whose rules are not certain to reach a function's answer (NFR2). */
const SECURITY_HEADERS = {
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'",
};

function withoutRange(request: Request): Request {
  const headers = new Headers(request.headers);
  headers.delete('range');
  return new Request(request, { headers });
}

export default async function linkPreview(
  request: Request,
  context: EdgeContext,
): Promise<Response> {
  // Facebook asks for the first part of a page only. A part has status 206 and may lack the end of
  // the head, so the whole page is fetched and sent (US-0002).
  const response = await (request.headers.has('range')
    ? context.next(withoutRange(request))
    : context.next());
  const isPage =
    request.method === 'GET' &&
    response.status === 200 &&
    (response.headers.get('content-type') ?? '').startsWith('text/html');
  if (!isPage) return response;

  const headers = new Headers(response.headers);
  // They describe the page as it was.
  headers.delete('content-length');
  headers.delete('etag');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);

  const html = await response.text();
  let body = html;
  try {
    const preview = await previewFor(new URL(request.url), {
      fetch,
      supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
    });
    body = insertPreview(html, preview);
  } catch (error) {
    // The reader gets the page whatever happens (FR5.3).
    console.error(`[linkPreview] no preview: ${(error as Error | null)?.name ?? 'unknown error'}`);
  }
  return new Response(body, { status: response.status, headers });
}

/** Read by Netlify. Answers are not cached, so an unpublished article disappears at once (FR5.1). */
export const config = {
  path: '/*',
  // The editor tool and files, which can be fetched in parts.
  excludedPath: [
    '/redaktion',
    '/redaktion/*',
    '/assets/*',
    '/images/*',
    '/bilder/*',
    // The films for contributors: a browser asks for them in parts (US-0214 NFR6).
    '/guide/*',
    '/.netlify/*',
    '/torgny-wordmark.svg',
  ],
  method: 'GET',
  // If the function itself cannot run, the page is sent without it.
  onError: 'bypass',
};
