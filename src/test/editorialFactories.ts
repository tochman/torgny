// Test data for the editor tool. Kept apart from factories.ts, which the public pages' tests use.
import { type OwnText, toOwnText } from '../editorial/contributorModel';
import { TEST_ATTITUDES } from '../../supabase/functions/_shared/draftTestData';
import type { Analysis, AnalysisSummary, LinkedAnalysis } from '../editorial/analysisModel';
import type { AttitudesOverview, AttitudesVersion } from '../editorial/attitudesModel';
import type { ArticleCorrection, ArticleReport } from '../editorial/correctionsModel';
import {
  type ArticleContent,
  type ArticleListItem,
  type ArticleVersion,
  EMPTY_CONTENT,
  type EditorialArticle,
  type EditorialContributor,
  type ReviewRecord,
  type Submission,
  type TranslationLink,
  type WrittenDraft,
} from '../editorial/model';

/** An article as `editorial_get` gives it. */
export function makeEditorialRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a-1',
    revision: 1,
    state: 'draft',
    has_changes: false,
    published_at: null,
    slug: 'en-rubrik',
    slug_locked: false,
    language: 'sv',
    headline: 'En rubrik',
    standfirst: null,
    body: 'Text.',
    format: 'editorial',
    sections: ['eu'],
    coverage_area: null,
    topic: null,
    contributor_id: 'c-1',
    origin: 'editorial',
    paired_article_id: null,
    lead_image_url: null,
    lead_image_alt: null,
    lead_image_credit: null,
    created_at: '2026-12-01T08:00:00Z',
    created_by: 'Anna',
    saved_at: '2026-12-01T09:00:00Z',
    saved_by: 'Anna',
    released_at: null,
    released_by: null,
    ...overrides,
  };
}

/** A complete article that can be published. */
export function makeContent(overrides: Partial<ArticleContent> = {}): ArticleContent {
  return {
    ...EMPTY_CONTENT,
    headline: 'En rubrik',
    slug: 'en-rubrik',
    body: 'Text.',
    language: 'sv',
    sections: ['eu'],
    contributorId: 'c-1',
    ...overrides,
  };
}

export function makeEditorialArticle(
  overrides: Partial<EditorialArticle> = {},
  content: Partial<ArticleContent> = {},
): EditorialArticle {
  return {
    id: 'a-1',
    revision: 1,
    state: 'draft',
    hasChanges: false,
    slugLocked: false,
    content: makeContent(content),
    createdAt: '2026-12-01T08:00:00Z',
    createdBy: 'Anna',
    savedAt: '2026-12-01T09:00:00Z',
    savedBy: 'Anna',
    sourcesChanged: false,
    archived: false,
    mayDelete: false,
    ...overrides,
  };
}

/** A kept version of an article (US-0609). */
export function makeArticleVersion(
  overrides: Partial<ArticleVersion> = {},
  content: Partial<ArticleContent> = {},
): ArticleVersion {
  return {
    id: 1,
    action: 'published',
    at: '2026-12-01T10:00:00Z',
    publishAt: '2026-12-01T10:00:00Z',
    actor: 'Anna',
    content: makeContent(content),
    ...overrides,
  };
}

export function makeListItem(overrides: Partial<ArticleListItem> = {}): ArticleListItem {
  return {
    id: 'a-1',
    slug: 'en-rubrik',
    headline: 'En rubrik',
    language: 'sv',
    format: 'editorial',
    contributorName: 'Bart Ketling',
    state: 'draft',
    hasChanges: false,
    changedAt: '2026-12-01T09:00:00Z',
    flagged: false,
    writtenWithAi: false,
    archived: false,
    ...overrides,
  };
}

/** The link seen from a translation of a published Swedish article (US-0103). */
export function makeTranslationLink(overrides: Partial<TranslationLink> = {}): TranslationLink {
  return {
    role: 'translation',
    other: { id: 'a-2', headline: 'Värmen', language: 'sv', state: 'published', archived: false },
    mark: 'machine',
    markedAt: '2026-12-16T08:00:00Z',
    markedBy: 'Anna',
    translationChanged: false,
    originalChanged: false,
    ...overrides,
  };
}

/** An open report about the article a-1 (US-0607). */
export function makeReport(overrides: Partial<ArticleReport> = {}): ArticleReport {
  return {
    id: 'r-1',
    article: { id: 'a-1', headline: 'En rubrik', slug: 'en-rubrik', deleted: false },
    summary: 'Siffran i andra stycket är fel.',
    receivedOn: '2026-12-20',
    createdBy: 'Anna',
    createdAt: '2026-12-21T08:00:00Z',
    open: true,
    decisions: [],
    ...overrides,
  };
}

/** A correction that readers of the article a-1 see. */
export function makeCorrection(overrides: Partial<ArticleCorrection> = {}): ArticleCorrection {
  return {
    id: 'k-1',
    article: { id: 'a-1', headline: 'En rubrik', slug: 'en-rubrik', deleted: false },
    whatChanged: 'Siffran är 12 procent.',
    why: 'Vi läste fel rad i tabellen.',
    publishedBy: 'Anna',
    publishedAt: '2026-12-21T09:00:00Z',
    ...overrides,
  };
}

/** How an article came about that the job wrote: one claim with support and one without. */
export function makeWrittenDraft(overrides: Partial<WrittenDraft> = {}): WrittenDraft {
  return {
    analysis: { id: 'n-1', sourceName: 'Riksdagsmonitor', withdrawn: false },
    writtenFrom: 'v1',
    newestVersion: 'v1',
    flagged: false,
    claims: [
      {
        claim: 'Frågan ställdes i december.',
        supported: true,
        pointers: [
          { kind: 'document', id: 'HD1', title: 'Om värmen', url: 'https://example.org/HD1' },
          {
            kind: 'finding',
            statement: 'The sale is not decided.',
            sources: [{ name: 'SCB', url: null }],
          },
        ],
      },
      { claim: 'Priset har fördubblats.', supported: false, pointers: [] },
    ],
    markedClaims: 1,
    ...overrides,
  };
}

/** A version of the attitudes to the parties. They are INVENTED, see TEST_ATTITUDES. */
export function makeAttitudesVersion(overrides: Partial<AttitudesVersion> = {}): AttitudesVersion {
  return {
    version: 1,
    attitudes: TEST_ATTITUDES,
    savedAt: '2026-12-16T08:00:00Z',
    savedBy: 'Anna',
    ...overrides,
  };
}

export function makeAttitudesOverview(
  overrides: Partial<AttitudesOverview> = {},
): AttitudesOverview {
  return {
    mayChange: true,
    changers: ['Anna'],
    versions: [makeAttitudesVersion()],
    ...overrides,
  };
}

/** An analysis as the list and an article's panel get it from the database. */
export function makeAnalysisRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'n-1',
    external_id: '2026-12-15-testanalys',
    source_name: 'Riksdagsmonitor',
    type: 'interpellations',
    title_sv: 'Frågor om värmen',
    title_en: null,
    published_on: '2026-12-15',
    received_at: '2026-12-15T16:00:00Z',
    status: 'new',
    withdrawn_at: null,
    ...overrides,
  };
}

export function makeAnalysisSummary(overrides: Partial<AnalysisSummary> = {}): AnalysisSummary {
  return {
    id: 'n-1',
    externalId: '2026-12-15-testanalys',
    sourceName: 'Riksdagsmonitor',
    type: 'interpellations',
    title: { sv: 'Frågor om värmen', en: 'Questions about the heat' },
    publishedOn: '2026-12-15',
    receivedAt: '2026-12-15T16:00:00Z',
    status: 'new',
    published: false,
    ...overrides,
  };
}

export function makeAnalysis(overrides: Partial<Analysis> = {}): Analysis {
  return {
    ...makeAnalysisSummary(),
    version: '0123456789abcdef',
    changedOn: '2026-12-16',
    covers: { start: '2026-12-07', end: '2026-12-11' },
    languages: {
      sv: {
        title: 'Frågor om värmen',
        summary: 'Kort om värmen.',
        pageUrl: 'https://riksdagsmonitor.example.org/sv.html',
        body: '## Vad som hände\nEn ledamot frågar.',
      },
      en: {
        title: 'Questions about the heat',
        summary: null,
        pageUrl: 'https://riksdagsmonitor.example.org/en.html',
        body: '## What happened\nA member asks.',
      },
    },
    documents: [],
    specialists: null,
    changes: [],
    articles: [],
    decisions: [],
    marks: [],
    ...overrides,
  };
}

export function makeLinkedAnalysis(overrides: Partial<LinkedAnalysis> = {}): LinkedAnalysis {
  return {
    ...makeAnalysisSummary(),
    linkedAt: '2026-12-16T08:00:00Z',
    linkedBy: 'Anna',
    flagged: false,
    ...overrides,
  };
}

export function makeEditorialContributor(
  overrides: Partial<EditorialContributor> = {},
): EditorialContributor {
  return {
    id: 'c-1',
    slug: 'bart-ketling',
    updatedAt: '2026-12-01T09:00:00.123456+00:00',
    name: 'Bart Ketling',
    role: 'Politisk analytiker',
    language: 'sv',
    bio: 'Skriver om energi.',
    topics: ['Energi'],
    portraitUrl: '',
    portraitAlt: '',
    hidden: false,
    free: true,
    ...overrides,
  };
}

/** A contributor's own text as the database answers with it (US-0201). */
export function makeTextRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 't-1',
    revision: 1,
    state: 'draft',
    saved_at: '2026-12-30T09:12:00+00:00',
    changed_by_editor: false,
    publish_at: null,
    record: null,
    article_address: null,
    delete_on: null,
    once_public: false,
    content: {
      language: 'sv',
      headline: 'Därför behövs byn',
      standfirst: 'Kort om byn.',
      body: 'Ett **viktigt** ord.',
      suggested_format: 'column',
      suggested_section: null,
      lead_image_url: null,
      lead_image_alt: null,
      lead_image_credit: null,
    },
    ...overrides,
  };
}

export function makeOwnText(overrides: Partial<OwnText> = {}): OwnText {
  return { ...toOwnText(makeTextRow()), ...overrides };
}

/** What Nils did, or an editor, with a contributor's text (US-0201). */
export function makeRecord(overrides: Partial<ReviewRecord> = {}): ReviewRecord {
  return {
    id: 1,
    kind: 'submitted',
    at: '2026-12-30T09:00:00Z',
    by: 'Nils Prov',
    own: false,
    ...overrides,
  };
}

/** What is known about a submitted text that waits. */
export function makeSubmission(overrides: Partial<Submission> = {}): Submission {
  return {
    contributorId: 'w-1',
    contributorName: 'Nils Prov',
    state: 'waiting',
    contributorState: overrides.state && overrides.state !== 'waiting' ? undefined : 'waiting',
    hasAccess: true,
    oncePublic: false,
    canDelete: false,
    submittedAt: '2026-12-30T09:00:00Z',
    suggestedFormat: 'column',
    suggestedSection: '',
    profileMissing: false,
    changed: false,
    records: [makeRecord()],
    ...overrides,
  };
}

const CHANGED_AT = '2027-01-09T13:05:00+00:00';
const PUBLISHED_ROW = {
  language: 'sv',
  article_address: '/articles/byn',
  changed_by_editors_at: null,
  content: {
    headline: 'Därför behövs byn',
    standfirst: 'Kort om byn.',
    body: 'Tre bibliotek har stängt.',
    lead_image_url: null,
    lead_image_alt: null,
    lead_image_credit: null,
  },
};

/** A change to a published text as the database gives it (US-0211). Its body has "Två" where readers see "Tre". */
export function makeChangeRow(overrides: Record<string, unknown> = {}) {
  return {
    state: 'draft',
    revision: 1,
    saved_at: CHANGED_AT,
    explanation: 'Jag räknade fel.',
    published_changed: false,
    changed_by_editor: false,
    ...overrides,
    content: {
      ...PUBLISHED_ROW.content,
      body: 'Två bibliotek har stängt.',
      ...(overrides.content as object | undefined),
    },
  };
}

/** The writer's answer about it. `change`: null before the first save. */
export function makeOwnChangeRow(
  change: ReturnType<typeof makeChangeRow> | null,
  overrides: Record<string, unknown> = {},
) {
  return {
    text: makeTextRow({
      state: 'published',
      once_public: true,
      publish_at: '2027-01-03T07:00:00+00:00',
      article_address: '/articles/byn',
      change: change && { state: change.state, at: CHANGED_AT, closed: false },
    }),
    published: PUBLISHED_ROW,
    change,
    records: (change?.state === 'waiting'
      ? [{ kind: 'submitted', at: CHANGED_AT, comment: null }]
      : []) as { kind: string; at: string; comment: string | null }[],
    ...overrides,
  };
}

/** The editors' answer about one that waits. */
export function makeWaitingChangeRow(overrides: Record<string, unknown> = {}) {
  const record = {
    id: 1,
    kind: 'submitted',
    at: CHANGED_AT,
    by: 'Nils Prov',
    own: false,
    comment: null,
  };
  return {
    outcome: 'done',
    contributor_name: 'Nils Prov',
    record,
    records: [record],
    submitted_at: CHANGED_AT,
    article_revision: 7,
    has_changes: false,
    published: PUBLISHED_ROW,
    change: makeChangeRow({ state: 'waiting', revision: 3 }),
    ...overrides,
  };
}
