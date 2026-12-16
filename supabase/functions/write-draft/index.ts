// Supabase Edge Function `write-draft` (Deno runtime): an editor asks for a draft from a selected
// analysis, and Claude writes it in the background (US-0711). Everything it does, and the checks that
// guard it, are in ../_shared/draftHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { createClaudeWriter } from '../_shared/claudeWriter.ts';
import { handleDraftRequest } from '../_shared/draftHandler.ts';
import { createDraftRepository } from '../_shared/draftRepository.ts';
import { EDITORIAL_LINE } from '../_shared/editorialLine.ts';

/** Keeps the function alive until a promise is done, after the answer has been sent. */
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

// The editor tool calls from the site's address. The sign-in is a header that the tool adds itself,
// never a cookie, so another site cannot use it.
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
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the write-draft function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const supabase = createSupabase();
const repository = createDraftRepository(supabase);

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
  const { response, work } = await handleDraftRequest(request, {
    repository,
    signedIn,
    key: () => Deno.env.get('ANTHROPIC_API_KEY'),
    writer: (key) => createClaudeWriter(key),
    line: EDITORIAL_LINE,
    log: {
      info: (message) => console.info(`[write-draft] ${message}`),
      error: (message) => console.error(`[write-draft] ${message}`),
    },
  });
  if (work) EdgeRuntime.waitUntil(work());
  for (const [name, value] of Object.entries(corsHeaders)) response.headers.set(name, value);
  return response;
});
