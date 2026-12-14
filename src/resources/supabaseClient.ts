import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The only place in the frontend that creates a Supabase client (FR3.3).
// Only the public anon key is ever used in the browser (NFR5).

let client: SupabaseClient | undefined;

export class MissingSupabaseConfigError extends Error {
  constructor(missing: string[]) {
    super(
      `Missing Supabase configuration: ${missing.join(', ')}. ` +
        'Copy .env.example to .env.local and fill in the values (see README, "Development").',
    );
    this.name = 'MissingSupabaseConfigError';
  }
}

export function getSupabaseClient(): SupabaseClient {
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

  client = createClient(url, anonKey, { auth: { persistSession: false } });
  return client;
}
