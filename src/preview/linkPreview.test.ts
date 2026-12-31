import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sv } from '../i18n/dictionaries';
import { makeArticleRow, makeContributorRow } from '../test/factories';
import { insertPreview, previewFor } from './linkPreview';

const ORIGIN = 'https://torgny.example';
const SUPABASE = 'https://project.supabase.co';

const PAGE = `<!doctype html>
<html lang="sv">
  <head>
    <meta charset="UTF-8" />
    <meta name="description" content="General" />
    <meta property="og:title" content="Old" />
    <title>Torgny</title>
  </head>
  <body><div id="root"></div></body>
</html>`;

const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

const preview = (path: string, fetch: typeof globalThis.fetch = answer({}, 404)) =>
  previewFor(new URL(path, ORIGIN), { fetch, supabaseUrl: SUPABASE, anonKey: 'public-key' });

const articlePreview = (overrides: Record<string, unknown> = {}) =>
  preview('/articles/x', answer({ article: makeArticleRow({ slug: 'x', ...overrides }) }));

const general = {
  title: sv['home.title'],
  pageTitle: sv['home.title'],
  description: sv['home.description'],
  type: 'website',
  language: 'sv',
  imageUrl: `${ORIGIN}/images/link-preview.jpg`,
  imageAlt: 'Torgny',
};

let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  log.mockRestore();
});

describe('the tags in the page (FR1)', () => {
  const read = (html: string) => new DOMParser().parseFromString(html, 'text/html');
  const contents = (page: Document, name: string) =>
    [...page.head.querySelectorAll(`meta[property="${name}"], meta[name="${name}"]`)].map((tag) =>
      tag.getAttribute('content'),
    );

  it("links to a contributor's picture as it is, without size and kind (US-0201 NFR2.9)", async () => {
    const address =
      '/bilder/b9000000-0000-4000-8000-000000000001/e9000000-0000-4000-8000-000000000001.webp';
    const page = read(insertPreview(PAGE, await articlePreview({ lead_image_url: address })));
    expect(contents(page, 'og:image')).toEqual([ORIGIN + address]);
    expect(contents(page, 'twitter:image')).toEqual([ORIGIN + address]);
    expect(contents(page, 'og:image:alt')).toEqual(['Vindkraftverk']);
    for (const name of ['type', 'width', 'height']) {
      expect(contents(page, `og:image:${name}`)).toEqual([]);
    }
  });

  it('has every piece of information exactly once (FR1.1, FR1.3)', async () => {
    const page = read(insertPreview(PAGE, await articlePreview({ origin: 'editorial' })));
    const headline = 'Europas energipolitik kräver nya prioriteringar';
    const standfirst = 'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.';

    expect([...page.querySelectorAll('title')].map((tag) => tag.textContent)).toEqual([
      `${headline} – Torgny`,
    ]);
    expect(contents(page, 'description')).toEqual([standfirst]);
    expect(contents(page, 'og:site_name')).toEqual(['Torgny']);
    expect(contents(page, 'og:type')).toEqual(['article']);
    expect(contents(page, 'og:title')).toEqual([headline]);
    expect(contents(page, 'og:description')).toEqual([standfirst]);
    expect(contents(page, 'og:locale')).toEqual(['sv_SE']);
    expect(contents(page, 'og:url')).toEqual([`${ORIGIN}/articles/x`]);
    expect(contents(page, 'og:image')).toHaveLength(1);
    expect(contents(page, 'og:image:type')).toEqual(['image/jpeg']);
    expect(contents(page, 'og:image:width')).toEqual(['1200']);
    expect(contents(page, 'og:image:height')).toEqual(['630']);
    expect(contents(page, 'og:image:alt')).toEqual(['Vindkraftverk']);
    expect(contents(page, 'twitter:card')).toEqual(['summary_large_image']);
    expect(contents(page, 'twitter:image')).toEqual(contents(page, 'og:image'));
    expect(page.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(page.querySelector('meta[charset]')).not.toBeNull();
    expect(page.getElementById('root')).not.toBeNull();
  });

  it('has the address of each language only when both versions are public (translations FR3.6)', async () => {
    const alternates = async (translation: unknown) =>
      [
        ...read(insertPreview(PAGE, await articlePreview({ translation }))).querySelectorAll(
          'link[rel="alternate"]',
        ),
      ].map((tag) => [tag.getAttribute('hreflang'), tag.getAttribute('href')]);
    const other = { slug: 'the-heat', headline: 'The heat', language: 'en' };
    expect(await alternates({ mark: null, other })).toEqual([
      ['sv', `${ORIGIN}/articles/x`],
      ['en', `${ORIGIN}/articles/the-heat`],
    ]);
    expect(await alternates({ mark: 'machine', other: null })).toEqual([]);
    expect(await alternates(undefined)).toEqual([]);
  });

  it('shows text from an article as text, whatever it holds (FR5.2)', async () => {
    const headline = `"><script>alert('x')</script></title></head> $& $' & så`;
    const html = insertPreview(
      PAGE,
      await articlePreview({ origin: 'editorial', headline, standfirst: headline }),
    );
    const page = read(html);
    expect(page.querySelector('script')).toBeNull();
    expect(page.title).toBe(`${headline} – Torgny`);
    expect(contents(page, 'og:title')).toEqual([headline]);
    expect(contents(page, 'description')).toEqual([headline]);
    expect(html.match(/<\/head>/g)).toHaveLength(1);
  });
});

describe('an article (FR2)', () => {
  it('has the same address with and without parameters (FR1.2)', async () => {
    const fetch = () => answer({ article: makeArticleRow({ slug: 'x' }) });
    const plain = await preview('/articles/x', fetch());
    expect(plain.canonicalUrl).toBe(`${ORIGIN}/articles/x`);
    expect(await preview('/Articles/x/?utm_source=x#del', fetch())).toEqual(plain);
  });

  it('is asked for with the public key only (NFR2)', async () => {
    const fetch = answer({ article: makeArticleRow() });
    await preview('/articles/x', fetch);
    const [address, options] = fetch.mock.calls[0] ?? [];
    expect(String(address)).toBe(`${SUPABASE}/functions/v1/articles`);
    expect(options).toMatchObject({
      method: 'POST',
      headers: { Authorization: 'Bearer public-key', apikey: 'public-key' },
      body: '{"action":"get","slug":"x"}',
    });
  });

  it('uses the beginning of the text without marks when the standfirst is missing (FR2.1)', async () => {
    const short = await articlePreview({
      origin: 'editorial',
      standfirst: null,
      body: '## Rubrik\n\n**Fet** text.',
    });
    expect(short.description).toBe('Rubrik Fet text.');
    const long = await articlePreview({ standfirst: null, body: 'Långt ord '.repeat(50) });
    expect(long.description.length).toBeLessThanOrEqual(160);
    expect(long.description).toMatch(/(Långt|ord)…$/);
    const onlyImage = await articlePreview({ standfirst: null, body: '![Bild](/images/a.webp)' });
    expect(onlyImage.description).toBe(general.description);
  });

  it.each([
    ['contributor', 'sv', 'Av Anna $& Berg. Ingressen.'],
    ['contributor', 'en', 'By Anna $& Berg. Ingressen.'],
    ['editorial', 'sv', 'Ingressen.'],
    ['sponsored', 'sv', 'Ingressen.'],
  ])('says who wrote it when it is %s in %s: %s (US-0206)', async (origin, language, expected) => {
    const contributor = makeContributorRow({ name: 'Anna $& Berg' });
    const standfirst = 'Ingressen.';
    const result = await articlePreview({ origin, language, contributor, standfirst });
    expect(result.description).toBe(expected);
    const long = await articlePreview({ origin, contributor, standfirst: 'ord '.repeat(60) });
    expect(long.description.length).toBeLessThanOrEqual(160);
  });

  it('reads the text of an external analysis as the page does (FR2.1)', async () => {
    const { description } = await articlePreview({
      origin: 'external_analysis',
      contributor: null,
      standfirst: null,
      body: '# Titel\nFörsta **meningen**.\n\n| a | b |\n|---|---|',
      provenance: {
        analysis: { source: 'Riksdagsmonitor', version: 'a1', documents: [], finding_sources: [] },
      },
    });
    expect(description).toBe('Första meningen.');
  });

  it('never cuts a character in half (FR2.1)', async () => {
    for (const standfirst of [`${'a'.repeat(156)} 🇸🇪🇸🇪`, `${'a'.repeat(158)}🎉🎉`]) {
      const { description } = await articlePreview({ origin: 'editorial', standfirst });
      expect(description).toBe(`${standfirst.replace(/[^a]/gu, '')}…`);
    }
  });

  it.each([
    ['sponsored', 'sv', 'Sponsrat: Rubriken'],
    ['sponsored', 'en', 'Sponsored: Rubriken'],
    ['external_analysis', 'sv', 'Extern analys: Rubriken'],
    ['external_analysis', 'en', 'External analysis: Rubriken'],
    ['contributor', 'sv', 'Skribent: Rubriken'],
    ['contributor', 'en', 'Contributor: Rubriken'],
    ['editorial', 'sv', 'Rubriken'],
  ])('labels %s in %s: %s (FR2.2, FR2.3)', async (origin, language, title) => {
    const result = await articlePreview({ origin, language, headline: 'Rubriken' });
    expect(result).toMatchObject({ title, pageTitle: `${title} – Torgny`, language });
  });

  it('sends its own image as a JPEG in the right size (FR4.1)', async () => {
    const stored = `${SUPABASE}/storage/v1/object/public/images/a b.webp`;
    const image = async (lead_image_url: string | null) =>
      new URL((await articlePreview({ lead_image_url })).imageUrl);

    const site = await image('/images/sample/turbines.webp');
    expect(site.origin + site.pathname).toBe(`${ORIGIN}/.netlify/images`);
    expect(Object.fromEntries(site.searchParams)).toEqual({
      url: '/images/sample/turbines.webp',
      w: '1200',
      h: '630',
      fit: 'cover',
      fm: 'jpg',
      q: '80',
    });
    expect((await image(stored)).searchParams.get('url')).toBe(stored.replace(' ', '%20'));
  });

  it.each([
    null,
    'https://other.example/a.jpg',
    '//other.example/a.jpg',
    '/\\other.example/a.jpg',
    'https://',
    `${SUPABASE}/storage/v1/object/public/images/../private/a.jpg`,
    `${SUPABASE}.other.example/storage/v1/object/public/images/a.jpg`,
  ])('uses the common image instead of %s (FR4.1, NFR2)', async (lead_image_url) => {
    expect(await articlePreview({ lead_image_url })).toMatchObject({
      imageUrl: general.imageUrl,
      imageAlt: general.imageAlt,
    });
  });
});

describe('the other pages (FR3)', () => {
  it.each([
    ['/', sv['home.title'], sv['home.title'], sv['home.description'], '/'],
    ['/politik', 'Politik', 'Politik – Torgny', sv['sectionDescription.politik'], '/politik'],
    ['/Sverige/', 'Sverige', 'Sverige – Torgny', sv['sectionDescription.sverige'], '/sverige'],
    [
      '/skribenter',
      'Skriv för Torgny',
      'Skriv för Torgny – Torgny',
      sv['invitation.description'],
      '/skribenter',
    ],
    ['/sok?q=energi', 'Sök', 'Sök – Torgny', sv['search.description'], '/sok'],
    ['/om-torgny', 'Om Torgny', 'Om Torgny – Torgny', sv['about.description'], '/om-torgny'],
    [
      '/integritetspolicy',
      'Integritetspolicy',
      'Integritetspolicy – Torgny',
      sv['privacy.description'],
      '/integritetspolicy',
    ],
    [
      '/skribentvillkor',
      'Villkor för skribenter',
      'Villkor för skribenter – Torgny',
      sv['terms.description'],
      '/skribentvillkor',
    ],
  ])(
    '%s has its own texts and asks for nothing (FR3.1)',
    async (path, title, pageTitle, description, canonical) => {
      const fetch = answer({});
      expect(await preview(path, fetch)).toEqual({
        ...general,
        title,
        pageTitle,
        description,
        canonicalUrl: ORIGIN + canonical,
      });
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('a contributor has a name, a shortened presentation and a portrait (FR3.2)', async () => {
    const contributor = makeContributorRow({ language: 'en', bio: 'Word '.repeat(100) });
    const result = await preview('/skribenter/bart-ketling', answer({ contributor }));
    expect(result).toMatchObject({
      title: 'Bart Ketling',
      type: 'profile',
      language: 'en',
      imageAlt: 'Porträtt av Bart Ketling',
      canonicalUrl: `${ORIGIN}/skribenter/bart-ketling`,
    });
    expect(result.description.length).toBeLessThanOrEqual(160);
    expect(result.imageUrl).toContain('portrait-bart-ketling.webp');
  });
});

describe('when there is nothing to show (FR5)', () => {
  it('a draft or unknown article gives the general preview, and no log line (FR5.1)', async () => {
    const draft = answer({ error: 'Article not found.', headline: 'Hemlig rubrik' }, 404);
    expect(await preview('/articles/utkast', draft)).toEqual(general);
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    '/finns-inte',
    '/articles',
    '/articles/a/b',
    '/articles/%3Cscript%3E',
    '/articles/Stor',
  ])('%s gives the general preview without a question to the API', async (path) => {
    const fetch = answer({});
    expect(await preview(path, fetch)).toEqual(general);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each<[string, typeof fetch, string]>([
    ['an error', answer({ error: 'Hemligt' }, 500), 'HTTP 500'],
    ['no contact', () => Promise.reject(new TypeError('Hemligt')), 'TypeError'],
    ['no JSON', () => Promise.resolve(new Response('<p>Hemligt')), 'SyntaxError'],
    ['a wrong article', answer({ article: { origin: 'Hemligt' } }), 'InvalidArticleDataError'],
    [
      'an unknown origin',
      answer({ article: makeArticleRow({ origin: 'Hemligt' }) }),
      'InvalidArticleDataError',
    ],
  ])(
    '%s gives the general preview and a log line without content (FR5.3, NFR5)',
    async (_, fetch, reason) => {
      expect(await preview('/articles/x', fetch)).toEqual(general);
      expect(log).toHaveBeenCalledOnce();
      const line = log.mock.calls.flat().join(' ');
      expect(line).toContain(reason);
      expect(line).not.toMatch(/hemligt|public-key/i);
    },
  );

  it.each(['/articles/x', '/skribenter/x'])(
    '%s is asked for near the database, wherever the caller is (NFR1)',
    async (path) => {
      const fetch = answer({}, 404);
      await preview(path, fetch);
      const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
      expect(headers.get('x-region')).toBe('eu-central-1');
    },
  );

  it('waits 1.5 seconds at most (NFR1)', async () => {
    const never: typeof fetch = (_, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(options.signal?.reason as Error));
      });
    const start = performance.now();
    expect(await preview('/articles/x', never)).toEqual(general);
    const waited = performance.now() - start;
    expect(waited).toBeGreaterThan(1400);
    expect(waited).toBeLessThan(2000);
    expect(log.mock.calls.flat().join(' ')).toContain('TimeoutError');
  });
});
