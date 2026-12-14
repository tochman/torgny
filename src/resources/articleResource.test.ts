import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeArticleRow } from '../test/factories';

const invoke = vi.fn();

vi.mock('./supabaseClient', () => ({
  getSupabaseClient: () => ({ functions: { invoke } }),
}));

const { getArticleBySlug, listArticles } = await import('./articleResource');

function httpError(status: number) {
  return Object.assign(new Error(`Edge Function returned a non-2xx status code`), {
    name: 'FunctionsHttpError',
    context: { status },
  });
}

describe('articleResource', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    invoke.mockReset();
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('returns ok with a mapped article and calls the articles function with the slug', async () => {
    invoke.mockResolvedValue({ data: { article: makeArticleRow() }, error: null });

    const result = await getArticleBySlug('europa-behover-en-gemensam-energipolitik');

    expect(invoke).toHaveBeenCalledWith('articles', {
      body: { action: 'get', slug: 'europa-behover-en-gemensam-energipolitik' },
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.authorName).toBe('Torgnys redaktion');
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('returns not_found when the function answers 404', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(404) });

    expect(await getArticleBySlug('finns-inte')).toEqual({ ok: false, error: 'not_found' });
  });

  it('returns network and logs when the request fails', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(500) });
    expect(await getArticleBySlug('x')).toEqual({ ok: false, error: 'network' });

    invoke.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await listArticles()).toEqual({ ok: false, error: 'network' });

    expect(consoleError).toHaveBeenCalledTimes(2);
  });

  it('returns invalid_data and logs when the payload is malformed', async () => {
    invoke.mockResolvedValue({ data: { article: makeArticleRow({ language: 'de' }) }, error: null });
    expect(await getArticleBySlug('x')).toEqual({ ok: false, error: 'invalid_data' });

    invoke.mockResolvedValue({ data: { nope: true }, error: null });
    expect(await listArticles()).toEqual({ ok: false, error: 'invalid_data' });

    expect(consoleError).toHaveBeenCalledTimes(2);
  });

  it('lists article summaries', async () => {
    invoke.mockResolvedValue({
      data: {
        articles: [
          {
            slug: 'a',
            language: 'sv',
            headline: 'A',
            standfirst: null,
            published_at: '2026-12-01T07:00:00Z',
          },
        ],
      },
      error: null,
    });

    const result = await listArticles();

    expect(invoke).toHaveBeenCalledWith('articles', { body: { action: 'list' } });
    expect(result).toEqual({
      ok: true,
      data: [{ slug: 'a', language: 'sv', headline: 'A', publishedAt: '2026-12-01T07:00:00Z' }],
    });
  });
});
