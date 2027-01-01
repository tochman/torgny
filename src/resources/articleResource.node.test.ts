// @vitest-environment node
import { expect, it, vi } from 'vitest';

const invoke = vi.fn().mockResolvedValue({ data: { articles: [], total: 0 }, error: null });
vi.mock('./supabaseClient', () => ({ getSupabaseClient: () => ({ functions: { invoke } }) }));

it('asks for articles without a browser, as the tests against a real Supabase do', async () => {
  expect(typeof window).toBe('undefined');
  const { listArticles } = await import('./articleResource');
  await listArticles({ section: 'eu' });
  expect(invoke).toHaveBeenCalledOnce();
});
