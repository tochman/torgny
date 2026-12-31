// Supabase Edge Function `pictures` (Deno runtime): shows readers the pictures in contributors' published
// texts, at /bilder/ on the site, and deletes files that nothing uses (US-0201). Everything it does, and the
// checks that guard it, are in ../_shared/picturesHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { handlePicturesRequest } from '../_shared/picturesHandler.ts';
import { createPicturesRepository } from '../_shared/picturesRepository.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

function createSupabase() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the pictures function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const repository = createPicturesRepository(createSupabase());

Deno.serve(async (request) => {
  const { response, work } = await handlePicturesRequest(request, {
    repository,
    log: {
      info: (message) => console.info(`[pictures] ${message}`),
      error: (message) => console.error(`[pictures] ${message}`),
    },
  });
  if (work) EdgeRuntime.waitUntil(work());
  return response;
});
