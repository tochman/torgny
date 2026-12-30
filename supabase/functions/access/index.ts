// Supabase Edge Function `access` (Deno runtime): an editor invites somebody to write for Torgny, and that
// person chooses a password with the link in the e-mail (US-0201). It also sends links for forgotten passwords.
// Everything it does, and the checks that guard it, are in ../_shared/accessHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { handleAccessRequest } from '../_shared/accessHandler.ts';
import { createAccessRepository, createAccountService } from '../_shared/accessRepository.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

/** No call to the database or the account service may take longer (writing NFR7.2). */
const TIMEOUT_MS = 10_000;

// The tool calls from the site's address. The sign-in is a header that the tool adds itself, never a
// cookie, so another site cannot use it.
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
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the access function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) }),
    },
  });
}

const supabase = createSupabase();
const repository = createAccessRepository(supabase);
const accounts = createAccountService(supabase);

async function signedIn(token: string): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(token);
  if (!error) return data.user.id;
  // A sign-in that is not valid is refused. Anything else, also a limit that has been reached, is not
  // the caller's fault.
  if (error.status !== undefined && [400, 401, 403, 404].includes(error.status)) return null;
  throw new Error(`sign-in could not be checked: ${error.status ?? 'no status'}`);
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const response = await handleAccessRequest(request, {
    repository,
    accounts,
    signedIn,
    later: (work) => EdgeRuntime.waitUntil(work),
    key: () => Deno.env.get('RESEND_API_KEY'),
    fetch,
    log: {
      info: (message) => console.info(`[access] ${message}`),
      error: (message) => console.error(`[access] ${message}`),
    },
  });
  for (const [name, value] of Object.entries(corsHeaders)) response.headers.set(name, value);
  return response;
});
