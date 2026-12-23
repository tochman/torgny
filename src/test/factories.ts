// Test data built from the domain types and the function's row shapes, so a change
// in either shape breaks the tests that depend on it.
import type {
  Ad,
  AnalysisProvenance,
  Article,
  ArticleSummary,
  Contributor,
  ContributorSummary,
  FilterOptions,
  HomeSlots,
} from '../domain/article';

/** A contributor row (snake_case) as returned by the `articles` function. */
export function makeContributorRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    slug: 'bart-ketling',
    name: 'Bart Ketling',
    role: 'Politisk analytiker',
    language: 'sv',
    bio: 'Skriver om energi, klimat och EU:s inre marknad.',
    portrait_url: '/images/sample/portrait-bart-ketling.webp',
    portrait_alt: 'Porträtt av Bart Ketling',
    topics: ['Energi', 'EU'],
    article_count: 3,
    ...overrides,
  };
}

/** A summary row as returned by `list` and `home`. */
export function makeSummaryRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'europas-energipolitik-kraver-nya-prioriteringar',
    language: 'sv',
    origin: 'contributor',
    format: 'analysis',
    sections: ['analys', 'eu'],
    coverage_area: 'europa',
    topic: 'Energi',
    paired_article_id: null,
    headline: 'Europas energipolitik kräver nya prioriteringar',
    standfirst: 'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    body_word_count: 1600,
    lead_image_url: '/images/sample/turbines.webp',
    lead_image_alt: 'Vindkraftverk',
    published_at: '2026-12-01T07:00:00Z',
    contributor: {
      slug: 'bart-ketling',
      name: 'Bart Ketling',
      role: 'Politisk analytiker',
      portrait_url: '/images/sample/portrait-bart-ketling.webp',
      portrait_alt: 'Porträtt av Bart Ketling',
    },
    ...overrides,
  };
}

/** A full article row as returned by `get`. */
export function makeArticleRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'europas-energipolitik-kraver-nya-prioriteringar',
    language: 'sv',
    origin: 'contributor',
    status: 'published',
    format: 'analysis',
    sections: ['analys', 'eu'],
    coverage_area: 'europa',
    topic: 'Energi',
    contributor_id: 'c-1',
    paired_article_id: null,
    headline: 'Europas energipolitik kräver nya prioriteringar',
    standfirst: 'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    body: 'Första stycket.\n\nAndra stycket.',
    lead_image_url: '/images/sample/turbines.webp',
    lead_image_alt: 'Vindkraftverk',
    lead_image_credit: 'Foto: Erik Wilde / CC BY-SA 2.0',
    published_at: '2026-12-01T07:00:00Z',
    updated_at: '2026-12-02T07:00:00Z',
    contributor: makeContributorRow(),
    pair: null,
    ...overrides,
  };
}

export function makeAdRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'ad-1',
    sponsor_name: 'Nordic Energy Group',
    headline: 'Hållbar innovation för ett starkare Europa',
    body: null,
    image_url: '/images/sample/solar-panels.webp',
    image_alt: 'Solpaneler',
    link_url: 'https://example.org/nordic-energy-group',
    published_at: '2026-12-01T05:00:00Z',
    ...overrides,
  };
}

export function makeContributorSummary(overrides: Partial<ContributorSummary> = {}): ContributorSummary {
  return {
    slug: 'bart-ketling',
    name: 'Bart Ketling',
    role: 'Politisk analytiker',
    portraitUrl: '/images/sample/portrait-bart-ketling.webp',
    portraitAlt: 'Porträtt av Bart Ketling',
    ...overrides,
  };
}

export function makeContributor(overrides: Partial<Contributor> = {}): Contributor {
  return {
    ...makeContributorSummary(),
    language: 'sv',
    bio: 'Skriver om energi, klimat och EU:s inre marknad.',
    topics: ['Energi', 'EU'],
    articleCount: 3,
    ...overrides,
  };
}

let summarySeq = 0;

/** A domain ArticleSummary with a unique id and slug unless overridden. */
export function makeSummary(overrides: Partial<ArticleSummary> = {}): ArticleSummary {
  summarySeq += 1;
  return {
    id: `id-${summarySeq}`,
    slug: `artikel-${summarySeq}`,
    language: 'sv',
    origin: 'contributor',
    format: 'analysis',
    sections: ['analys', 'eu'],
    coverageArea: 'europa',
    topic: 'Energi',
    headline: `Rubrik ${summarySeq}`,
    standfirst: 'Ingress.',
    readingMinutes: 8,
    leadImageUrl: '/images/sample/turbines.webp',
    leadImageAlt: 'Vindkraftverk',
    publishedAt: '2026-12-01T07:00:00Z',
    contributor: makeContributorSummary(),
    ...overrides,
  };
}

/** A fully populated domain Article. */
export function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'europas-energipolitik-kraver-nya-prioriteringar',
    language: 'sv',
    origin: 'contributor',
    format: 'analysis',
    sections: ['analys', 'eu'],
    coverageArea: 'europa',
    topic: 'Energi',
    headline: 'Europas energipolitik kräver nya prioriteringar',
    standfirst: 'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    body: 'Första stycket.\n\nAndra stycket.',
    leadImageUrl: '/images/sample/turbines.webp',
    leadImageAlt: 'Vindkraftverk',
    leadImageCredit: 'Foto: Erik Wilde / CC BY-SA 2.0',
    publishedAt: '2026-12-01T07:00:00Z',
    updatedAt: '2026-12-02T07:00:00Z',
    contributor: makeContributor(),
    corrections: [],
    ...overrides,
  };
}

/** Where an external analysis comes from, with a reference in each of the four states. */
export function makeAnalysisProvenance(
  overrides: Partial<AnalysisProvenance> = {},
): AnalysisProvenance {
  return {
    source: 'Riksdagsmonitor',
    pageUrl: 'https://example.org/analys',
    publishedOn: '2026-12-14',
    changedOn: '2026-12-15',
    covers: { start: '2026-12-01', end: '2026-12-13' },
    version: 'a1b2c3d4e5f60718',
    documents: [
      { name: 'HD10458', title: 'Om elpriset', url: 'https://example.org/HD10458', state: 'available' },
      { name: 'HD10459', state: 'missing' },
      { state: 'unusable' },
    ],
    findingSources: [{ name: 'SCB', state: 'unavailable' }],
    ...overrides,
  };
}

/** An external analysis that Torgny has published unchanged: no contributor, only a source. */
export function makeExternalArticle(overrides: Partial<Article> = {}): Article {
  return makeArticle({
    origin: 'external_analysis',
    contributor: undefined,
    provenance: { analysis: makeAnalysisProvenance() },
    ...overrides,
  });
}

export function makeAd(overrides: Partial<Ad> = {}): Ad {
  return {
    id: 'ad-1',
    sponsorName: 'Nordic Energy Group',
    headline: 'Hållbar innovation för ett starkare Europa',
    imageUrl: '/images/sample/solar-panels.webp',
    imageAlt: 'Solpaneler',
    linkUrl: 'https://example.org/nordic-energy-group',
    ...overrides,
  };
}

/** What a page with a few different articles can be filtered by. */
export function makeFilterOptions(overrides: Partial<FilterOptions> = {}): FilterOptions {
  return {
    formats: ['analysis', 'notice'],
    coverageAreas: ['europa', 'sverige'],
    topics: ['Energi', 'Försvar'],
    languages: ['sv', 'en'],
    ...overrides,
  };
}

/** Every homepage slot filled. */
export function makeHomeSlots(overrides: Partial<HomeSlots> = {}): HomeSlots {
  return {
    lead: makeSummary({ slug: 'lead', headline: 'Europas energipolitik kräver nya prioriteringar' }),
    editorial: makeSummary({
      slug: 'ledare',
      format: 'editorial',
      headline: 'Europas frihet kräver gemensamt ansvar',
    }),
    bigQuestion: makeSummary({
      slug: 'big-question',
      format: 'big_question',
      headline: 'Bör EU få ett större ansvar för Europas försvar?',
    }),
    opposing: {
      first: makeSummary({
        slug: 'ja',
        format: 'opposing_view',
        headline: 'Ja, EU måste ta större ansvar',
        contributor: makeContributorSummary({ slug: 'erik-lund', name: 'Erik Lund' }),
      }),
      second: makeSummary({
        slug: 'nej',
        format: 'opposing_view',
        headline: 'Nej, försvaret bör vara nationellt',
        contributor: makeContributorSummary({ slug: 'sofia-nilsson', name: 'Sofia Nilsson' }),
      }),
    },
    notice: makeSummary({ slug: 'notis', format: 'notice', headline: 'Riksdagen säger ja' }),
    euMonitor: makeSummary({ slug: 'monitor', format: 'eu_monitor', headline: 'Nya regler för AI' }),
    contributor: makeContributor(),
    ad: makeAd(),
    ...overrides,
  };
}
