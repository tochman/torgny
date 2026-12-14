import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { FunctionsClient } = vi.hoisted(() => {
  const created = vi.fn();
  class FakeFunctionsClient {
    static created = created;
    constructor(url: string, options: unknown) {
      created(url, options);
    }
  }
  return { FunctionsClient: FakeFunctionsClient };
});

vi.mock('@supabase/functions-js', () => ({ FunctionsClient }));

async function freshModule() {
  vi.resetModules();
  return import('./supabaseClient');
}

describe('getSupabaseClient', () => {
  beforeEach(() => FunctionsClient.created.mockClear());
  afterEach(() => vi.unstubAllEnvs());

  it('creates one functions client from the VITE_ environment variables and reuses it', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321/');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');
    const { getSupabaseClient } = await freshModule();

    const first = getSupabaseClient();
    const second = getSupabaseClient();

    expect(first).toBe(second);
    expect(FunctionsClient.created).toHaveBeenCalledOnce();
    expect(FunctionsClient.created).toHaveBeenCalledWith('http://127.0.0.1:54321/functions/v1', {
      headers: { Authorization: 'Bearer test-anon-key', apikey: 'test-anon-key' },
    });
    expect(first.functions).toBeInstanceOf(FunctionsClient);
  });

  it('fails fast naming every missing variable', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { getSupabaseClient, MissingSupabaseConfigError } = await freshModule();

    expect(() => getSupabaseClient()).toThrow(MissingSupabaseConfigError);
    expect(() => getSupabaseClient()).toThrow(/VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY/);
    expect(FunctionsClient.created).not.toHaveBeenCalled();
  });

  it('fails fast when only the anon key is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { getSupabaseClient } = await freshModule();

    expect(() => getSupabaseClient()).toThrow(/Missing Supabase configuration: VITE_SUPABASE_ANON_KEY\./);
  });
});
