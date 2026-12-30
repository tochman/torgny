// Supabase Edge Function `contact` (Deno runtime): saves a message from the contact form and sends it
// to Torgny's mailbox (US-1013). Everything it does, and the checks that guard it, are in
// ../_shared/contactHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { handleContactRequest } from '../_shared/contactHandler.ts';
import { createContactRepository } from '../_shared/contactRepository.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

// The form calls from the site's address. There is no sign-in and no cookie, so another site can do no
// more with it than anybody can.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function createSupabase() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the contact function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const repository = createContactRepository(createSupabase());

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const { response, work } = await handleContactRequest(request, {
    repository,
    key: () => Deno.env.get('RESEND_API_KEY'),
    fetch,
    log: {
      info: (message) => console.info(`[contact] ${message}`),
      error: (message) => console.error(`[contact] ${message}`),
    },
  });
  if (work) EdgeRuntime.waitUntil(work());
  for (const [name, value] of Object.entries(corsHeaders)) response.headers.set(name, value);
  return response;
});
