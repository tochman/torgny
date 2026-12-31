// Supabase Edge Function `mail` (Deno runtime): sends the e-mails about contributors' texts that wait in the database
// (US-0201). The database calls it when a decision is made and every hour, and the monitor asks it whether anything has
// waited too long. Everything it does is in ../_shared/mailHandler.ts. No page calls it, so no other site gets
// permission to read its answers.
import { createClient } from '@supabase/supabase-js';
import { handleMailRequest } from '../_shared/mailHandler.ts';
import { createMailRepository } from '../_shared/mailRepository.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

function createSupabase() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the mail function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const repository = createMailRepository(createSupabase());

Deno.serve(async (request) => {
  const { response, work } = await handleMailRequest(request, {
    repository,
    key: () => Deno.env.get('RESEND_API_KEY'),
    fetch,
    log: {
      info: (message) => console.info(`[mail] ${message}`),
      error: (message) => console.error(`[mail] ${message}`),
    },
  });
  if (work) EdgeRuntime.waitUntil(work());
  return response;
});
