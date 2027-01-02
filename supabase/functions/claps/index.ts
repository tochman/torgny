// Supabase Edge Function `claps` (Deno runtime): readers clap for an article (US-0311). Everything it
// does, and the checks that guard it, are in ../_shared/clapsHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { handleClapsRequest } from '../_shared/clapsHandler.ts';
import { createClapsRepository } from '../_shared/clapsRepository.ts';

// Articles call from the site's address. There is no sign-in and no cookie, so another site can do no
// more with it than anybody can.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  // The browser remembers this answer, so that claps sent while the reader leaves the page do not have
  // to wait for a new one (FR3.3).
  'Access-Control-Max-Age': '86400',
};

function createSupabase() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the claps function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const repository = createClapsRepository(createSupabase());

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const response = await handleClapsRequest(request, {
    repository,
    key: () => Deno.env.get('CLAP_ADDRESS_KEY'),
    log: { error: (message) => console.error(`[claps] ${message}`) },
  });
  for (const [name, value] of Object.entries(corsHeaders)) response.headers.set(name, value);
  return response;
});
