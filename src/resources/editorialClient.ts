// The editor tool's connection to Supabase: sign-in, database functions and file upload.
// Only editorialResource.ts uses it, and only the tool uses that, so the full supabase-js client
// never reaches a public page (NFR2). It has the same public key as the site: what an editor may
// do is decided by the database from their sign-in (NFR1).
import { type SupabaseClient, createClient } from '@supabase/supabase-js';
import { MissingSupabaseConfigError } from './supabaseClient';

/** Where the editor's session is kept on the device. */
export const SESSION_STORAGE_KEY = 'torgny.editorial';

/** A request without an answer ends here, so that "Saving…" never stays for ever. */
const REQUEST_TIMEOUT_MS = 60_000;

const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

let client: SupabaseClient | undefined;

export function getEditorialClient(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new MissingSupabaseConfigError([
      ...(url ? [] : ['VITE_SUPABASE_URL']),
      ...(anonKey ? [] : ['VITE_SUPABASE_ANON_KEY']),
    ]);
  }
  client = createClient(url, anonKey, {
    auth: { storageKey: SESSION_STORAGE_KEY, detectSessionInUrl: false },
    global: { fetch: fetchWithTimeout },
  });
  return client;
}
