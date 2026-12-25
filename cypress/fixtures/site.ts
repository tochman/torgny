// Sample site data for the stubbed `articles` function, used by Cypress and by the
// Lighthouse stub server. Rows have the database shape (snake_case), so the real
// request handler can answer from them (see cypress/support/inMemoryRepository.ts).
import type {
  AdPlacement,
  AdRow,
  ArticleDatesRow,
  ArticleRow,
  ContributorRow,
  CorrectionRow,
} from '../../supabase/functions/_shared/articleHandler.ts';

export interface StoredAd extends AdRow {
  status: 'draft' | 'published';
  placement: AdPlacement;
  starts_at: string;
  ends_at: string | null;
}

export interface SiteData {
  contributors: ContributorRow[];
  articles: ArticleRow[];
  ads: StoredAd[];
  /** Links between Torgny's own articles in two languages (US-0103), as editorial.article_translations. */
  translations?: { translation_id: string; original_id: string; mark: string }[];
  /** What the database function article_corrections gives for an article, by its id (US-0607). */
  corrections?: Record<string, CorrectionRow[]>;
  /** What the database function article_dates gives for an article, by its id (US-0108). */
  dates?: Record<string, ArticleDatesRow>;
}

const IMG = '/images/sample';

export const CONTRIBUTORS: ContributorRow[] = [
  {
    id: 'c-redaktion',
    slug: 'torgnys-redaktion',
    name: 'Torgnys redaktion',
    role: 'Redaktionen',
    language: 'sv',
    bio: 'Torgnys redaktion skriver ledare, notiser och sammanställningar.',
    portrait_url: null,
    portrait_alt: null,
    topics: [],
  },
  {
    id: 'c-bart',
    slug: 'bart-ketling',
    name: 'Bart Ketling',
    role: 'Politisk analytiker',
    language: 'sv',
    bio: 'Bart Ketling skriver om energi, klimat och EU:s inre marknad.',
    portrait_url: `${IMG}/portrait-bart-ketling.webp`,
    portrait_alt: 'Porträtt av Bart Ketling',
    topics: ['Energi', 'EU', 'Klimat'],
  },
  {
    id: 'c-erik',
    slug: 'erik-lund',
    name: 'Erik Lund',
    role: 'Debattör',
    language: 'sv',
    bio: 'Erik Lund skriver om säkerhetspolitik och europeiskt samarbete.',
    portrait_url: `${IMG}/portrait-erik-lund.webp`,
    portrait_alt: 'Porträtt av Erik Lund',
    topics: ['Försvar'],
  },
  {
    id: 'c-sofia',
    slug: 'sofia-nilsson',
    name: 'Sofia Nilsson',
    role: 'Debattör',
    language: 'sv',
    bio: 'Sofia Nilsson skriver om demokrati och nationellt självbestämmande.',
    portrait_url: `${IMG}/portrait-sofia-nilsson.webp`,
    portrait_alt: 'Porträtt av Sofia Nilsson',
    topics: ['Demokrati'],
  },
  {
    id: 'c-monitor',
    slug: 'torgny-eu-monitor',
    name: 'Torgny EU-monitor',
    role: 'Bevakning av EU',
    language: 'sv',
    bio: 'Korta uppdateringar om beslut och förhandlingar i EU.',
    portrait_url: `${IMG}/portrait-eu-monitor.webp`,
    portrait_alt: 'Illustrerat porträtt för EU-monitor',
    topics: ['EU'],
  },
];

const LEAD_BODY = [
  'Europas energipolitik står inför ett vägval. Klimatmålen ligger fast, men priserna och försörjningen har blivit politikens vardag.',
  '## Tre mål som måste mötas',
  'Konkurrenskraft, klimat och trygghet dras åt olika håll. Den som bara ser till ett av dem riskerar att förlora alla tre.',
  '> Den billigaste energin är den som finns när den behövs.',
  `![Vindkraftverk på en höjd](${IMG}/turbines.webp) Vindkraft i norra Europa. | Foto: Erik Wilde / CC BY-SA 2.0`,
  'Sverige har mycket att vinna på en gemensam ordning, och mycket att bidra med.',
].join('\n\n');

function article(overrides: Partial<ArticleRow> & Pick<ArticleRow, 'id' | 'slug' | 'headline'>): ArticleRow {
  return {
    language: 'sv',
    origin: 'contributor',
    status: 'published',
    format: 'analysis',
    sections: ['analys'],
    coverage_area: 'europa',
    topic: null,
    contributor_id: 'c-bart',
    paired_article_id: null,
    standfirst: null,
    body: 'Första stycket.\n\nAndra stycket.',
    lead_image_url: null,
    lead_image_alt: null,
    lead_image_credit: null,
    provenance: null,
    published_at: '2026-11-01T07:00:00Z',
    updated_at: '2026-11-01T07:00:00Z',
    ...overrides,
  };
}

/** Ten older EU pieces, so the EU section has more than one page (FR8.3). */
const EU_ARCHIVE: ArticleRow[] = Array.from({ length: 10 }, (_, index) =>
  article({
    id: `a-eu-${index + 1}`,
    slug: `eu-bevakning-del-${index + 1}`,
    headline: `EU-bevakning, del ${index + 1}`,
    standfirst: 'En genomgång av veckans beslut i Bryssel.',
    sections: ['eu'],
    topic: 'EU',
    body: Array.from({ length: 6 }, () => 'Ett stycke om veckans beslut i ministerrådet och parlamentet.').join('\n\n'),
    lead_image_url: `${IMG}/berlaymont.webp`,
    lead_image_alt: 'Berlaymontbyggnaden i Bryssel',
    lead_image_credit: 'Foto: tpholland / CC BY 2.0',
    published_at: `2026-10-${String(20 - index).padStart(2, '0')}T07:00:00Z`,
  }),
);

export const ARTICLES: ArticleRow[] = [
  article({
    id: 'a-ledare',
    slug: 'europas-frihet-kraver-gemensamt-ansvar',
    origin: 'editorial',
    format: 'editorial',
    sections: ['eu'],
    contributor_id: 'c-redaktion',
    headline: 'Europas frihet kräver gemensamt ansvar',
    standfirst: 'Demokratin behöver både principer och människor som försvarar dem.',
    body: 'Frihet är inte självklar.\n\nDen måste försvaras gemensamt.',
    lead_image_url: `${IMG}/european-parliament.webp`,
    lead_image_alt: 'Europaparlamentet i Strasbourg',
    published_at: '2026-12-05T07:00:00Z',
  }),
  article({
    id: 'a-lead',
    slug: 'europas-energipolitik-kraver-nya-prioriteringar',
    headline: 'Europas energipolitik kräver nya prioriteringar',
    standfirst: 'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    sections: ['analys', 'eu'],
    topic: 'Energi',
    body: LEAD_BODY,
    lead_image_url: `${IMG}/turbines.webp`,
    lead_image_alt: 'Vindkraftverk mot en grå himmel',
    lead_image_credit: 'Foto: Erik Wilde / CC BY-SA 2.0',
    published_at: '2026-12-01T07:00:00Z',
  }),
  article({
    id: 'a-en',
    slug: 'liberal-democracy-needs-better-arguments',
    language: 'en',
    origin: 'editorial',
    format: 'editorial',
    sections: ['politik'],
    coverage_area: null,
    contributor_id: 'c-redaktion',
    headline: 'Liberal democracy needs better arguments',
    body: 'Liberal democracy is not self-evident.\n\nIt has to be argued for, again and again.',
    published_at: '2026-11-20T07:00:00Z',
  }),
  article({
    id: 'a-big',
    slug: 'bor-eu-fa-ett-storre-ansvar-for-europas-forsvar',
    origin: 'editorial',
    format: 'big_question',
    sections: ['debatt', 'eu'],
    topic: 'Försvar',
    contributor_id: 'c-redaktion',
    headline: 'Bör EU få ett större ansvar för Europas försvar?',
    standfirst: 'Två skribenter, två svar.',
    lead_image_url: `${IMG}/thinker-statue.webp`,
    lead_image_alt: 'Skulpturen Tänkaren',
    lead_image_credit: 'Foto: AndrewHorne / Public domain',
    published_at: '2026-12-03T07:00:00Z',
  }),
  article({
    id: 'a-ja',
    slug: 'ja-eu-maste-ta-storre-ansvar',
    format: 'opposing_view',
    sections: ['debatt'],
    topic: 'Försvar',
    contributor_id: 'c-erik',
    headline: 'Ja, EU måste ta större ansvar',
    lead_image_url: `${IMG}/espace-leopold.webp`,
    lead_image_alt: 'Europaparlamentets byggnad i Bryssel',
    lead_image_credit: 'Foto: Edison McCullen / CC BY-SA 4.0',
    published_at: '2026-12-02T08:00:00Z',
  }),
  article({
    id: 'a-nej',
    slug: 'nej-forsvaret-bor-vara-nationellt',
    format: 'opposing_view',
    sections: ['debatt'],
    topic: 'Försvar',
    contributor_id: 'c-sofia',
    paired_article_id: 'a-ja',
    headline: 'Nej, försvaret bör vara nationellt',
    published_at: '2026-12-02T09:00:00Z',
  }),
  article({
    id: 'a-notis',
    slug: 'riksdagen-sager-ja-till-starkt-forsvarsformaga',
    origin: 'editorial',
    format: 'notice',
    sections: ['politik'],
    coverage_area: 'sverige',
    contributor_id: 'c-redaktion',
    headline: 'Riksdagen säger ja till stärkt försvarsförmåga',
    lead_image_url: `${IMG}/riksdag.webp`,
    lead_image_alt: 'Riksdagshuset i Stockholm',
    lead_image_credit: 'Foto: ArildV / CC BY-SA 3.0',
    published_at: '2026-12-04T11:34:00Z',
  }),
  article({
    id: 'a-monitor',
    slug: 'nya-regler-for-ai-i-eu-tar-form',
    format: 'eu_monitor',
    sections: ['eu'],
    contributor_id: 'c-monitor',
    headline: 'Nya regler för AI i EU tar form',
    lead_image_url: `${IMG}/european-parliament.webp`,
    lead_image_alt: 'Europaparlamentet i Strasbourg',
    lead_image_credit: 'Foto: Daniela M. / CC BY-SA 4.0',
    published_at: '2026-12-04T13:20:00Z',
  }),
  // Two pieces about Sweden in new formats, for the origin labels and the Sverige page.
  article({
    id: 'a-extern',
    slug: 'how-swedish-schools-are-funded',
    language: 'en',
    origin: 'external_analysis',
    format: 'explainer',
    sections: ['politik'],
    coverage_area: 'sverige',
    topic: 'Skola',
    contributor_id: 'c-sofia',
    headline: 'How Swedish schools are funded',
    standfirst: 'Municipalities, vouchers and the state: who pays for what.',
    lead_image_url: `${IMG}/riksdag.webp`,
    lead_image_alt: 'The Swedish parliament building in Stockholm',
    lead_image_credit: 'Foto: ArildV / CC BY-SA 3.0',
    published_at: '2026-11-18T07:00:00Z',
  }),
  article({
    id: 'a-sponsrad',
    slug: 'sa-byggs-framtidens-elnat',
    origin: 'sponsored',
    format: 'interview',
    sections: ['politik'],
    coverage_area: 'sverige',
    topic: 'Energi',
    contributor_id: 'c-redaktion',
    headline: 'Så byggs framtidens elnät',
    standfirst: 'Ett samtal om ledningar, lagring och tillstånd.',
    published_at: '2026-11-17T07:00:00Z',
  }),
  // With the sponsored piece above: same topic as the lead article, by other contributors (FR1).
  article({
    id: 'a-karnkraft',
    slug: 'karnkraften-ar-en-europeisk-fraga',
    format: 'column',
    sections: ['politik'],
    topic: 'Energi',
    contributor_id: 'c-sofia',
    headline: 'Kärnkraften är en europeisk fråga',
    body: 'Elpriset i Malmö beror på beslut i Berlin.\n\nDet är dags att tala om det.',
    published_at: '2026-11-16T07:00:00Z',
    // Builds on an analysis from another site (US-0703).
    provenance: {
      built_on: [
        {
          source: 'Riksdagsmonitor',
          id: 'n-1',
          title: 'Ledamöter frågar om värmen',
          language: 'sv',
          page_url: 'https://riksdagsmonitor.example.org/analys.html',
          version: '0123456789abcdef',
        },
      ],
    },
  }),
  // An analysis that Torgny publishes unchanged (US-0704): no contributor, and every kind of
  // reference that a source can give.
  article({
    id: 'a-riksdagsmonitor',
    slug: 'ledamoter-fragar-om-varmen',
    origin: 'external_analysis',
    sections: ['politik'],
    coverage_area: 'sverige',
    topic: 'Riksdagen',
    contributor_id: null,
    headline: 'Ledamöter frågar om fjärrvärmeförsörjningstrygghetsfrågorna',
    standfirst: 'Kort om innehållet.',
    body: [
      '## Vad som hände',
      '### Ingress',
      'En ledamot **frågar** om värmen, se [frågan](https://data.riksdagen.se/dokument/HD1).',
      '',
      '| Dokument | Ledamot | Minister | Departement | Inlämnad |',
      '| --- | --- | --- | --- | --- |',
      `| ${Array(5).fill('Ett ganska långt innehåll').join(' | ')} |`,
      '',
      '<script>window.hacked = true</script>',
    ].join('\n'),
    published_at: '2026-10-01T07:00:00Z',
    provenance: {
      analysis: {
        id: 'n-1',
        source: 'Riksdagsmonitor',
        page_url: 'https://riksdagsmonitor.example.org/analys.html',
        published_on: '2026-09-28',
        changed_on: '2026-09-29',
        covers: { start: '2026-09-21', end: '2026-09-25' },
        version: '0123456789abcdef',
        documents: [
          { id: 'HD1', title: 'Värmen i norr', url: 'https://data.riksdagen.se/dokument/HD1', state: 'available' },
          { id: 'HD2', title: null, url: null, state: 'missing' },
          { id: 'HD3', title: 'Elnätet', url: null, state: 'unusable' },
        ],
        finding_sources: [{ name: 'SCB', url: null, state: 'unavailable' }],
      },
    },
  }),
  article({
    id: 'a-draft',
    slug: 'utkast-som-inte-far-synas',
    status: 'draft',
    sections: ['ideer'],
    headline: 'Utkast som inte får synas',
    published_at: null,
  }),
  ...EU_ARCHIVE,
];

/**
 * An "Analys" that the job has written from a received analysis (US-0711). Not in ARTICLES, so that
 * the other tests' numbers stand: a test that needs it uses SITE_WITH_AI_PIECE.
 */
export const AI_PIECE: ArticleRow = article({
  id: 'a-analys-ai',
  slug: 'elpriset-ar-en-fraga-om-frihet',
  origin: 'editorial',
  format: 'analysis',
  sections: ['politik'],
  coverage_area: 'sverige',
  topic: 'Energi',
  contributor_id: 'c-redaktion',
  headline: 'Elpriset är en fråga om frihet',
  standfirst: 'Riksdagen frågar om värmen. Svaret bör vara mer marknad och mer Europa.',
  body: 'Första stycket.\n\n## En mellanrubrik\n\nAndra stycket.',
  published_at: '2026-12-15T07:00:00Z',
  provenance: {
    ai: { line_version: 1 },
    built_on: [
      {
        source: 'Riksdagsmonitor',
        id: 'n-1',
        title: 'Ledamöter frågar om värmen',
        language: 'sv',
        page_url: 'https://riksdagsmonitor.example.org/analys.html',
        version: '0123456789abcdef',
      },
    ],
  },
});

/**
 * The analysis in ARTICLES from Riksdagsmonitor, published in English too, from a newer version of it
 * (US-0705). Not in ARTICLES, for the same reason as AI_PIECE: use SITE_WITH_BOTH_LANGUAGES.
 */
export const ENGLISH_ANALYSIS: ArticleRow = article({
  id: 'a-riksdagsmonitor-en',
  slug: 'members-ask-about-the-heat',
  language: 'en',
  origin: 'external_analysis',
  sections: ['politik'],
  coverage_area: 'sverige',
  contributor_id: null,
  headline: 'Members ask about the security of district heating supply',
  body: '## What happened\n\nA member asks about the heat.',
  published_at: '2026-10-02T07:00:00Z',
  provenance: {
    analysis: {
      id: 'n-1',
      source: 'Riksdagsmonitor',
      page_url: 'https://riksdagsmonitor.example.org/analysis.html',
      published_on: '2026-09-28',
      changed_on: '2026-09-30',
      covers: null,
      version: 'fedcba9876543210',
      documents: [],
      finding_sources: [],
    },
  },
});

/**
 * The article a-lead in English (US-0103). Not in ARTICLES, for the same reason as AI_PIECE: use
 * SITE_WITH_TRANSLATION, where the two are linked.
 */
export const TRANSLATION: ArticleRow = article({
  id: 'a-lead-en',
  slug: 'european-energy-policy-needs-new-priorities',
  language: 'en',
  sections: ['analys', 'eu'],
  topic: 'Energi',
  headline: 'European energy policy needs new priorities',
  standfirst: 'Climate goals, competitiveness and security of supply must go hand in hand.',
  body: 'The first paragraph.\n\nThe second paragraph.',
  published_at: '2026-12-01T08:00:00Z',
});

export const ADS: StoredAd[] = [
  {
    id: 'ad-1',
    status: 'published',
    sponsor_name: 'Nordic Energy Group',
    headline: 'Hållbar innovation för ett starkare Europa',
    body: null,
    image_url: `${IMG}/solar-panels.webp`,
    image_alt: 'Solpaneler',
    link_url: 'https://example.org/nordic-energy-group',
    published_at: '2026-12-01T05:00:00Z',
    placement: 'homepage',
    starts_at: '2026-12-01T05:00:00Z',
    ends_at: null,
  },
  {
    // Newer, but its period is over: the homepage must never show it (FR5.4).
    id: 'ad-avslutad',
    status: 'published',
    sponsor_name: 'Avslutad Sponsor',
    headline: 'En kampanj som är slut',
    body: null,
    image_url: null,
    image_alt: null,
    link_url: 'https://example.org/avslutad',
    published_at: '2026-12-02T05:00:00Z',
    placement: 'homepage',
    starts_at: '2026-12-02T05:00:00Z',
    ends_at: '2026-12-03T05:00:00Z',
  },
];

export const SITE: SiteData = { contributors: CONTRIBUTORS, articles: ARTICLES, ads: ADS };
export const SITE_WITH_AI_PIECE: SiteData = { ...SITE, articles: [...ARTICLES, AI_PIECE] };
export const SITE_WITH_BOTH_LANGUAGES: SiteData = { ...SITE, articles: [...ARTICLES, ENGLISH_ANALYSIS] };
export const SITE_WITH_TRANSLATION: SiteData = {
  ...SITE,
  articles: [...ARTICLES, TRANSLATION],
  translations: [{ translation_id: TRANSLATION.id, original_id: 'a-lead', mark: 'machine' }],
};
export const SITE_WITH_CORRECTION: SiteData = {
  ...SITE,
  corrections: {
    'a-lead': [
      {
        what_changed: 'Andelen vindkraft är 17 procent, inte 71 procent.',
        why: 'Siffrorna hade bytt plats.',
        published_at: '2026-12-03T09:00:00Z',
      },
    ],
  },
};
/** Published again, corrected, and updated on a later day (US-0108). */
export const SITE_WITH_DATES: SiteData = {
  ...SITE_WITH_CORRECTION,
  dates: {
    'a-lead': { first_published_at: '2026-11-20T07:00:00Z', changed_at: '2026-12-08T09:00:00Z' },
  },
};
