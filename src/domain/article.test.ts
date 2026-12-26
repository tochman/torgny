import { describe, expect, it } from 'vitest';
import * as handler from '../../supabase/functions/_shared/articleHandler.ts';
import migration from '../../supabase/migrations/20261215120000_finish_partial_stories.sql?raw';
import {
  COVERAGE_AREAS,
  FORMATS,
  InvalidArticleDataError,
  LANGUAGES,
  SECTIONS,
  cleanSearchText,
  isSearchable,
  readingMinutesFromWords,
  readingTimeMinutes,
  toAd,
  toArticle,
  toArticlePage,
  toArticleSummary,
  toContributor,
  toFilterOptions,
  toHomeSlots,
  toRelatedContent,
  toSavedArticles,
} from './article';
import {
  makeAdRow,
  makeArticleRow,
  makeContributorRow,
  makeSummaryRow,
} from '../test/factories';

describe('readingTimeMinutes (FR7.2)', () => {
  const words = (n: number) => Array.from({ length: n }, () => 'ord').join(' ');

  it.each([
    [0, 1],
    [199, 1],
    [200, 1],
    [201, 2],
    [1200, 6],
  ])('%i words take %i min', (count, minutes) => {
    expect(readingTimeMinutes(words(count))).toBe(minutes);
    expect(readingMinutesFromWords(count)).toBe(minutes);
  });

  it('counts words across paragraphs and extra whitespace', () => {
    expect(readingTimeMinutes(`  ${words(150)}\n\n${words(100)}  `)).toBe(2);
  });
});

describe('toArticle', () => {
  it('maps a full row with contributor, sections and image fields', () => {
    const article = toArticle(makeArticleRow());
    expect(article).toMatchObject({
      slug: 'europas-energipolitik-kraver-nya-prioriteringar',
      format: 'analysis',
      sections: ['analys', 'eu'],
      coverageArea: 'europa',
      topic: 'Energi',
      leadImageAlt: 'Vindkraftverk',
      leadImageCredit: 'Foto: Erik Wilde / CC BY-SA 2.0',
      contributor: { slug: 'bart-ketling', name: 'Bart Ketling', articleCount: 3, topics: ['Energi', 'EU'] },
    });
    expect(article).not.toHaveProperty('pair');
  });

  it('maps an opposing-view pair (FR2.5)', () => {
    const article = toArticle(
      makeArticleRow({
        format: 'opposing_view',
        pair: { slug: 'ja', headline: 'Ja', contributor_name: 'Erik Lund' },
      }),
    );
    expect(article.pair).toEqual({ slug: 'ja', headline: 'Ja', contributorName: 'Erik Lund' });
  });

  it('maps the Commons page of the lead image, and nothing that is not on Commons (commons FR3.3)', () => {
    const page = 'https://commons.wikimedia.org/wiki/File:A.jpg';
    expect(toArticle(makeArticleRow({ lead_image_source_url: page })).leadImageSourceUrl).toBe(page);
    expect(toArticle(makeArticleRow({ lead_image_source_url: 'javascript:alert(1)' }))).not.toHaveProperty('leadImageSourceUrl');
    expect(toArticle(makeArticleRow())).not.toHaveProperty('leadImageSourceUrl');
  });

  it('maps the same analysis in the other language, and works with an answer without that field (languages FR1.1, NFR3)', () => {
    const other = { slug: 'the-heat', headline: 'The heat', language: 'en' };
    expect(toArticle(makeArticleRow({ language_version: other })).languageVersion).toEqual(other);
    expect(toArticle(makeArticleRow({ language_version: null }))).not.toHaveProperty('languageVersion');
    expect(toArticle(makeArticleRow())).not.toHaveProperty('languageVersion');
    expect(() => toArticle(makeArticleRow({ language_version: { ...other, slug: '' } }))).toThrow(InvalidArticleDataError);
  });

  it('maps a translation and its original, and works with an answer without that field (translations FR3, NFR4)', () => {
    const other = { slug: 'the-heat', headline: 'The heat', language: 'en' };
    const read = (translation: unknown) => toArticle(makeArticleRow({ translation })).translation;
    expect(read({ mark: 'machine', other })).toEqual({ isTranslation: true, mark: 'machine', other });
    expect(read({ mark: null, other })).toEqual({ isTranslation: false, other });
    // The original is not public: only what the translation is.
    expect(read({ mark: 'reviewed', other: null })).toEqual({ isTranslation: true, mark: 'reviewed' });
    // A mark from a newer function: still a translation, but the site does not say how it was made.
    expect(read({ mark: 'certified', other })).toEqual({ isTranslation: true, other });
    expect(toArticle(makeArticleRow({ translation: null }))).not.toHaveProperty('translation');
    expect(toArticle(makeArticleRow())).not.toHaveProperty('translation');
    expect(() => read({ mark: null, other: { ...other, language: 'de' } })).toThrow(InvalidArticleDataError);
  });

  it('maps corrections, and has none with an answer without that field (corrections FR4.2, NFR4)', () => {
    const row = { what_changed: 'Årtalet är 1994.', why: 'Fel i källan.', published_at: '2026-12-09T08:00:00Z' };
    const read = (corrections: unknown) => toArticle(makeArticleRow({ corrections })).corrections;
    expect(read([row])).toEqual([
      { whatChanged: 'Årtalet är 1994.', why: 'Fel i källan.', publishedAt: '2026-12-09T08:00:00Z' },
    ]);
    expect(toArticle(makeArticleRow()).corrections).toEqual([]);
    expect(() => read([{ ...row, why: '' }])).toThrow(InvalidArticleDataError);
  });

  it('maps when it was first published and last updated, and works with an answer without those fields (updates FR1.1, FR2.1, NFR3)', () => {
    const dates = { first_published_at: '2026-11-20T08:00:00Z', changed_at: '2026-12-08T08:00:00Z' };
    expect(toArticle(makeArticleRow(dates))).toMatchObject({
      publishedAt: '2026-12-01T07:00:00Z',
      firstPublishedAt: '2026-11-20T08:00:00Z',
      changedAt: '2026-12-08T08:00:00Z',
    });
    for (const row of [makeArticleRow(), makeArticleRow({ first_published_at: null, changed_at: null })]) {
      expect(toArticle(row)).not.toHaveProperty('firstPublishedAt');
      expect(toArticle(row)).not.toHaveProperty('changedAt');
    }
  });

  it('omits missing optional fields instead of keeping null or blank values', () => {
    const article = toArticle(
      makeArticleRow({ standfirst: null, topic: '   ', lead_image_url: null, coverage_area: null }),
    );
    expect(article).not.toHaveProperty('standfirst');
    expect(article).not.toHaveProperty('topic');
    expect(article).not.toHaveProperty('leadImageUrl');
    expect(article).not.toHaveProperty('coverageArea');
  });

  it.each([
    ['language', { language: 'de' }],
    ['origin', { origin: 'advertorial' }],
    ['section', { sections: ['sport'] }],
    ['sections type', { sections: 'eu' }],
    ['coverage area', { coverage_area: 'mars' }],
    ['headline', { headline: '' }],
    ['topic type', { topic: 42 }],
    ['image url scheme', { lead_image_url: 'javascript:alert(1)' }],
    ['contributor', { contributor: null }],
  ])('rejects an invalid %s', (_name, overrides) => {
    expect(() => toArticle(makeArticleRow(overrides))).toThrow(InvalidArticleDataError);
  });

  it('reads an article whose format it does not know, without a format (FR2.2)', () => {
    const article = toArticle(makeArticleRow({ format: 'podcast' }));
    expect(article.slug).toBe('europas-energipolitik-kraver-nya-prioriteringar');
    expect(article).not.toHaveProperty('format');
  });

  it('rejects a non-object', () => {
    expect(() => toArticle(null)).toThrow(InvalidArticleDataError);
  });
});

describe('the sources that readers see (review FR3.3, FR4.5, FR5.2, FR6.1)', () => {
  const analysis = {
    source: 'Riksdagsmonitor',
    page_url: 'https://example.org/a',
    published_on: '2026-12-14',
    changed_on: null,
    covers: { start: '2026-12-01', end: '2026-12-13' },
    version: 'a1b2c3d4e5f60718',
    documents: [{ id: 'HD1', title: null, url: 'https://example.org/1', state: 'available' }],
    finding_sources: [],
  };
  const external = (changes: Record<string, unknown> = {}) =>
    makeArticleRow({
      origin: 'external_analysis',
      contributor: null,
      provenance: { analysis: { ...analysis, ...changes } },
    });

  it('maps an external analysis without a contributor, and fills in nothing', () => {
    const article = toArticle(external());
    expect(article).not.toHaveProperty('contributor');
    expect(article.provenance).toEqual({
      analysis: {
        source: 'Riksdagsmonitor',
        pageUrl: 'https://example.org/a',
        publishedOn: '2026-12-14',
        covers: { start: '2026-12-01', end: '2026-12-13' },
        version: 'a1b2c3d4e5f60718',
        documents: [{ name: 'HD1', url: 'https://example.org/1', state: 'available' }],
        findingSources: [],
      },
    });
  });

  it('never gives an address that is not https, whatever the answer says (review NFR2)', () => {
    const documents = [
      { id: 'a', title: null, url: 'javascript:alert(1)', state: 'available' },
      { id: 'b', title: null, url: 'https://example.org/1', state: 'unavailable' },
      { id: 'c', title: null, url: 'https://example.org/1', state: 'new-state' },
      { id: '', title: null, url: null, state: 'missing' },
    ];
    const article = toArticle(external({ documents, page_url: 'http://example.org' }));
    expect(article.provenance?.analysis).not.toHaveProperty('pageUrl');
    expect(article.provenance?.analysis?.documents).toEqual([
      { name: 'a', state: 'unusable' },
      { name: 'b', state: 'unavailable' },
      { name: 'c', state: 'unusable' },
      { state: 'missing' },
    ]);
  });

  it('maps the analyses that an own article builds on', () => {
    const built = { id: 'a-1', title: 'T', language: 'sv', source: 'R', version: 'v', page_url: null };
    expect(toArticle(makeArticleRow({ provenance: { built_on: [built] } })).provenance).toEqual({
      builtOn: [{ id: 'a-1', title: 'T', language: 'sv', source: 'R', version: 'v' }],
    });
  });

  it('says that an article is written with the help of AI only when the answer does (drafts FR5.1)', () => {
    const own = (provenance: unknown) => toArticle(makeArticleRow({ provenance })).provenance;
    expect(own({ ai: { line_version: 1 } })).toEqual({ writtenWithAi: true });
    expect(own({ built_on: [] })).not.toHaveProperty('writtenWithAi');
  });

  it('works as before when the answer says nothing about sources (review NFR5)', () => {
    expect(toArticle(makeArticleRow())).not.toHaveProperty('provenance');
    expect(toArticle(makeArticleRow({ provenance: null }))).not.toHaveProperty('provenance');
    expect(toArticleSummary(makeSummaryRow())).not.toHaveProperty('sourceName');
    expect(toArticleSummary(makeSummaryRow({ source_name: 'Riksdagsmonitor' })).sourceName).toBe(
      'Riksdagsmonitor',
    );
  });

  it('refuses sources that are wrong as a whole', () => {
    expect(() => toArticle(external({ documents: null }))).toThrow(InvalidArticleDataError);
    expect(() => toArticle(external({ version: null }))).toThrow(InvalidArticleDataError);
  });
});

describe('toArticleSummary', () => {
  it('maps the other language of a search hit, when there is one (translations FR4.2, NFR4)', () => {
    const other = { slug: 'the-heat', language: 'en' };
    expect(toArticleSummary(makeSummaryRow({ other_language: other })).otherLanguage).toEqual(other);
    expect(toArticleSummary(makeSummaryRow({ other_language: null }))).not.toHaveProperty('otherLanguage');
    expect(toArticleSummary(makeSummaryRow())).not.toHaveProperty('otherLanguage');
  });

  it('maps a summary with reading time from the word count and its contributor', () => {
    expect(toArticleSummary(makeSummaryRow())).toMatchObject({
      readingMinutes: 8,
      contributor: { slug: 'bart-ketling', name: 'Bart Ketling' },
    });
  });

  it('maps the origin and rejects one it does not know (FR1.2)', () => {
    expect(toArticleSummary(makeSummaryRow({ origin: 'sponsored' })).origin).toBe('sponsored');
    expect(() => toArticleSummary(makeSummaryRow({ origin: 'advertorial' }))).toThrow(InvalidArticleDataError);
  });

  it('omits a missing contributor and rejects a negative word count', () => {
    expect(toArticleSummary(makeSummaryRow({ contributor: null }))).not.toHaveProperty('contributor');
    expect(() => toArticleSummary(makeSummaryRow({ body_word_count: -1 }))).toThrow(InvalidArticleDataError);
  });
});

describe('toContributor', () => {
  it('maps a contributor with topics and article count (FR9.1)', () => {
    expect(toContributor(makeContributorRow({ portrait_url: null }))).toEqual({
      slug: 'bart-ketling',
      name: 'Bart Ketling',
      role: 'Politisk analytiker',
      language: 'sv',
      bio: 'Skriver om energi, klimat och EU:s inre marknad.',
      topics: ['Energi', 'EU'],
      articleCount: 3,
      portraitAlt: 'Porträtt av Bart Ketling',
    });
  });

  it('maps the profile language and rejects an unknown one (FR4.1)', () => {
    expect(toContributor(makeContributorRow({ language: 'en' })).language).toBe('en');
    expect(() => toContributor(makeContributorRow({ language: 'de' }))).toThrow(InvalidArticleDataError);
  });

  it('rejects invalid topics or count', () => {
    expect(() => toContributor(makeContributorRow({ topics: [1] }))).toThrow(InvalidArticleDataError);
    expect(() => toContributor(makeContributorRow({ article_count: '3' }))).toThrow(InvalidArticleDataError);
  });
});

describe('toAd', () => {
  it('maps an ad (FR2.6)', () => {
    expect(toAd(makeAdRow())).toEqual({
      id: 'ad-1',
      sponsorName: 'Nordic Energy Group',
      headline: 'Hållbar innovation för ett starkare Europa',
      imageUrl: '/images/sample/solar-panels.webp',
      imageAlt: 'Solpaneler',
      linkUrl: 'https://example.org/nordic-energy-group',
    });
  });

  it('rejects a non-https link', () => {
    expect(() => toAd(makeAdRow({ link_url: 'http://example.org' }))).toThrow(InvalidArticleDataError);
  });
});

describe('toHomeSlots', () => {
  it('maps every slot and keeps empty ones null (FR6.3)', () => {
    const home = toHomeSlots({
      lead: makeSummaryRow(),
      editorial: makeSummaryRow({ slug: 'ledare', format: 'editorial' }),
      big_question: null,
      opposing: {
        first: makeSummaryRow({ slug: 'ja', format: 'opposing_view' }),
        second: makeSummaryRow({ slug: 'nej', format: 'opposing_view' }),
      },
      notice: null,
      eu_monitor: undefined,
      contributor: makeContributorRow(),
      ad: makeAdRow(),
    });
    expect(home.lead?.slug).toBe('europas-energipolitik-kraver-nya-prioriteringar');
    expect(home.editorial?.slug).toBe('ledare');
    expect(home.bigQuestion).toBeNull();
    expect(home.opposing?.second.slug).toBe('nej');
    expect(home.notice).toBeNull();
    expect(home.euMonitor).toBeNull();
    expect(home.contributor?.articleCount).toBe(3);
    expect(home.ad?.sponsorName).toBe('Nordic Energy Group');
  });

  it('rejects a malformed slot', () => {
    expect(() => toHomeSlots({ lead: { slug: 'x' } })).toThrow(InvalidArticleDataError);
    expect(() => toHomeSlots('home')).toThrow(InvalidArticleDataError);
  });
});

describe('toArticlePage', () => {
  it('maps articles and total', () => {
    expect(toArticlePage({ articles: [makeSummaryRow()], total: 12 })).toMatchObject({ total: 12 });
  });

  it('keeps every other article when one has an unknown format (FR2.2)', () => {
    const { articles } = toArticlePage({
      articles: [makeSummaryRow(), makeSummaryRow({ format: 'podcast' }), makeSummaryRow({ format: 'notice' })],
      total: 3,
    });
    expect(articles.map((article) => article.format)).toEqual(['analysis', undefined, 'notice']);
  });

  it('rejects a payload without an articles array or total', () => {
    expect(() => toArticlePage({ total: 1 })).toThrow(InvalidArticleDataError);
    expect(() => toArticlePage({ articles: [] })).toThrow(InvalidArticleDataError);
  });
});

describe('toFilterOptions (FR3.4)', () => {
  const row = {
    formats: ['podcast', 'notice', 'analysis'],
    coverage_areas: ['varlden', 'mars', 'europa'],
    topics: ['Östersjön', 'Zoner', 'energi', 'Energi', 'Ål', 'Ämnen'],
    languages: ['en', 'de'],
  };

  it('drops values the site does not know, except topics, and orders the rest', () => {
    expect(toFilterOptions(row)).toEqual({
      formats: ['analysis', 'notice'],
      coverageAreas: ['europa', 'varlden'],
      // Swedish order: Å, Ä and Ö come last. "energi" and "Energi" are two topics.
      topics: ['energi', 'Energi', 'Zoner', 'Ål', 'Ämnen', 'Östersjön'],
      languages: ['en'],
    });
  });

  it('gives topics the same order whatever order they arrive in', () => {
    const reversed = toFilterOptions({ ...row, topics: [...row.topics].reverse() });
    expect(reversed.topics).toEqual(toFilterOptions(row).topics);
  });

  it('rejects a malformed payload', () => {
    expect(() => toFilterOptions(null)).toThrow(InvalidArticleDataError);
    expect(() => toFilterOptions({ ...row, topics: 'Energi' })).toThrow(InvalidArticleDataError);
  });
});

describe('toRelatedContent (FR1)', () => {
  it('maps articles and contributors, with the origin that labels a sponsored one', () => {
    const { contributor } = makeSummaryRow();
    expect(
      toRelatedContent({ articles: [makeSummaryRow({ origin: 'sponsored' })], contributors: [contributor] }),
    ).toMatchObject({
      articles: [{ origin: 'sponsored', readingMinutes: 8 }],
      contributors: [{ slug: 'bart-ketling', portraitUrl: '/images/sample/portrait-bart-ketling.webp' }],
    });
  });

  it('rejects a malformed payload', () => {
    expect(() => toRelatedContent(undefined)).toThrow(InvalidArticleDataError);
    expect(() => toRelatedContent({ articles: [] })).toThrow(InvalidArticleDataError);
    expect(() => toRelatedContent({ articles: [{}], contributors: [] })).toThrow(InvalidArticleDataError);
  });
});

describe('toSavedArticles (US-0106)', () => {
  it('maps an answer, and rejects a malformed one', () => {
    const versions = ['frihet', 'freedom'];
    expect(toSavedArticles([{ slug: 'frihet', versions, article: makeSummaryRow() }])).toMatchObject([
      { slug: 'frihet', versions, article: { readingMinutes: 8 } },
    ]);
    expect(toSavedArticles([])).toEqual([]);
    for (const malformed of [undefined, {}, [{}], [{ slug: 'frihet', versions, article: null }]]) {
      expect(() => toSavedArticles(malformed)).toThrow(InvalidArticleDataError);
    }
  });
});

describe('search text (FR2.10)', () => {
  it.each([
    ['  EU ', 'EU', true],
    ['å'.repeat(100), 'å'.repeat(100), true],
    ['å'.repeat(101), 'å'.repeat(101), false],
    ['😀', '😀', false],
    ['"%', '"%', true],
    ['\u0000a\ud800', 'a', false],
    ['', '', false],
  ])('%j is cleaned and checked as the function does', (input, text, searchable) => {
    expect(cleanSearchText(input)).toBe(text);
    expect(isSearchable(text)).toBe(searchable);
    expect(handler.parseArticlesRequest({ action: 'list', q: input }).ok).toBe(searchable);
  });
});

describe('allowed values', () => {
  it('are the same in the site, the function and the migration (FR2.1)', () => {
    expect(FORMATS).toEqual(handler.FORMATS);
    expect(SECTIONS).toEqual(handler.SECTIONS);
    expect(COVERAGE_AREAS).toEqual(handler.COVERAGE_AREAS);
    expect(LANGUAGES).toEqual(handler.LANGUAGES);

    const check = /check \(format in \(([^)]+)\)\)/.exec(migration)?.[1] ?? '';
    expect([...check.matchAll(/'([a-z_]+)'/g)].map((match) => match[1])).toEqual([...FORMATS]);
  });
});
