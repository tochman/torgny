// Supabase Edge Function `feed` (Deno runtime): receives analyses from other sites (US-0710).
// Called by the sources, with a signed notification, and once an hour by Torgny's own database.
// Everything it does, and the checks that guard it, are in ../_shared/feedHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { handleFeedRequest } from '../_shared/feedHandler.ts';
import { createFeedRepository } from '../_shared/feedRepository.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

function createRepository() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the feed function.',
    );
  }
  return createFeedRepository(createClient(url, serviceKey, { auth: { persistSession: false } }));
}

const repository = createRepository();

Deno.serve(async (request) => {
  const { response, work } = await handleFeedRequest(request, {
    repository,
    secret: (name) => Deno.env.get(name),
    fetch: (address, options) => fetch(address, options),
    now: () => Date.now(),
    log: {
      info: (message) => console.info(`[feed] ${message}`),
      error: (message) => console.error(`[feed] ${message}`),
    },
  });
  if (work) EdgeRuntime.waitUntil(work());
  return response;
});
