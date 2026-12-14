import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createClient = vi.fn((url: string, key: string) => ({ url, key }));

vi.mock('@supabase/supabase-js', () => ({ createClient }));

async function freshModule() {
  vi.resetModules();
  return import('./supabaseClient');
}

describe('getSupabaseClient', () => {
  beforeEach(() => createClient.mockClear());
  afterEach(() => vi.unstubAllEnvs());

  it('creates one client from the VITE_ environment variables and reuses it', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');
    const { getSupabaseClient } = await freshModule();

    const first = getSupabaseClient();
    const second = getSupabaseClient();

    expect(first).toBe(second);
    expect(createClient).toHaveBeenCalledOnce();
    expect(createClient).toHaveBeenCalledWith('http://127.0.0.1:54321', 'test-anon-key', {
      auth: { persistSession: false },
    });
  });

  it('fails fast naming every missing variable', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { getSupabaseClient, MissingSupabaseConfigError } = await freshModule();

    expect(() => getSupabaseClient()).toThrow(MissingSupabaseConfigError);
    expect(() => getSupabaseClient()).toThrow(/VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY/);
    expect(createClient).not.toHaveBeenCalled();
  });

  it('fails fast when only the anon key is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { getSupabaseClient } = await freshModule();

    expect(() => getSupabaseClient()).toThrow(/Missing Supabase configuration: VITE_SUPABASE_ANON_KEY\./);
  });
});
