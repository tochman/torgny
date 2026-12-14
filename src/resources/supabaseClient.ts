import { FunctionsClient } from '@supabase/functions-js';

// The only place in the frontend that creates a Supabase client (FR3.3).
// Only the public anon key is ever used in the browser (NFR5).
//
// The browser only calls Edge Functions, so it uses Supabase's own functions client
// rather than the full supabase-js client: the same `functions.invoke` API and error
// classes, without auth, realtime and storage code on the critical path (NFR3, LCP).

export interface SupabaseFunctionsClient {
  functions: FunctionsClient;
}

let client: SupabaseFunctionsClient | undefined;

export class MissingSupabaseConfigError extends Error {
  constructor(missing: string[]) {
    super(
      `Missing Supabase configuration: ${missing.join(', ')}. ` +
        'Copy .env.example to .env.local and fill in the values (see README, "Development").',
    );
    this.name = 'MissingSupabaseConfigError';
  }
}

export function getSupabaseClient(): SupabaseFunctionsClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const missing = [
    ...(url ? [] : ['VITE_SUPABASE_URL']),
    ...(anonKey ? [] : ['VITE_SUPABASE_ANON_KEY']),
  ];
  if (!url || !anonKey) {
    throw new MissingSupabaseConfigError(missing);
  }

  client = {
    functions: new FunctionsClient(`${url.replace(/\/+$/, '')}/functions/v1`, {
      headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey },
    }),
  };
  return client;
}
