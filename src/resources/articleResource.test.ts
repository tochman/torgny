import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_SAVED } from '../../supabase/functions/_shared/articleHandler.ts';
import {
  makeAdRow,
  makeArticleRow,
  makeContributorRow,
  makeSummaryRow,
} from '../test/factories';

const invoke = vi.fn();

vi.mock('./supabaseClient', () => ({
  getSupabaseClient: () => ({ functions: { invoke } }),
}));

const {
  getArticleBySlug,
  getContributor,
  getFilterOptions,
  getHome,
  getRelated,
  getSavedArticles,
  listArticles,
  listContributors,
  searchContributors,
} = await import('./articleResource');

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

  it('gets a mapped article by slug', async () => {
    invoke.mockResolvedValue({ data: { article: makeArticleRow() }, error: null });

    const result = await getArticleBySlug('europas-energipolitik-kraver-nya-prioriteringar');

    expect(invoke).toHaveBeenCalledWith('articles', {
      body: { action: 'get', slug: 'europas-energipolitik-kraver-nya-prioriteringar' },
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.contributor?.name).toBe('Bart Ketling');
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('gets the homepage slots', async () => {
    invoke.mockResolvedValue({
      data: {
        home: {
          lead: makeSummaryRow(),
          editorial: makeSummaryRow({ slug: 'ledare', format: 'editorial' }),
          big_question: null,
          opposing: null,
          notice: null,
          eu_monitor: null,
          contributor: makeContributorRow(),
          ad: makeAdRow(),
        },
      },
      error: null,
    });

    const result = await getHome();

    expect(invoke).toHaveBeenCalledWith('articles', { body: { action: 'home' } });
    expect(result.ok && result.data.lead?.headline).toBe('Europas energipolitik kräver nya prioriteringar');
    expect(result.ok && result.data.editorial?.slug).toBe('ledare');
    expect(result.ok && result.data.bigQuestion).toBeNull();
  });

  it('lists articles with filters and paging', async () => {
    invoke.mockResolvedValue({ data: { articles: [makeSummaryRow()], total: 12 }, error: null });

    const filters = { section: 'eu', coverage: 'europa', format: 'notice', topic: 'AI', language: 'sv' } as const;
    const result = await listArticles({ ...filters, limit: 9, offset: 9 });

    expect(invoke).toHaveBeenCalledWith('articles', {
      body: { action: 'list', ...filters, limit: 9, offset: 9 },
    });
    expect(result.ok && result.data.total).toBe(12);
  });

  it('gets the filter options of a page (FR3.4)', async () => {
    const filters = { formats: ['notice'], coverage_areas: ['sverige'], topics: ['Skola'], languages: ['sv'] };
    invoke.mockResolvedValue({ data: { filters }, error: null });

    const result = await getFilterOptions({ coverage: 'sverige' });

    expect(invoke).toHaveBeenCalledWith('articles', { body: { action: 'filters', coverage: 'sverige' } });
    expect(result).toEqual({
      ok: true,
      data: { formats: ['notice'], coverageAreas: ['sverige'], topics: ['Skola'], languages: ['sv'] },
    });
  });

  it('gets a contributor and lists contributors', async () => {
    invoke.mockResolvedValueOnce({ data: { contributor: makeContributorRow() }, error: null });
    const one = await getContributor('bart-ketling');
    expect(invoke).toHaveBeenLastCalledWith('articles', {
      body: { action: 'contributor', slug: 'bart-ketling' },
    });
    expect(one.ok && one.data.articleCount).toBe(3);

    invoke.mockResolvedValueOnce({ data: { contributors: [makeContributorRow()] }, error: null });
    const all = await listContributors();
    expect(invoke).toHaveBeenLastCalledWith('articles', { body: { action: 'contributors' } });
    expect(all.ok && all.data).toHaveLength(1);
  });

  it('searches articles and contributors, and gets related content (FR1, FR2)', async () => {
    invoke.mockResolvedValueOnce({ data: { articles: [makeSummaryRow()], total: 1 }, error: null });
    await listArticles({ q: 'elpriser', language: 'sv', limit: 9, offset: 0 });
    expect(invoke).toHaveBeenLastCalledWith('articles', {
      body: { action: 'list', q: 'elpriser', language: 'sv', limit: 9, offset: 0 },
    });

    invoke.mockResolvedValueOnce({ data: { contributors: [makeContributorRow()] }, error: null });
    const people = await searchContributors('bart');
    expect(invoke).toHaveBeenLastCalledWith('articles', { body: { action: 'search_contributors', q: 'bart' } });
    expect(people.ok && people.data[0]?.slug).toBe('bart-ketling');

    invoke.mockResolvedValueOnce({ data: { related: { articles: [makeSummaryRow()], contributors: [] } }, error: null });
    const related = await getRelated('europa');
    expect(invoke).toHaveBeenLastCalledWith('articles', { body: { action: 'related', slug: 'europa' } });
    expect(related.ok && related.data.articles).toHaveLength(1);
  });

  it('sends the reader’s language beside the language filter, and never logs it (US-0104 FR2.4, NFR1)', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(500) });
    const requests: [() => Promise<unknown>, Record<string, unknown>][] = [
      [() => getHome('en'), { action: 'home' }],
      [() => listArticles({ language: 'sv' }, 'en'), { action: 'list', language: 'sv' }],
      [() => getContributor('bart-ketling', 'en'), { action: 'contributor', slug: 'bart-ketling' }],
      [() => listContributors('en'), { action: 'contributors' }],
      [() => searchContributors('bart', 'en'), { action: 'search_contributors', q: 'bart' }],
      [() => getRelated('europa', 'en'), { action: 'related', slug: 'europa' }],
    ];
    for (const [ask, body] of requests) {
      await ask();
      expect(invoke).toHaveBeenLastCalledWith('articles', { body: { ...body, reader_language: 'en' } });
    }
    expect(consoleError).toHaveBeenCalledTimes(requests.length);
    expect(JSON.stringify(consoleError.mock.calls)).not.toMatch(/reader_language|"en"/);
  });

  it('never logs the search text when a search fails (NFR5)', async () => {
    for (const outcome of [
      () => invoke.mockResolvedValueOnce({ data: null, error: httpError(500) }),
      () => invoke.mockRejectedValueOnce(new TypeError('Failed to fetch')),
      () => invoke.mockResolvedValueOnce({ data: { nope: true }, error: null }),
    ]) {
      outcome();
      expect((await listArticles({ q: 'hemligtord' })).ok).toBe(false);
      outcome();
      expect((await searchContributors('hemligtord')).ok).toBe(false);
    }
    expect(consoleError).toHaveBeenCalledTimes(6);
    expect(consoleError.mock.calls.flat().map(String).join(' ')).not.toContain('hemligtord');
  });

  describe('saved articles (US-0106)', () => {
    const slugs = Array.from({ length: MAX_SAVED + 1 }, (_, index) => `artikel-${index}`);
    const answer = (_name: string, { body }: { body: { slugs: string[] } }) =>
      Promise.resolve({
        data: {
          saved: body.slugs.map((slug) => ({ slug, versions: [slug], article: makeSummaryRow({ slug }) })),
        },
        error: null,
      });

    it('asks for a long list in several requests that the function takes (FR2.2)', async () => {
      invoke.mockImplementation(answer);
      const result = await getSavedArticles(slugs, 'en');
      expect(result.ok && result.data.map(({ slug }) => slug)).toEqual(slugs);
      expect(invoke).toHaveBeenCalledTimes(2);
      expect(invoke).toHaveBeenLastCalledWith('articles', {
        body: { action: 'saved', slugs: slugs.slice(MAX_SAVED), reader_language: 'en' },
      });
    });

    it('fails as a whole when one request fails, also from an older function (FR2.6, NFR6)', async () => {
      invoke.mockImplementationOnce(answer).mockResolvedValueOnce({ data: null, error: httpError(400) });
      expect(await getSavedArticles(slugs)).toEqual({ ok: false, error: 'network' });
    });

    it('never logs the addresses (NFR1)', async () => {
      invoke.mockResolvedValueOnce({ data: null, error: httpError(500) });
      await getSavedArticles(['hemlig-artikel']);
      invoke.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      await getSavedArticles(['hemlig-artikel']);
      invoke.mockResolvedValueOnce({ data: { nope: true }, error: null });
      await getSavedArticles(['hemlig-artikel']);
      expect(consoleError).toHaveBeenCalledTimes(3);
      expect(consoleError.mock.calls.flat().map(String).join(' ')).not.toContain('hemlig-artikel');
    });
  });

  it('returns not_found when the function answers 404', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(404) });

    expect(await getArticleBySlug('finns-inte')).toEqual({ ok: false, error: 'not_found' });
    expect(await getContributor('finns-inte')).toEqual({ ok: false, error: 'not_found' });
  });

  it('returns network and logs when the request fails or throws', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(500) });
    expect(await getHome()).toEqual({ ok: false, error: 'network' });

    invoke.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await listArticles()).toEqual({ ok: false, error: 'network' });

    expect(consoleError).toHaveBeenCalledTimes(2);
  });

  it('returns invalid_data and logs when the payload is malformed', async () => {
    invoke.mockResolvedValue({ data: { article: makeArticleRow({ language: 'de' }) }, error: null });
    expect(await getArticleBySlug('x')).toEqual({ ok: false, error: 'invalid_data' });

    invoke.mockResolvedValue({ data: { nope: true }, error: null });
    expect(await listArticles()).toEqual({ ok: false, error: 'invalid_data' });

    invoke.mockResolvedValue({ data: { contributors: 'none' }, error: null });
    expect(await listContributors()).toEqual({ ok: false, error: 'invalid_data' });

    invoke.mockResolvedValue({ data: null, error: null });
    expect(await getHome()).toEqual({ ok: false, error: 'invalid_data' });

    expect(consoleError).toHaveBeenCalledTimes(4);
  });
});
