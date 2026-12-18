// Supabase Edge Function `commons-images` (Deno runtime): an editor searches Wikimedia Commons, picks
// a file that Torgny copies into its own storage, and gets AI help with search words and alt texts
// (US-0614). Everything it does, and the checks that guard it, are in ../_shared/commonsHandler.ts.
import { createClient } from '@supabase/supabase-js';
import { type CommonsRepository, handleCommonsRequest } from '../_shared/commonsHandler.ts';
import { createClaudeHelper } from '../_shared/imageHelp.ts';

// The editor tool calls from the site's address. The sign-in is a header that the tool adds itself,
// never a cookie, so another site cannot use it.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const IMAGE_BUCKET = 'images';
const ONE_YEAR_SECONDS = '31536000';

function createSupabase() {
  // Both values are injected by the Supabase edge runtime; never hard-coded, logged or sent.
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the commons-images function.',
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const supabase = createSupabase();

async function call(name: string, values: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await supabase.rpc(name, values);
  // Only the code: the database's own message can hold a text.
  if (error) throw new Error(`database error ${error.code || 'without a code'}`);
  return data;
}

const repository: CommonsRepository = {
  async caller(editor, articleId) {
    return (await call('commons_caller', {
      p_editor: editor,
      p_article: articleId ?? null,
    })) as Awaited<ReturnType<CommonsRepository['caller']>>;
  },
  budget(editor) {
    return {
      async start(kind, model, maxCostUsd) {
        return (await call('image_help_start', {
          p_editor: editor,
          p_kind: kind,
          p_model: model,
          p_max_cost: maxCostUsd,
        })) as Awaited<ReturnType<ReturnType<CommonsRepository['budget']>['start']>>;
      },
      async finish(run, usage) {
        await call('image_help_finish', {
          p_run: run,
          p_input: usage.inputTokens,
          p_output: usage.outputTokens,
          p_cost: usage.costUsd,
        });
      },
    };
  },
};

async function signedIn(token: string): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser(token);
  if (!error) return data.user.id;
  // A sign-in that is not valid is refused. Anything else is not the caller's fault.
  if (error.status !== undefined && [400, 401, 403, 404].includes(error.status)) return null;
  throw new Error(`sign-in could not be checked: ${error.status ?? 'no status'}`);
}

/** A random name, as the tool gives an uploaded file, so that the storage rules hold for it too. */
async function store(bytes: Uint8Array, type: string): Promise<string> {
  const name = `${crypto.randomUUID()}.${type === 'image/webp' ? 'webp' : 'jpg'}`;
  const bucket = supabase.storage.from(IMAGE_BUCKET);
  const { error } = await bucket.upload(name, bytes, {
    contentType: type,
    cacheControl: ONE_YEAR_SECONDS,
  });
  if (error)
    throw new Error(`storage error ${(error as { statusCode?: string }).statusCode ?? ''}`);
  return bucket.getPublicUrl(name).data.publicUrl;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const response = await handleCommonsRequest(request, {
    repository,
    signedIn,
    fetch,
    helper: () => {
      const key = Deno.env.get('ANTHROPIC_API_KEY')?.trim();
      return key ? createClaudeHelper(key) : null;
    },
    store,
    log: {
      info: (message) => console.info(`[commons-images] ${message}`),
      error: (message) => console.error(`[commons-images] ${message}`),
    },
  });
  for (const [name, value] of Object.entries(corsHeaders)) response.headers.set(name, value);
  return response;
});
