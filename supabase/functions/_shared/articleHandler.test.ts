import { describe, expect, it, vi } from 'vitest';
import {
  type AdPlacement,
  type AdRow,
  type ArticleRepository,
  type ArticleRow,
  type ArticleSummaryRow,
  type ContributorRow,
  type Language,
  type ListFilter,
  type PageScope,
  type SearchFilter,
  type TranslationRow,
  MAX_SAVED,
  handleArticlesRequest,
  parseArticlesRequest,
} from './articleHandler.ts';

const redaktionen: ContributorRow = {
  id: 'c-redaktion',
  slug: 'torgnys-redaktion',
  name: 'Torgnys redaktion',
  role: 'Redaktionen',
  language: 'sv',
  bio: 'Redaktionen.',
  portrait_url: null,
  portrait_alt: null,
  topics: [],
};
const bart: ContributorRow = {
  id: 'c-bart',
  slug: 'bart-ketling',
  name: 'Bart Ketling',
  role: 'Politisk analytiker',
  language: 'sv',
  bio: 'Skriver om energi.',
  portrait_url: '/images/sample/portrait-bart-ketling.webp',
  portrait_alt: 'Porträtt av Bart Ketling',
  topics: ['Energi'],
};
const erik: ContributorRow = { ...bart, id: 'c-erik', slug: 'erik-lund', name: 'Erik Lund' };

let seq = 0;
function makeRow(overrides: Partial<ArticleRow> = {}): ArticleRow {
  seq += 1;
  return {
    id: `a-${seq}`,
    slug: `artikel-${seq}`,
    language: 'sv',
    origin: 'contributor',
    status: 'published',
    format: 'analysis',
    sections: ['analys'],
    coverage_area: 'europa',
    topic: 'Energi',
    contributor_id: bart.id,
    paired_article_id: null,
    headline: `Rubrik ${seq}`,
    standfirst: null,
    body: 'Ett två tre',
    lead_image_url: null,
    lead_image_alt: null,
    lead_image_credit: null,
    provenance: null,
    // One day later for each row, also after the hundredth.
    published_at: new Date(Date.UTC(2026, 11, seq, 8)).toISOString(),
    updated_at: '2026-12-01T08:00:00Z',
    ...overrides,
  };
}

interface StoredAd extends AdRow {
  placement: AdPlacement;
  starts_at: string;
  ends_at: string | null;
}

const ad: StoredAd = {
  id: 'ad-1',
  sponsor_name: 'Nordic Energy Group',
  headline: 'Hållbar innovation',
  body: null,
  image_url: null,
  image_alt: null,
  link_url: 'https://example.org',
  published_at: '2026-12-01T06:00:00Z',
  placement: 'homepage',
  starts_at: '2026-12-01T06:00:00Z',
  ends_at: null,
};
const NOW = new Date('2026-12-10T12:00:00Z');

const onPage = (row: ArticleRow, { section, coverage }: PageScope) =>
  (!section || row.sections.includes(section)) && (!coverage || row.coverage_area === coverage);

/** In-memory fake with the same contract as the real repository: published rows only. */
function fakeRepository(
  rows: ArticleRow[],
  contributors: ContributorRow[] = [redaktionen, bart, erik],
  ads: StoredAd[] = [ad],
  // What the database function article_translations gives; what it leaves out is tested in
  // supabase/tests/article_translations.test.sql.
  translations: TranslationRow[] = [],
): ArticleRepository {
  const published = () =>
    rows
      .filter((row) => row.status === 'published')
      .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''));
  const toSummary = (row: ArticleRow): ArticleSummaryRow => {
    const contributor = contributors.find((c) => c.id === row.contributor_id);
    return {
      id: row.id,
      slug: row.slug,
      language: row.language,
      origin: row.origin,
      format: row.format,
      sections: row.sections,
      coverage_area: row.coverage_area,
      topic: row.topic,
      paired_article_id: row.paired_article_id,
      headline: row.headline,
      standfirst: row.standfirst,
      body_word_count: row.body.split(/\s+/).length,
      lead_image_url: row.lead_image_url,
      lead_image_alt: row.lead_image_alt,
      published_at: row.published_at,
      contributor: contributor
        ? {
            slug: contributor.slug,
            name: contributor.name,
            role: contributor.role,
            portrait_url: contributor.portrait_url,
            portrait_alt: contributor.portrait_alt,
          }
        : null,
      source_name:
        (row.provenance as { analysis?: { source: string } } | null)?.analysis?.source ?? null,
    };
  };
  const analysisId = (row: ArticleRow) =>
    (row.provenance as { analysis?: { id?: string } } | null)?.analysis?.id;
  /** The published language version of a row, as the database function language_versions gives it. */
  const versionOf = (row: ArticleRow) =>
    published().find(
      (other) =>
        translations.some((link) => link.article_id === row.id && link.other_id === other.id) ||
        (other.language !== row.language &&
          analysisId(row) !== undefined &&
          analysisId(other) === analysisId(row)),
    );
  /** Two versions that are both there are one, as in the database function articles_for_reader. */
  const forReader = (matching: ArticleRow[], reader?: Language) =>
    matching.filter((row) => {
      const other = versionOf(row);
      return !reader || row.language === reader || !other || !matching.includes(other);
    });
  return {
    findLanguageVersions: vi.fn(async (ids: string[]) =>
      published().flatMap((row) => {
        const other = versionOf(row);
        return other && ids.includes(row.id) ? [{ article_id: row.id, other_id: other.id }] : [];
      }),
    ),
    findPublishedBySlug: vi.fn(
      async (slug: string) => published().find((r) => r.slug === slug) ?? null,
    ),
    findPublishedSummaryById: vi.fn(async (id: string) => {
      const row = published().find((r) => r.id === id);
      return row ? toSummary(row) : null;
    }),
    findPublishedSummaries: vi.fn(async (column: 'slug' | 'id', values: string[]) =>
      published()
        .filter((r) => values.includes(r[column]))
        .map(toSummary),
    ),
    findPublishedPairingTo: vi.fn(async (id: string) => {
      const row = published().find((r) => r.paired_article_id === id);
      return row ? toSummary(row) : null;
    }),
    findPublishedLanguageVersion: vi.fn(async (analysisId: string, language: string) => {
      const row = published().find(
        (r) =>
          r.language !== language &&
          (r.provenance as { analysis?: { id?: string } } | null)?.analysis?.id === analysisId,
      );
      return row ? { slug: row.slug, headline: row.headline, language: row.language } : null;
    }),
    findTranslations: vi.fn(async (ids: string[]) =>
      translations.filter((link) => ids.includes(link.article_id)),
    ),
    findCorrections: vi.fn(async () => []),
    findDates: vi.fn(async () => null),
    listPublished: vi.fn(async (filter: ListFilter) => {
      const matching = forReader(
        published().filter(
          (r) =>
            onPage(r, filter) &&
            (!filter.format || r.format === filter.format) &&
            (filter.topic === undefined || r.topic === filter.topic) &&
            (!filter.language || r.language === filter.language) &&
            (!filter.contributorId || r.contributor_id === filter.contributorId) &&
            (!filter.origin || r.origin === filter.origin) &&
            (!filter.excludeOrigin || r.origin !== filter.excludeOrigin),
        ),
        filter.readerLanguage,
      );
      return {
        rows: matching.slice(filter.offset, filter.offset + filter.limit).map(toSummary),
        total: matching.length,
      };
    }),
    // Matches headlines only: which fields match, and the ranking, are the database's
    // (supabase/tests/reader_discovery.test.sql).
    searchPublished: vi.fn(async (query: string, filter: SearchFilter) => {
      const matching = published().filter(
        (r) =>
          r.headline.includes(query) &&
          onPage(r, filter) &&
          (!filter.format || r.format === filter.format) &&
          (filter.topic === undefined || r.topic === filter.topic) &&
          (!filter.language || r.language === filter.language),
      );
      return {
        rows: matching.slice(filter.offset, filter.offset + filter.limit).map(toSummary),
        total: matching.length,
      };
    }),
    filterOptions: vi.fn(async (scope: PageScope) => {
      const onThisPage = published().filter((r) => onPage(r, scope));
      const distinct = (values: (string | null)[]) =>
        [...new Set(values.filter((value) => value !== null))].sort();
      return {
        formats: distinct(onThisPage.map((r) => r.format)),
        coverage_areas: distinct(onThisPage.map((r) => r.coverage_area)),
        topics: distinct(onThisPage.map((r) => r.topic)),
        languages: distinct(onThisPage.map((r) => r.language)),
      };
    }),
    newestActiveAd: vi.fn(async (placement: AdPlacement, now: Date) => {
      const active = ads.filter(
        (a) =>
          a.placement === placement &&
          new Date(a.starts_at) <= now &&
          (a.ends_at === null || now < new Date(a.ends_at)),
      );
      return (
        active.sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))[0] ?? null
      );
    }),
    findContributorById: vi.fn(async (id: string) => contributors.find((c) => c.id === id) ?? null),
    findContributorBySlug: vi.fn(
      async (slug: string) => contributors.find((c) => c.slug === slug) ?? null,
    ),
    listContributors: vi.fn(async () => contributors),
    searchContributors: vi.fn(async (query: string, limit: number) =>
      contributors.filter((c) => c.name.includes(query)).slice(0, limit),
    ),
    countPublishedByContributor: vi.fn(async (ids: string[], reader?: Language) => {
      const counts: Record<string, number> = {};
      for (const row of forReader(published(), reader)) {
        if (row.contributor_id !== null && ids.includes(row.contributor_id))
          counts[row.contributor_id] = (counts[row.contributor_id] ?? 0) + 1;
      }
      return counts;
    }),
  };
}

/** An external analysis: its author is its source, and it has no contributor. */
const makeExternal = (overrides: Partial<ArticleRow> = {}) =>
  makeRow({
    origin: 'external_analysis',
    contributor_id: null,
    provenance: { analysis: { source: 'Riksdagsmonitor', version: 'a'.repeat(16) } },
    ...overrides,
  });

/** Both rows of a link where the two articles are published (translations FR3.1). */
const linked = (translation: ArticleRow, original: ArticleRow, mark = 'machine') => {
  const row = (article: ArticleRow, other: ArticleRow, ownMark: string | null): TranslationRow => ({
    article_id: article.id,
    mark: ownMark,
    other_id: other.id,
    other_slug: other.slug,
    other_headline: other.headline,
    other_language: other.language,
  });
  return [row(translation, original, mark), row(original, translation, null)];
};

const silentLogger = { error: vi.fn() };

describe('parseArticlesRequest', () => {
  it('applies list defaults (limit 9, offset 0)', () => {
    expect(parseArticlesRequest({ action: 'list' })).toEqual({
      ok: true,
      request: { action: 'list', limit: 9, offset: 0 },
    });
  });

  it('accepts every valid list parameter', () => {
    expect(
      parseArticlesRequest({
        action: 'list',
        section: 'eu',
        format: 'notice',
        coverage: 'europa',
        topic: 'Energi & klimat',
        language: 'en',
        contributor: 'bart-ketling',
        limit: 24,
        offset: 18,
      }),
    ).toEqual({
      ok: true,
      request: {
        action: 'list',
        section: 'eu',
        format: 'notice',
        coverage: 'europa',
        topic: 'Energi & klimat',
        language: 'en',
        contributor: 'bart-ketling',
        limit: 24,
        offset: 18,
      },
    });
  });

  it.each([
    [{ action: 'list', section: 'sport' }, 'Unknown section.'],
    [{ action: 'list', format: 'podcast' }, 'Unknown format.'],
    [{ action: 'list', coverage: 'mars' }, 'Unknown coverage area.'],
    [{ action: 'list', language: 'de' }, 'Unknown language.'],
    [{ action: 'list', topic: 42 }, 'Invalid topic.'],
    [{ action: 'filters', section: 'sport' }, 'Unknown section.'],
    [{ action: 'filters', coverage: 'mars' }, 'Unknown coverage area.'],
    [{ action: 'list', contributor: 'Bart Ketling' }, 'Invalid contributor.'],
    [{ action: 'list', limit: 0 }, 'limit must be an integer from 1 to 24.'],
    [{ action: 'list', limit: 25 }, 'limit must be an integer from 1 to 24.'],
    [{ action: 'list', limit: 2.5 }, 'limit must be an integer from 1 to 24.'],
    [{ action: 'list', offset: -1 }, 'offset must be a non-negative integer.'],
    [{ action: 'list', offset: '9' }, 'offset must be a non-negative integer.'],
    [{ action: 'contributor', slug: '../x' }, 'Invalid slug.'],
    [{ action: 'get' }, 'Invalid slug.'],
    [{ action: 'delete' }, 'Unknown action.'],
    [[], 'Request body must be a JSON object.'],
  ])('rejects %j with "%s"', (input, message) => {
    expect(parseArticlesRequest(input)).toEqual({ ok: false, message });
  });
});

describe('handleArticlesRequest: get', () => {
  it('returns the article with its contributor and article count', async () => {
    const row = makeRow({ slug: 'europa' });
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'europa' },
      fakeRepository([row]),
      silentLogger,
    );
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      article: {
        ...row,
        contributor: {
          slug: 'bart-ketling',
          name: 'Bart Ketling',
          role: 'Politisk analytiker',
          bio: 'Skriver om energi.',
          portrait_url: '/images/sample/portrait-bart-ketling.webp',
          portrait_alt: 'Porträtt av Bart Ketling',
          language: 'sv',
          topics: ['Energi'],
          article_count: 1,
        },
        author_name: 'Bart Ketling',
        pair: null,
        language_version: null,
        translation: null,
        corrections: [],
        first_published_at: null,
        changed_at: null,
      },
    });
  });

  it('gives when the article was first published and last updated, and its other dates as before (updates FR1.1, FR2.1, FR2.3)', async () => {
    const row = makeRow({ slug: 'europa' });
    // Which times these are is tested in supabase/tests/article_dates.test.sql.
    const dates = {
      first_published_at: '2026-11-20T08:00:00Z',
      changed_at: '2026-12-08T08:00:00Z',
    };
    const repo = { ...fakeRepository([row]), findDates: vi.fn(async () => dates) };
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'europa' },
      repo,
      silentLogger,
    );
    expect(repo.findDates).toHaveBeenCalledExactlyOnceWith(row.id);
    expect(result.body).toMatchObject({
      article: { ...dates, published_at: row.published_at, updated_at: row.updated_at },
    });
  });

  it('gives the corrections of the article asked for, in the order they came (corrections FR4.2)', async () => {
    const row = makeRow({ slug: 'europa' });
    // Which of them readers may see is tested in supabase/tests/article_corrections.test.sql.
    const corrections = [
      { what_changed: 'Namnet.', why: 'Fel i källan.', published_at: '2026-12-09T08:00:00Z' },
      { what_changed: 'Årtalet.', why: 'Skrivfel.', published_at: '2026-12-08T08:00:00Z' },
    ];
    const repo = { ...fakeRepository([row]), findCorrections: vi.fn(async () => corrections) };
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'europa' },
      repo,
      silentLogger,
    );
    expect(repo.findCorrections).toHaveBeenCalledExactlyOnceWith(row.id);
    expect(result.body).toMatchObject({
      article: { corrections, published_at: row.published_at },
    });
  });

  it('keeps author_name for the previous frontend during a deploy (expand, then contract)', async () => {
    const row = makeRow({ slug: 'europa' });
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'europa' },
      fakeRepository([row]),
      silentLogger,
    );
    const article = (result.body as { article: { author_name: unknown } }).article;
    expect(article.author_name).toBe('Bart Ketling');
  });

  it('resolves an opposing-view pair in both directions (FR2.5, FR7.4)', async () => {
    const yes = makeRow({ slug: 'ja', format: 'opposing_view', contributor_id: erik.id });
    const no = makeRow({ slug: 'nej', format: 'opposing_view', paired_article_id: yes.id });
    const repo = fakeRepository([yes, no]);

    const fromNo = await handleArticlesRequest({ action: 'get', slug: 'nej' }, repo, silentLogger);
    expect((fromNo.body as { article: { pair: unknown } }).article.pair).toEqual({
      slug: 'ja',
      headline: yes.headline,
      contributor_name: 'Erik Lund',
    });

    const fromYes = await handleArticlesRequest({ action: 'get', slug: 'ja' }, repo, silentLogger);
    expect((fromYes.body as { article: { pair: { slug: string } } }).article.pair.slug).toBe('nej');
  });

  it('returns an external analysis with its sources and without a contributor (review FR4.5, FR5.2)', async () => {
    const row = makeExternal({ slug: 'extern' });
    const repo = fakeRepository([row]);
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'extern' },
      repo,
      silentLogger,
    );
    expect(result).toMatchObject({
      status: 200,
      body: {
        article: { provenance: row.provenance, contributor: null, author_name: null, pair: null },
      },
    });
    expect(repo.findContributorById).not.toHaveBeenCalled();
  });

  describe('the same analysis in the other language (languages FR1)', () => {
    const analysis = (id: string, version = 'a') => ({
      analysis: { id, source: 'Riksdagsmonitor', version: version.repeat(16) },
    });
    const swedish = makeExternal({ slug: 'varmen', provenance: analysis('n-1') });
    const english = makeExternal({
      slug: 'the-heat',
      language: 'en',
      headline: 'Members ask about the heat',
      provenance: analysis('n-1'),
    });
    const other = makeExternal({ slug: 'schools', language: 'en', provenance: analysis('n-2') });
    const versionOf = async (slug: string, rows: ArticleRow[]) => {
      const { body } = await handleArticlesRequest(
        { action: 'get', slug },
        fakeRepository(rows),
        silentLogger,
      );
      return (body as { article: { language_version: unknown } }).article.language_version;
    };

    it('gives each article the address, title and language of the other, and no more (FR1.1, NFR1)', async () => {
      const rows = [swedish, english, other];
      expect(await versionOf('varmen', rows)).toEqual({
        slug: 'the-heat',
        headline: 'Members ask about the heat',
        language: 'en',
      });
      expect(await versionOf('the-heat', rows)).toEqual({
        slug: 'varmen',
        headline: swedish.headline,
        language: 'sv',
      });
    });

    it('gives nothing when only one language is published, and never reveals a draft (FR1.3, NFR1)', async () => {
      expect(await versionOf('varmen', [swedish, other])).toBeNull();
      expect(await versionOf('varmen', [swedish, { ...english, status: 'draft' }])).toBeNull();
    });

    it('finds the other also when it publishes another version of the analysis (FR1.4)', async () => {
      const newer = { ...english, provenance: analysis('n-1', 'b') };
      expect(await versionOf('varmen', [swedish, newer])).toMatchObject({ slug: 'the-heat' });
    });

    it('does not join two of Torgny’s own articles that build on the same analysis', async () => {
      const provenance = { built_on: [{ id: 'n-1', language: 'sv' }] };
      const own = makeRow({ slug: 'ledare', provenance });
      const translated = makeRow({ slug: 'editorial', language: 'en', provenance });
      expect(await versionOf('ledare', [own, translated, english])).toBeNull();
      expect(await versionOf('varmen', [swedish, translated])).toBeNull();
    });
  });

  describe('a translation and its original (translations FR3)', () => {
    const original = makeRow({ slug: 'frihet' });
    const translation = makeRow({ slug: 'freedom', language: 'en', headline: 'Freedom' });
    const translationOf = async (slug: string, links: TranslationRow[]) => {
      const { body } = await handleArticlesRequest(
        { action: 'get', slug },
        fakeRepository([original, translation], undefined, undefined, links),
        silentLogger,
      );
      return (body as { article: { translation: unknown } }).article.translation;
    };

    it('leads both ways, and only the translation has a mark (FR3.1, FR3.2)', async () => {
      const links = linked(translation, original, 'reviewed');
      expect(await translationOf('frihet', links)).toEqual({
        mark: null,
        other: { slug: 'freedom', headline: 'Freedom', language: 'en' },
      });
      expect(await translationOf('freedom', links)).toEqual({
        mark: 'reviewed',
        other: { slug: 'frihet', headline: original.headline, language: 'sv' },
      });
    });

    it('still says that it is a translation when the original is not public, and no more (FR3.3)', async () => {
      const alone: TranslationRow = {
        article_id: translation.id,
        mark: 'machine',
        other_id: null,
        other_slug: null,
        other_headline: null,
        other_language: null,
      };
      expect(await translationOf('freedom', [alone])).toEqual({ mark: 'machine', other: null });
      expect(await translationOf('frihet', [alone])).toBeNull();
    });
  });

  it('returns 404 for an unknown or draft slug without revealing the draft (FR2.7)', async () => {
    const draft = makeRow({ slug: 'utkast', status: 'draft', headline: 'Hemligt utkast' });
    const repo = fakeRepository([draft]);
    for (const slug of ['utkast', 'finns-inte']) {
      const result = await handleArticlesRequest({ action: 'get', slug }, repo, silentLogger);
      expect(result).toEqual({ status: 404, body: { error: 'Article not found.' } });
    }
  });

  it('returns 400 for a malformed slug without calling the repository', async () => {
    const repo = fakeRepository([]);
    const result = await handleArticlesRequest(
      { action: 'get', slug: "x'; drop table articles;--" },
      repo,
      silentLogger,
    );
    expect(result.status).toBe(400);
    expect(repo.findPublishedBySlug).not.toHaveBeenCalled();
  });
});

describe('handleArticlesRequest: list', () => {
  it('filters by section and returns pages with the total (FR8.1, FR8.3)', async () => {
    const rows = Array.from({ length: 12 }, () => makeRow({ sections: ['eu'] }));
    rows.push(makeRow({ sections: ['politik'] }), makeRow({ sections: ['eu'], status: 'draft' }));
    const repo = fakeRepository(rows);

    const first = await handleArticlesRequest(
      { action: 'list', section: 'eu' },
      repo,
      silentLogger,
    );
    const body = first.body as { articles: ArticleSummaryRow[]; total: number };
    expect(body.total).toBe(12);
    expect(body.articles).toHaveLength(9);
    // Newest first.
    expect(String(body.articles[0]?.published_at) > String(body.articles[1]?.published_at)).toBe(
      true,
    );

    const second = await handleArticlesRequest(
      { action: 'list', section: 'eu', offset: 9 },
      repo,
      silentLogger,
    );
    expect((second.body as { articles: unknown[] }).articles).toHaveLength(3);
  });

  it('names the source of an external analysis in lists (review FR4.5)', async () => {
    const result = await handleArticlesRequest(
      { action: 'list' },
      fakeRepository([makeExternal(), makeRow()]),
      silentLogger,
    );
    expect(result.body).toMatchObject({
      articles: [
        { source_name: null, contributor: { name: 'Bart Ketling' } },
        { source_name: 'Riksdagsmonitor', contributor: null, origin: 'external_analysis' },
      ],
    });
  });

  it('filters by format and by contributor slug', async () => {
    const repo = fakeRepository([
      makeRow({ format: 'notice', contributor_id: redaktionen.id }),
      makeRow({ format: 'analysis' }),
    ]);
    const byFormat = await handleArticlesRequest(
      { action: 'list', format: 'notice' },
      repo,
      silentLogger,
    );
    expect((byFormat.body as { total: number }).total).toBe(1);

    const byContributor = await handleArticlesRequest(
      { action: 'list', contributor: 'bart-ketling' },
      repo,
      silentLogger,
    );
    expect((byContributor.body as { total: number }).total).toBe(1);
  });

  it('combines coverage area, topic, language and format, with the filtered total (FR3.3)', async () => {
    const match = { coverage_area: 'sverige', topic: 'Skola', language: 'en', format: 'explainer' };
    const repo = fakeRepository([
      makeRow({ ...match, slug: 'traff', origin: 'external_analysis' }),
      makeRow({ ...match, coverage_area: 'europa' }),
      makeRow({ ...match, topic: 'skola' }),
      makeRow({ ...match, language: 'sv' }),
      makeRow({ ...match, format: 'notice' }),
      makeRow({ ...match, status: 'draft' }),
      makeRow({ ...match, slug: 'europa-pa-svenska', coverage_area: 'europa', language: 'sv' }),
    ]);
    const result = await handleArticlesRequest(
      { action: 'list', coverage: 'sverige', topic: 'Skola', language: 'en', format: 'explainer' },
      repo,
      silentLogger,
    );
    // The summary carries the origin (FR1.2).
    expect(result.body).toMatchObject({
      articles: [{ slug: 'traff', origin: 'external_analysis' }],
      total: 1,
    });
    expect((result.body as { articles: unknown[] }).articles).toHaveLength(1);

    // Coverage area and language say nothing about each other (US-0706 AC4).
    const european = await handleArticlesRequest(
      { action: 'list', coverage: 'europa', language: 'sv' },
      repo,
      silentLogger,
    );
    expect(european.body).toMatchObject({ articles: [{ slug: 'europa-pa-svenska' }], total: 1 });
  });

  it.each([
    ['too long', 'x'.repeat(201)],
    ['with a NUL character', 'Ener\u0000gi'],
    ['with a line break', 'Ener\ngi'],
  ])(
    'answers a topic %s with an empty page, without the database (FR3.7)',
    async (_name, topic) => {
      const repo = fakeRepository([makeRow()]);
      const result = await handleArticlesRequest({ action: 'list', topic }, repo, silentLogger);
      expect(result).toEqual({ status: 200, body: { articles: [], total: 0 } });
      expect(repo.listPublished).not.toHaveBeenCalled();
    },
  );

  it('answers an unknown topic with an empty page (FR3.7)', async () => {
    const result = await handleArticlesRequest(
      { action: 'list', topic: 'Finns inte' },
      fakeRepository([makeRow()]),
      silentLogger,
    );
    expect(result).toEqual({ status: 200, body: { articles: [], total: 0 } });
  });

  it('returns an empty page for an unknown contributor', async () => {
    const result = await handleArticlesRequest(
      { action: 'list', contributor: 'finns-inte' },
      fakeRepository([makeRow()]),
      silentLogger,
    );
    expect(result).toEqual({ status: 200, body: { articles: [], total: 0 } });
  });

  it('rejects an unknown section with 400 (FR8.1)', async () => {
    const result = await handleArticlesRequest(
      { action: 'list', section: 'sport' },
      fakeRepository([]),
      silentLogger,
    );
    expect(result).toEqual({ status: 400, body: { error: 'Unknown section.' } });
  });
});

describe('handleArticlesRequest: filters', () => {
  const rows = () => [
    makeRow({ sections: ['eu'], topic: 'Energi', format: 'notice' }),
    makeRow({ sections: ['eu'], coverage_area: 'sverige', topic: 'Skola', language: 'en' }),
    makeRow({ sections: ['debatt'], coverage_area: 'varlden', topic: 'Handel', format: 'column' }),
    makeRow({ sections: ['eu'], topic: 'Hemligt', format: 'series', status: 'draft' }),
  ];

  it('returns the values that published articles in the section have (FR2.3, FR3.4)', async () => {
    const result = await handleArticlesRequest(
      { action: 'filters', section: 'eu' },
      fakeRepository(rows()),
      silentLogger,
    );
    expect(result).toEqual({
      status: 200,
      body: {
        filters: {
          formats: ['analysis', 'notice'],
          coverage_areas: ['europa', 'sverige'],
          topics: ['Energi', 'Skola'],
          languages: ['en', 'sv'],
        },
      },
    });
  });

  it('looks only at the page, never at the chosen filters (FR3.4)', async () => {
    const repo = fakeRepository(rows());
    const result = await handleArticlesRequest(
      { action: 'filters', coverage: 'varlden', format: 'notice', language: 'en', topic: 'Energi' },
      repo,
      silentLogger,
    );
    expect(repo.filterOptions).toHaveBeenCalledWith({ section: undefined, coverage: 'varlden' });
    expect(result.body).toMatchObject({ filters: { formats: ['column'], topics: ['Handel'] } });
  });
});

type Home = {
  home: {
    lead: ArticleSummaryRow | null;
    editorial: ArticleSummaryRow | null;
    big_question: ArticleSummaryRow | null;
    opposing: { first: ArticleSummaryRow; second: ArticleSummaryRow } | null;
    notice: ArticleSummaryRow | null;
    eu_monitor: ArticleSummaryRow | null;
    contributor: { slug: string; article_count: number } | null;
    ad: AdRow | null;
  };
};

describe('handleArticlesRequest: home', () => {
  it('fills each slot with the newest published item of its format (FR6.2)', async () => {
    const olderAnalysis = makeRow({ slug: 'aldre-analys' });
    const newerAnalysis = makeRow({ slug: 'nyare-analys' });
    const draftAnalysis = makeRow({ slug: 'utkast-analys', status: 'draft' });
    const olderEditorial = makeRow({
      slug: 'aldre-ledare',
      format: 'editorial',
      contributor_id: redaktionen.id,
      published_at: '2026-12-01T08:00:00Z',
    });
    const newerEditorial = makeRow({
      slug: 'nyare-ledare',
      format: 'editorial',
      contributor_id: redaktionen.id,
      published_at: '2026-12-05T08:00:00Z',
    });
    const draftEditorial = makeRow({
      slug: 'utkast-ledare',
      format: 'editorial',
      contributor_id: redaktionen.id,
      status: 'draft',
      published_at: '2026-12-06T08:00:00Z',
    });
    const question = makeRow({
      slug: 'fraga',
      format: 'big_question',
      contributor_id: redaktionen.id,
    });
    const yes = makeRow({ slug: 'ja', format: 'opposing_view', contributor_id: erik.id });
    const no = makeRow({ slug: 'nej', format: 'opposing_view', paired_article_id: yes.id });
    const notice = makeRow({ slug: 'notis', format: 'notice', contributor_id: redaktionen.id });
    const monitor = makeRow({
      slug: 'monitor',
      format: 'eu_monitor',
      contributor_id: redaktionen.id,
    });

    const result = await handleArticlesRequest(
      { action: 'home' },
      fakeRepository([
        olderAnalysis,
        newerAnalysis,
        draftAnalysis,
        olderEditorial,
        newerEditorial,
        draftEditorial,
        question,
        yes,
        no,
        notice,
        monitor,
      ]),
      silentLogger,
      NOW,
    );

    const { home } = result.body as Home;
    expect(result.status).toBe(200);
    expect(home.lead?.slug).toBe('nyare-analys');
    expect(home.editorial?.slug).toBe('nyare-ledare');
    expect(home.big_question?.slug).toBe('fraga');
    expect([home.opposing?.first.slug, home.opposing?.second.slug]).toEqual(['ja', 'nej']);
    expect(home.notice?.slug).toBe('notis');
    expect(home.eu_monitor?.slug).toBe('monitor');
    expect(home.ad?.sponsor_name).toBe('Nordic Energy Group');
    // The lead's contributor with their published article count (Bart: 2 analyses + "nej").
    expect(home.contributor).toMatchObject({ slug: 'bart-ketling', article_count: 3 });
  });

  it('never picks an external analysis as the lead story (review FR5.6)', async () => {
    const own = makeRow({ slug: 'egen' });
    const home = async (rows: ArticleRow[]) => {
      const result = await handleArticlesRequest(
        { action: 'home' },
        fakeRepository(rows),
        silentLogger,
        NOW,
      );
      return (result.body as Home).home;
    };
    expect((await home([own, makeExternal()])).lead?.slug).toBe('egen');
    expect((await home([makeExternal()])).lead).toBeNull();
  });

  it('returns null for slots without published content (FR6.3)', async () => {
    const lonelyOpposing = makeRow({ format: 'opposing_view' });
    const result = await handleArticlesRequest(
      { action: 'home' },
      fakeRepository([lonelyOpposing], [redaktionen, bart], []),
      silentLogger,
    );
    const { home } = result.body as Home;
    expect(home.lead).toBeNull();
    expect(home.editorial).toBeNull();
    expect(home.big_question).toBeNull();
    expect(home.opposing).toBeNull();
    expect(home.notice).toBeNull();
    expect(home.eu_monitor).toBeNull();
    expect(home.ad).toBeNull();
  });

  it('shows the newest ad that is active at the given time, or none (FR5.4)', async () => {
    const future = {
      ...ad,
      id: 'ad-framtida',
      published_at: '2026-12-09T06:00:00Z',
      starts_at: '2026-12-10T12:00:01Z',
    };
    const ended = {
      ...ad,
      id: 'ad-avslutad',
      published_at: '2026-12-08T06:00:00Z',
      ends_at: NOW.toISOString(),
    };
    const homeAd = async (ads: StoredAd[]) => {
      const repo = fakeRepository([], [redaktionen], ads);
      const result = await handleArticlesRequest({ action: 'home' }, repo, silentLogger, NOW);
      expect(repo.newestActiveAd).toHaveBeenCalledWith('homepage', NOW);
      return (result.body as Home).home.ad;
    };
    expect((await homeAd([future, ended, ad]))?.id).toBe('ad-1');
    expect(await homeAd([future, ended])).toBeNull();
  });

  it('shows the newest non-editorial contributor when the lead is editorial', async () => {
    const editorialLead = makeRow({
      format: 'analysis',
      origin: 'editorial',
      contributor_id: redaktionen.id,
    });
    const byErik = makeRow({
      format: 'opposing_view',
      origin: 'contributor',
      contributor_id: erik.id,
    });
    const result = await handleArticlesRequest(
      { action: 'home' },
      fakeRepository([byErik, editorialLead]),
      silentLogger,
    );
    expect((result.body as Home).home.contributor).toMatchObject({
      slug: 'erik-lund',
      article_count: 1,
    });
  });

  it('leaves the contributor card out when only the editorial desk has published', async () => {
    const result = await handleArticlesRequest(
      { action: 'home' },
      fakeRepository([makeRow({ origin: 'editorial', contributor_id: redaktionen.id })]),
      silentLogger,
    );
    expect((result.body as Home).home.contributor).toBeNull();
  });
});

describe('handleArticlesRequest: contributors', () => {
  it('returns one contributor with its count, and 404 when unknown (FR9.1, FR9.3)', async () => {
    const repo = fakeRepository([makeRow(), makeRow(), makeRow({ status: 'draft' })]);
    const found = await handleArticlesRequest(
      { action: 'contributor', slug: 'bart-ketling' },
      repo,
      silentLogger,
    );
    expect(found.body).toMatchObject({
      contributor: { slug: 'bart-ketling', article_count: 2, language: 'sv' },
    });
    expect(found.body).not.toHaveProperty('contributor.id');

    const missing = await handleArticlesRequest(
      { action: 'contributor', slug: 'finns-inte' },
      repo,
      silentLogger,
    );
    expect(missing).toEqual({ status: 404, body: { error: 'Contributor not found.' } });
  });

  it('lists every contributor with article counts (FR9.2)', async () => {
    const result = await handleArticlesRequest(
      { action: 'contributors' },
      fakeRepository([makeRow(), makeRow({ contributor_id: erik.id })]),
      silentLogger,
    );
    const { contributors } = result.body as {
      contributors: { slug: string; article_count: number }[];
    };
    expect(contributors.map((c) => [c.slug, c.article_count])).toEqual([
      ['torgnys-redaktion', 0],
      ['bart-ketling', 1],
      ['erik-lund', 1],
    ]);
  });
});

describe('handleArticlesRequest: search (FR2)', () => {
  const search = (input: Record<string, unknown>, repo: ArticleRepository) =>
    handleArticlesRequest({ action: 'list', ...input }, repo, silentLogger);

  it('passes on the text with every filter and the paging, and answers like a list (FR2.2, FR2.6, FR2.8)', async () => {
    const repo = fakeRepository([
      makeRow({ headline: 'Elpriset', slug: 'traff' }),
      makeRow({ headline: 'Skolan' }),
      makeRow({ headline: 'Elpriset i utkast', status: 'draft' }),
    ]);
    const filters = {
      section: 'analys',
      coverage: 'europa',
      format: 'analysis',
      topic: 'Energi',
      language: 'sv',
    };
    const result = await search({ q: '  Elpriset ', ...filters, limit: 5, offset: 0 }, repo);
    expect(repo.searchPublished).toHaveBeenCalledWith('Elpriset', {
      ...filters,
      limit: 5,
      offset: 0,
    });
    expect(result).toMatchObject({
      status: 200,
      body: { articles: [{ slug: 'traff' }], total: 1 },
    });
    expect(repo.listPublished).not.toHaveBeenCalled();
  });

  it('says where the other language version of a hit is (translations FR4.2)', async () => {
    const original = makeRow({ headline: 'Elpriset', slug: 'elpriset' });
    const translation = makeRow({ headline: 'The price', slug: 'the-price', language: 'en' });
    const alone = makeRow({ headline: 'Elpriset igen', slug: 'elpriset-igen' });
    const repo = fakeRepository(
      [original, translation, alone],
      undefined,
      undefined,
      linked(translation, original),
    );
    expect(await search({ q: 'Elpriset' }, repo)).toMatchObject({
      body: {
        articles: [
          { slug: 'elpriset-igen', other_language: null },
          { slug: 'elpriset', other_language: { slug: 'the-price', language: 'en' } },
        ],
      },
    });
  });

  it('accepts 2 to 100 characters, also only symbols, and turns what the database rejects into spaces (FR2.10)', async () => {
    const repo = fakeRepository([]);
    for (const [q, passedOn] of [
      ['EU', 'EU'],
      ['å'.repeat(100), 'å'.repeat(100)],
      ['😀'.repeat(100), '😀'.repeat(100)],
      [`"':*&|!()%\\`, `"':*&|!()%\\`],
      ['en\u0000ergi\ud800pris', 'en ergi pris'],
      ['kärnkraft', 'kärnkraft'],
    ]) {
      const result = await search({ q }, repo);
      expect(result).toEqual({ status: 200, body: { articles: [], total: 0 } });
      expect(repo.searchPublished).toHaveBeenLastCalledWith(
        passedOn,
        expect.objectContaining({ limit: 9, offset: 0 }),
      );
    }
  });

  it.each([
    ['empty', ''],
    ['one character', ' a '],
    ['only control characters', '\u0000\u0000\u0000'],
    ['101 characters', 'x'.repeat(101)],
    ['a number', 42],
    ['null', null],
    ['a list', ['energi']],
  ])('rejects a text that is %s, for articles and contributors (FR2.10)', async (_name, q) => {
    const repo = fakeRepository([makeRow()]);
    const message = { status: 400, body: { error: 'q must be a string of 2 to 100 characters.' } };
    expect(await search({ q }, repo)).toEqual(message);
    expect(
      await handleArticlesRequest({ action: 'search_contributors', q }, repo, silentLogger),
    ).toEqual(message);
    expect(repo.searchPublished).not.toHaveBeenCalled();
    expect(repo.searchContributors).not.toHaveBeenCalled();
  });

  it('refuses a contributor filter together with a text, instead of ignoring it', async () => {
    const result = await search({ q: 'energi', contributor: 'bart-ketling' }, fakeRepository([]));
    expect(result.status).toBe(400);
  });

  it('finds up to three contributors with their article counts (FR2.3)', async () => {
    const many = ['a', 'b', 'c', 'd'].map((id) => ({ ...bart, id, slug: id, name: `Lund ${id}` }));
    const repo = fakeRepository([makeRow({ contributor_id: 'a' })], many);
    const result = await handleArticlesRequest(
      { action: 'search_contributors', q: 'Lund' },
      repo,
      silentLogger,
    );
    const { contributors } = result.body as {
      contributors: { slug: string; article_count: number }[];
    };
    expect(contributors.map((c) => [c.slug, c.article_count])).toEqual([
      ['a', 1],
      ['b', 0],
      ['c', 0],
    ]);
    expect(contributors[0]).not.toHaveProperty('id');
  });
});

describe('handleArticlesRequest: related (FR1)', () => {
  type Related = {
    related: { articles: ArticleSummaryRow[]; contributors: { slug: string }[] };
  };
  const related = async (slug: string, repo: ArticleRepository) => {
    const result = await handleArticlesRequest({ action: 'related', slug }, repo, silentLogger);
    expect(result.status).toBe(200);
    const body = result.body as Related;
    return {
      articles: body.related.articles.map((a) => a.slug),
      contributors: body.related.contributors.map((c) => c.slug),
    };
  };

  it('puts the same topic first, then the same contributor, newest first, at most three (FR1.1, FR1.2)', async () => {
    const repo = fakeRepository([
      makeRow({ slug: 'amne-aldre', contributor_id: erik.id }),
      // On the topic and by the same contributor: shown once (FR1.3).
      makeRow({ slug: 'amne-nyare' }),
      makeRow({ slug: 'skribent-aldre', topic: 'Skola' }),
      makeRow({ slug: 'skribent-nyare', topic: null }),
      makeRow({ slug: 'annat', topic: 'Skola', contributor_id: erik.id }),
      makeRow({ slug: 'utkast', status: 'draft' }),
      makeRow({ slug: 'denna' }),
    ]);
    expect((await related('denna', repo)).articles).toEqual([
      'amne-nyare',
      'amne-aldre',
      'skribent-nyare',
    ]);
  });

  it('leaves out the opposing article, whichever side links to the other (FR1.3)', async () => {
    const yes = makeRow({ slug: 'ja', format: 'opposing_view' });
    const no = makeRow({ slug: 'nej', format: 'opposing_view', paired_article_id: yes.id });
    const other = makeRow({ slug: 'tredje' });
    const repo = fakeRepository([yes, no, other]);
    expect((await related('ja', repo)).articles).toEqual(['tredje']);
    expect((await related('nej', repo)).articles).toEqual(['tredje']);
  });

  it('leaves out the other language version, from either of them (translations FR3.5)', async () => {
    const original = makeRow({ slug: 'frihet' });
    const translation = makeRow({ slug: 'freedom', language: 'en' });
    const other = makeRow({ slug: 'tredje' });
    const repo = fakeRepository(
      [original, translation, other],
      undefined,
      undefined,
      linked(translation, original),
    );
    expect((await related('frihet', repo)).articles).toEqual(['tredje']);
    expect((await related('freedom', repo)).articles).toEqual(['tredje']);
  });

  it('names up to three others on the same topic, each once, never the article’s own contributor (FR1.4)', async () => {
    const others = ['a', 'b', 'c', 'd'].map((id) => ({ ...bart, id, slug: id, name: id }));
    const rows = [...others, ...others].map(({ id }) => makeRow({ contributor_id: id }));
    const elsewhere = makeRow({ topic: 'Skola', contributor_id: erik.id });
    const repo = fakeRepository(
      [...rows, elsewhere, makeRow(), makeRow({ slug: 'denna' })],
      [bart, erik, ...others],
    );
    // Newest on the topic first.
    expect((await related('denna', repo)).contributors).toEqual(['d', 'c', 'b']);
  });

  it.each([null, '', '  '])(
    'relates an article with topic %j by its contributor only (FR1.2)',
    async (topic) => {
      const repo = fakeRepository([
        makeRow({ slug: 'samma-skribent' }),
        makeRow({ topic, contributor_id: erik.id }),
        makeRow({ slug: 'denna', topic }),
      ]);
      expect(await related('denna', repo)).toEqual({
        articles: ['samma-skribent'],
        contributors: [],
      });
    },
  );

  it('relates an external analysis by its topic only', async () => {
    const repo = fakeRepository([
      makeRow({ slug: 'samma-amne' }),
      makeRow({ slug: 'annat-amne', topic: 'Skola' }),
      makeExternal({ slug: 'denna' }),
    ]);
    expect(await related('denna', repo)).toEqual({
      articles: ['samma-amne'],
      contributors: ['bart-ketling'],
    });
  });

  it('is empty when nothing is related (FR1.6)', async () => {
    const repo = fakeRepository([
      makeRow({ slug: 'denna' }),
      makeRow({ topic: 'Skola', contributor_id: erik.id }),
    ]);
    expect(await related('denna', repo)).toEqual({ articles: [], contributors: [] });
  });

  it('answers 404 for an unknown or unpublished article, and 400 for a malformed slug (NFR4)', async () => {
    const repo = fakeRepository([makeRow({ slug: 'utkast', status: 'draft' }), makeRow()]);
    for (const slug of ['utkast', 'finns-inte']) {
      expect(await handleArticlesRequest({ action: 'related', slug }, repo, silentLogger)).toEqual({
        status: 404,
        body: { error: 'Article not found.' },
      });
    }
    const malformed = await handleArticlesRequest({ action: 'related', slug: '../x' }, repo);
    expect(malformed.status).toBe(400);
  });
});

describe('handleArticlesRequest: the reader’s language (US-0104)', () => {
  // Which of two versions a list has is the database's (supabase/tests/reader_language.test.sql).
  const ask = async (input: Record<string, unknown>, repo: ArticleRepository) => {
    const result = await handleArticlesRequest(input, repo, silentLogger, NOW);
    expect(result.status).toBe(200);
    return result.body as Home & {
      articles: ArticleSummaryRow[];
      total: number;
      contributor: { article_count: number };
      contributors: { slug: string; article_count: number }[];
      related: { articles: ArticleSummaryRow[] };
    };
  };
  const slugs = (articles: { slug: string }[]) => articles.map(({ slug }) => slug);

  it.each([
    'list',
    'home',
    'related',
    'contributor',
    'contributors',
    'search_contributors',
    'saved',
  ])('refuses an unknown one in %s, without the database (NFR2)', async (action) => {
    const repo = fakeRepository([makeRow()]);
    for (const reader_language of ['de', '', null, ['sv']]) {
      const input = { action, slug: 'x', slugs: ['x'], q: 'energi', reader_language };
      expect(await handleArticlesRequest(input, repo, silentLogger)).toEqual({
        status: 400,
        body: { error: 'Unknown reader language.' },
      });
    }
    for (const method of Object.values(repo)) expect(method).not.toHaveBeenCalled();
  });

  it('counts and pages a pair as one, but not with a language filter (FR2.4, FR2.5)', async () => {
    const original = makeRow({ slug: 'frihet' });
    const translation = makeRow({ slug: 'freedom', language: 'en' });
    const repo = fakeRepository(
      [original, translation, makeRow({ slug: 'only-english', language: 'en' })],
      undefined,
      undefined,
      linked(translation, original),
    );
    const list = { action: 'list', reader_language: 'sv' };
    const all = await ask(list, repo);
    expect([slugs(all.articles), all.total]).toEqual([['only-english', 'frihet'], 2]);
    const english = await ask({ ...list, language: 'en' }, repo);
    expect([slugs(english.articles), english.total]).toEqual([['only-english', 'freedom'], 2]);

    const contributor = { action: 'contributor', slug: bart.slug };
    expect((await ask(contributor, repo)).contributor.article_count).toBe(3);
    expect(
      (await ask({ ...contributor, reader_language: 'sv' }, repo)).contributor.article_count,
    ).toBe(2);
    const { contributors } = await ask({ action: 'contributors', reader_language: 'en' }, repo);
    expect(contributors.find(({ slug }) => slug === bart.slug)?.article_count).toBe(2);
  });

  it('is passed on to the search, unless a language is chosen (FR2.4, FR5.1)', async () => {
    const repo = fakeRepository([]);
    const search = { action: 'list', q: 'energi', reader_language: 'en' };
    await ask(search, repo);
    expect(vi.mocked(repo.searchPublished).mock.lastCall?.[1].readerLanguage).toBe('en');
    await ask({ ...search, language: 'sv' }, repo);
    expect(vi.mocked(repo.searchPublished).mock.lastCall?.[1].readerLanguage).toBeUndefined();
  });

  it('fills each place on the homepage with the newest article, in that language (FR3.1)', async () => {
    const lead = makeRow({ slug: 'analys' });
    const editorial = makeRow({ slug: 'ledare', format: 'editorial' });
    const leadInEnglish = makeRow({ slug: 'analysis', language: 'en' });
    const newerEditorial = makeRow({ slug: 'newer', format: 'editorial', language: 'en' });
    const repo = fakeRepository(
      [lead, editorial, leadInEnglish, newerEditorial],
      undefined,
      undefined,
      linked(leadInEnglish, lead),
    );
    const { home } = await ask({ action: 'home', reader_language: 'sv' }, repo);
    expect(home.lead?.slug).toBe('analys');
    expect(home.editorial?.slug).toBe('newer');
    expect(home.contributor?.article_count).toBe(3);
    expect((await ask({ action: 'home', reader_language: 'en' }, repo)).home.lead?.slug).toBe(
      'analysis',
    );
  });

  it.each([
    // The side that is translated, and what each reader gets. "ja" is the one linked to.
    ['ja', { sv: ['ja', 'nej'], en: ['ja-en', 'nej'] }],
    ['nej', { sv: ['ja', 'nej'], en: ['ja', 'nej-en'] }],
  ] as const)(
    'shows opposing views also when only “%s” is translated, without a pairing of its own (FR3.2)',
    async (translated, expected) => {
      const format = 'opposing_view';
      const yes = makeRow({ slug: 'ja', format });
      const no = makeRow({ slug: 'nej', format, paired_article_id: yes.id });
      const translation = makeRow({ slug: `${translated}-en`, format, language: 'en' });
      const repo = fakeRepository(
        [yes, no, translation],
        undefined,
        undefined,
        linked(translation, translated === 'ja' ? yes : no),
      );
      for (const reader_language of ['sv', 'en'] as const) {
        const { opposing } = (await ask({ action: 'home', reader_language }, repo)).home;
        expect([opposing?.first.slug, opposing?.second.slug]).toEqual(expected[reader_language]);
      }
    },
  );

  it('puts what the reader reads first among the related, one of each pair (FR4.1, FR4.2)', async () => {
    const open = makeRow({ slug: 'denna' });
    const openInEnglish = makeRow({ slug: 'this', language: 'en' });
    // On the topic, and its translation on another one by somebody else: found through the link.
    const pair = makeRow({ slug: 'par', contributor_id: erik.id });
    const pairInEnglish = makeRow({
      slug: 'pair',
      language: 'en',
      topic: 'Energy',
      contributor_id: erik.id,
    });
    const sameContributor = makeRow({ slug: 'by-bart', language: 'en', topic: 'Schools' });
    const swedish = makeRow({ slug: 'nyast', contributor_id: erik.id });
    const repo = fakeRepository(
      [open, openInEnglish, pair, pairInEnglish, sameContributor, swedish],
      undefined,
      undefined,
      [...linked(openInEnglish, open), ...linked(pairInEnglish, pair)],
    );
    const related = async (reader_language?: string) =>
      slugs(
        (await ask({ action: 'related', slug: 'denna', reader_language }, repo)).related.articles,
      );
    expect(await related('en')).toEqual(['pair', 'by-bart', 'nyast']);
    expect(await related('sv')).toEqual(['nyast', 'par', 'by-bart']);
    expect(await related()).toEqual(['nyast', 'par', 'by-bart']);
  });
});

describe('handleArticlesRequest: saved articles (US-0106)', () => {
  interface Saved {
    slug: string;
    versions: string[];
    article: ArticleSummaryRow;
  }
  const ask = async (slugs: string[], repo: ArticleRepository, reader_language?: string) => {
    const input = { action: 'saved', slugs, reader_language };
    const result = await handleArticlesRequest(input, repo, silentLogger, NOW);
    expect(result.status).toBe(200);
    return (result.body as { saved: Saved[] }).saved;
  };

  it('gives each article in the reader’s language, with the addresses of both versions (FR3.2)', async () => {
    const original = makeRow({ slug: 'frihet' });
    const translation = makeRow({ slug: 'freedom', language: 'en' });
    const onlyEnglish = makeRow({ slug: 'only-english', language: 'en' });
    const repo = fakeRepository(
      [original, translation, onlyEnglish],
      undefined,
      undefined,
      linked(translation, original),
    );
    const shown = async (slug: string, reader?: string) => {
      const [saved] = await ask([slug], repo, reader);
      return [saved?.slug, saved?.versions, saved?.article.slug];
    };
    expect(await shown('frihet', 'en')).toEqual(['frihet', ['frihet', 'freedom'], 'freedom']);
    expect(await shown('frihet', 'sv')).toEqual(['frihet', ['frihet', 'freedom'], 'frihet']);
    expect(await shown('freedom', 'sv')).toEqual(['freedom', ['freedom', 'frihet'], 'frihet']);
    expect(await shown('only-english', 'sv')).toEqual([
      'only-english',
      ['only-english'],
      'only-english',
    ]);
    expect(await shown('frihet')).toEqual(['frihet', ['frihet', 'freedom'], 'frihet']);
  });

  it('joins the two languages of an external analysis, and asks the database three times at most', async () => {
    const provenance = { analysis: { id: 'x-1', source: 'Riksdagsmonitor' } };
    const repo = fakeRepository([
      makeExternal({ slug: 'varmen', provenance }),
      makeExternal({ slug: 'the-heat', language: 'en', provenance }),
      ...Array.from({ length: 10 }, (_, index) => makeRow({ slug: `flera-${index}` })),
    ]);
    const slugs = ['varmen', ...Array.from({ length: 10 }, (_, index) => `flera-${index}`)];
    const saved = await ask([...slugs, ...slugs], repo, 'en');
    expect(saved).toHaveLength(11);
    expect(saved.find(({ slug }) => slug === 'varmen')?.article.slug).toBe('the-heat');
    expect(repo.findPublishedSummaries).toHaveBeenCalledTimes(2);
    expect(repo.findPublishedSummaries).toHaveBeenNthCalledWith(1, 'slug', slugs);
    expect(repo.findLanguageVersions).toHaveBeenCalledOnce();
  });

  it('gives nothing for what is not public, and never the address of such a version (FR3.4, FR4.2)', async () => {
    const original = makeRow({ slug: 'avpublicerad', status: 'draft' });
    const translation = makeRow({ slug: 'still-public', language: 'en' });
    const repo = fakeRepository(
      [original, translation],
      undefined,
      undefined,
      linked(translation, original),
    );
    expect(await ask(['avpublicerad'], repo, 'sv')).toEqual([]);
    expect(await ask(['finns-inte'], repo, 'sv')).toEqual([]);
    const both = await ask(['avpublicerad', 'still-public'], repo, 'sv');
    expect(both).toHaveLength(1);
    expect(both[0]).toMatchObject({ slug: 'still-public', versions: ['still-public'] });
  });

  it.each([
    undefined,
    'frihet',
    [],
    ['frihet', '../x'],
    ['frihet', 7],
    ['a'.repeat(201)],
    Array.from({ length: MAX_SAVED + 1 }, (_, index) => `a-${index}`),
  ])('refuses the list %j, without the database (NFR2)', async (slugs) => {
    const repo = fakeRepository([makeRow()]);
    expect(await handleArticlesRequest({ action: 'saved', slugs }, repo, silentLogger)).toEqual({
      status: 400,
      body: { error: 'slugs must be a list of 1 to 50 valid slugs.' },
    });
    for (const method of Object.values(repo)) expect(method).not.toHaveBeenCalled();
  });

  it('never logs what is saved, also when the error quotes it (NFR1)', async () => {
    const logger = { error: vi.fn() };
    const repo = fakeRepository([]);
    repo.findPublishedSummaries = vi.fn(async () => {
      throw Object.assign(new Error('failed: /articles?slug=in.(hemlig-artikel)'), {
        code: '57014',
      });
    });
    const input = { action: 'saved', slugs: ['hemlig-artikel'] };
    expect((await handleArticlesRequest(input, repo, logger)).status).toBe(500);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      'articles handler: repository error (saved)',
      '57014',
    );
  });
});

describe('handleArticlesRequest: errors', () => {
  it('returns 500 with a generic message and logs when the repository throws', async () => {
    const logger = { error: vi.fn() };
    const repo = fakeRepository([]);
    repo.listPublished = vi.fn(async () => {
      throw new Error('connection refused: secret-host:5432');
    });
    const result = await handleArticlesRequest({ action: 'home' }, repo, logger);
    expect(result).toEqual({ status: 500, body: { error: 'Internal error.' } });
    expect(JSON.stringify(result.body)).not.toContain('secret-host');
    expect(logger.error).toHaveBeenCalledOnce();
  });

  describe('what is logged when a search fails (US-1002 FR3.1)', () => {
    const failure = Object.assign(new Error('failed: p_query=hemligt sökord'), { code: '57014' });
    const failing = () => {
      const fail = vi.fn(async () => {
        throw failure;
      });
      return {
        ...fakeRepository([]),
        listPublished: fail,
        searchPublished: fail,
        searchContributors: fail,
      };
    };

    it.each(['list', 'search_contributors'])(
      'is only the code for %s with search words',
      async (action) => {
        const logger = { error: vi.fn() };
        const result = await handleArticlesRequest(
          { action, q: 'hemligt sökord' },
          failing(),
          logger,
        );
        expect(result.status).toBe(500);
        // Exactly these two arguments, so the words are nowhere in what is logged.
        expect(logger.error).toHaveBeenCalledExactlyOnceWith(
          `articles handler: repository error (${action})`,
          '57014',
        );
      },
    );

    it('is the whole error for a list without search words', async () => {
      const logger = { error: vi.fn() };
      expect((await handleArticlesRequest({ action: 'list' }, failing(), logger)).status).toBe(500);
      expect(logger.error).toHaveBeenCalledExactlyOnceWith(
        'articles handler: repository error (list)',
        failure,
      );
    });
  });

  it('returns 400 for a non-object body', async () => {
    expect((await handleArticlesRequest(null, fakeRepository([]))).status).toBe(400);
  });
});
