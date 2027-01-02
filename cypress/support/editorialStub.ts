/// <reference types="cypress" />

// A stand-in for what the editor tool uses in Supabase: sign-in, the editorial_* functions and
// image upload. It remembers what is saved within one test, so the tool behaves as it does with
// the database. It does not check who may do what or what can be published: the database tests do.
import { CONTRIBUTOR_TERMS_VERSION } from '../../src/domain/contributorTerms.ts';
import { TEST_ATTITUDES } from '../../supabase/functions/_shared/draftTestData.ts';
import { PARTIES } from '../../supabase/functions/_shared/partyAttitudes.ts';
import { SITE } from '../fixtures/site.ts';

type Row = Record<string, unknown>;

export const EDITOR = {
  email: 'anna@example.org',
  password: 'ett långt lösenord',
  name: 'Anna Ek',
};

/** Somebody who writes for Torgny (US-0201). The password is the one that a test chooses with the link. */
export const CONTRIBUTOR = {
  id: 'c0000000-0000-4000-8000-000000000009',
  email: 'nils@example.org',
  password: 'tolv ord i rad',
  name: 'Nils Prov',
};
const ACTIVE_CONTRIBUTOR = {
  contributor_id: CONTRIBUTOR.id,
  name: CONTRIBUTOR.name,
  email: CONTRIBUTOR.email,
  state: 'active',
  since: '2026-12-15T12:00:00+00:00',
  was_sent: true,
};
/** The code of the link in the contributor's invitation. */
export const LINK_CODE = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ';

export interface EditorialStub {
  /** Every call of a function, with its arguments. */
  calls: { name: string; args: Row }[];
  /** The stored images, as the browser sent them. */
  uploads: string[];
  /** Makes every later request answer as if the session had ended. */
  endSession: () => void;
  /** Makes it look as if somebody else has saved the article. */
  saveAsSomebodyElse: (id: string) => void;
  /** The next draft that is asked for fails for this reason. */
  failNextDraft: (reason: string) => void;
  /** The source publishes a new version of the first analysis. */
  changeAnalysis: () => void;
  /**
   * The attitudes to the parties (US-0713), the newest version first. They are INVENTED, see
   * TEST_ATTITUDES: Torgny's own must never be written here. A test can change both fields.
   */
  attitudes: { mayChange: boolean; versions: Row[] };
  /** The contributor's texts (US-0201), the last changed first. */
  texts: Row[];
  /** What was done with them, the newest last (US-0201 decisions). Each has a `text_id`. */
  records: Row[];
  /**
   * Changes to published texts (US-0211): `text_id`, `state`, `revision`, `content` and `explanation`. What readers
   * see is the text's own content.
   */
  changes: Row[];
  /** What was done with them, the newest last. Each has a `text_id`. */
  changeRecords: Row[];
  /** Another editor decides about a text that waits. */
  decideAsSomebodyElse: (id: string, kind: 'returned' | 'declined', comment: string) => void;
  /** The people who can write for Torgny, or are invited to. Their `profile_id` is their byline. */
  access: Row[];
  /** Whether the editor is an administrator, who can delete a text that has been public (US6.2). */
  administrator: boolean;
  /** The terms that the contributor has to accept before writing (US1.6). Null when that is done. */
  terms: { version: string; first: boolean } | null;
}

const VERSION = '0123456789abcdef';
const NEWER_VERSION = 'fedcba9876543210';
const NOW = '2026-12-15T12:00:00+00:00';
/** The day when the texts of somebody removed at NOW are deleted. */
const RESTORE_UNTIL = '2027-01-14';

const FIRST_ARTICLE: Row = {
  id: 'a0000000-0000-4000-8000-000000000001',
  revision: 1,
  state: 'published',
  has_changes: false,
  published_at: '2026-12-01T07:00:00+00:00',
  slug: 'europas-energipolitik',
  slug_locked: true,
  language: 'sv',
  headline: 'Europas energipolitik kräver nya prioriteringar',
  standfirst: 'Klimatmål och konkurrenskraft måste gå hand i hand.',
  body: 'Första stycket.\n\n## En mellanrubrik\n\nAndra stycket.',
  format: 'analysis',
  sections: ['analys', 'eu'],
  coverage_area: 'europa',
  topic: 'Energi',
  contributor_id: SITE.contributors[0]?.id,
  origin: 'contributor',
  paired_article_id: null,
  lead_image_url: '/images/sample/turbines.webp',
  lead_image_alt: 'Vindkraftverk',
  lead_image_credit: null,
  created_at: NOW,
  created_by: null,
  saved_at: NOW,
  saved_by: EDITOR.name,
  released_at: NOW,
  released_by: EDITOR.name,
};

/** Analyses from another site. The first has all that an analysis can have, and a wide table. */
const ANALYSIS: Row = {
  id: 'b0000000-0000-4000-8000-000000000001',
  external_id: '2026-12-14-interpellationer',
  source_name: 'Riksdagsmonitor',
  type: 'interpellations',
  title_sv: 'Ledamöter frågar om energiförsörjningstrygghetsfrågorna',
  title_en: 'Members ask about energy security',
  published_on: '2026-12-14',
  received_at: NOW,
  status: 'corrected',
  withdrawn_at: null,
};
const WITHDRAWN_ANALYSIS: Row = {
  ...ANALYSIS,
  id: 'b0000000-0000-4000-8000-000000000002',
  external_id: '2026-12-13-motioner',
  type: 'motions',
  title_sv: 'Motioner om skolan',
  title_en: null,
  status: 'withdrawn',
  withdrawn_at: NOW,
};
const CELLS = ['Dokument', 'Ledamot', 'Minister', 'Departement', 'Inlämnad', 'Svar senast', 'Ämne'];
const tableRow = (cells: string[]) => `| ${cells.join(' | ')} |`;
const ANALYSIS_BODY = [
  '## Vad som hände',
  '### Ingress',
  'En ledamot **frågar** om värmen, se [frågan](https://data.riksdagen.se/dokument/HD1) och [risker](#rm-risk).',
  '',
  tableRow(CELLS),
  tableRow(CELLS.map(() => '---')),
  tableRow(CELLS.map((cell) => `${cell} med ett långt innehåll`)),
  '',
  '<script>window.hacked = true</script>',
  '',
  '- En punkt',
  '- En till',
].join('\n');
const languageVersion = (title: string) => ({
  title,
  summary: 'Kort om innehållet.',
  pageUrl: 'https://riksdagsmonitor.example.org/analys.html',
  body: ANALYSIS_BODY,
});
const ANALYSIS_CONTENT: Row = {
  changedOn: '2026-12-15',
  covers: { start: '2026-12-07', end: '2026-12-11' },
  languages: {
    sv: languageVersion(ANALYSIS.title_sv as string),
    en: languageVersion(ANALYSIS.title_en as string),
  },
  documents: [
    { id: 'HD1', title: 'Värmen i norr', url: 'https://data.riksdagen.se/dokument/HD1' },
    { id: 'HD2', title: null, url: null },
    { id: 'HD3', title: 'Elnätet', url: 'http://unsafe.example.org/HD3' },
  ],
  evidence: {
    status: 'available',
    specialists: [
      {
        role: 'Risk analyst',
        summary: 'Prices may rise.',
        confidence: 'medium',
        findings: [
          {
            statement: 'The sale is not decided.',
            confidence: 'high',
            evidence: [
              { source: 'HD1', excerpt: 'planerar', url: 'https://data.riksdagen.se/dokument/HD1' },
            ],
          },
        ],
        openQuestions: ['Who buys?'],
      },
    ],
  },
};

const base64 = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');

/** The answer to a sign-in. The token only looks like one; nothing here checks it. */
const sessionOf = (id: string, email: string) => ({
  access_token: `${base64({ alg: 'none' })}.${base64({ sub: id, role: 'authenticated', exp: 4102444800 })}.x`,
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 3600,
  user: {
    id,
    aud: 'authenticated',
    email,
    app_metadata: {},
    user_metadata: {},
    created_at: NOW,
  },
});
const EDITOR_SESSION = sessionOf('u-1', EDITOR.email);
/** For a test where the contributor signs in in another tab. */
export const CONTRIBUTOR_SESSION = sessionOf('u-2', CONTRIBUTOR.email);

Cypress.Commands.add('stubEditorial', () => {
  let signedOut = false;
  const articles = new Map<string, Row>([[FIRST_ARTICLE.id as string, { ...FIRST_ARTICLE }]]);
  /** The kept versions, the newest first (US-0609). */
  const versions: { article: unknown; row: Row }[] = [];
  const keepVersion = (article: Row, action: string, publishAt: unknown) =>
    versions.unshift({
      article: article.id,
      row: {
        id: versions.length + 1,
        action,
        at: NOW,
        publish_at: publishAt,
        actor: EDITOR.name,
        content: article,
      },
    });
  keepVersion(FIRST_ARTICLE, 'published', FIRST_ARTICLE.published_at);
  const contributors: Row[] = SITE.contributors.map((row) => ({ ...row, updated_at: NOW }));
  const stub: EditorialStub = {
    calls: [],
    texts: [],
    records: [],
    changes: [],
    changeRecords: [],
    decideAsSomebodyElse: (id, kind, comment) => {
      submitWaiting();
      handBack(id, kind, 'Erik Lund', comment);
    },
    access: [],
    administrator: false,
    terms: null,
    uploads: [],
    endSession: () => {
      signedOut = true;
    },
    saveAsSomebodyElse: (id) => {
      const row = articles.get(id);
      if (row)
        articles.set(id, { ...row, revision: Number(row.revision) + 1, saved_by: 'Erik Lund' });
    },
    failNextDraft: (reason) => {
      nextFailure = reason;
    },
    changeAnalysis: () => {
      version = NEWER_VERSION;
      for (const [id, row] of articles) {
        const draft = row.draft as Row | undefined;
        if (draft)
          articles.set(id, { ...row, draft: { ...draft, newest_version: version, flagged: true } });
      }
    },
    attitudes: {
      mayChange: true,
      versions: [{ version: 1, attitudes: TEST_ATTITUDES, saved_at: NOW, saved_by: EDITOR.name }],
    },
  };
  const attitudesPage = (): Row => ({
    may_change: stub.attitudes.mayChange,
    changers: [stub.attitudes.mayChange ? EDITOR.name : 'Erik Lund'],
    versions: stub.attitudes.versions,
  });
  let version = VERSION;
  let nextFailure: string | null = null;
  /** The latest attempt for each language. `asked`: how often the tool has looked at it. */
  const attempts = new Map<unknown, { row: Row; asked: number; failure: string | null }>();

  /** The article that a finished draft becomes. */
  const writeDraft = (language: unknown): string => {
    const id = `d0000000-0000-4000-8000-00000000000${language === 'sv' ? 1 : 2}`;
    articles.set(id, {
      ...FIRST_ARTICLE,
      id,
      state: 'draft',
      published_at: null,
      slug: 'elpriset-ar-en-fraga-om-frihet',
      slug_locked: false,
      released_at: null,
      released_by: null,
      created_by: EDITOR.name,
      language,
      headline: 'Elpriset är en fråga om frihet',
      standfirst: 'Riksdagen frågar om värmen.',
      format: 'analysis',
      sections: [],
      coverage_area: null,
      topic: null,
      contributor_id: contributors[0]?.id,
      origin: 'editorial',
      lead_image_url: null,
      lead_image_alt: null,
      draft: {
        analysis: { id: ANALYSIS.id, source_name: 'Riksdagsmonitor', withdrawn: false },
        written_from: VERSION,
        newest_version: VERSION,
        flagged: false,
        claims: [
          {
            claim: 'En ledamot frågar om värmen.',
            supported: true,
            pointers: [
              {
                kind: 'document',
                id: 'HD1',
                title: 'Värmen i norr',
                url: 'https://data.riksdagen.se/dokument/HD1',
              },
              {
                kind: 'finding',
                statement: 'The sale is not decided.',
                sources: [{ name: 'HD1', url: 'https://data.riksdagen.se/dokument/HD1' }],
              },
            ],
          },
          { claim: 'Priset har fördubblats.', supported: false, pointers: [] },
        ],
        marked_claims: 1,
        model: 'claude-opus-5-5',
        line_version: 1,
        attitudes: { version: 1, saved_at: NOW },
      },
      provenance: {
        ai: { line_version: 1 },
        built_on: [
          {
            source: 'Riksdagsmonitor',
            id: ANALYSIS.id,
            title: ANALYSIS.title_sv,
            language: 'sv',
            page_url: 'https://riksdagsmonitor.example.org/analys.html',
            version: VERSION,
          },
        ],
      },
      sources_changed: false,
    });
    links.unshift({ article: id, analysis: ANALYSIS.id as string, handled: false });
    return id;
  };

  const change = (args: Row, part: (row: Row) => Row): Row & { article?: Row } => {
    const row = articles.get(args.p_id as string);
    if (!row) return notThere(args.p_id);
    if (row.revision !== args.p_revision) {
      const record = newestRecord(row.id) ?? null;
      return { outcome: 'conflict', changed_at: NOW, changed_by: row.saved_by, record };
    }
    const next: Row = { ...row, ...part(row), revision: Number(row.revision) + 1 };
    articles.set(row.id as string, next);
    return { outcome: 'done', article: withSubmission(next) };
  };

  const analyses = [ANALYSIS, WITHDRAWN_ANALYSIS];
  /** What the editors have decided and marked, the latest decision first (US-0704). */
  const decisions: { analysis: unknown; row: Row }[] = [];
  const marks: { analysis: unknown; address: unknown }[] = [];
  const decisionsOn = (id: unknown) =>
    decisions.filter(({ analysis }) => analysis === id).map(({ row }) => row);
  const publishing = (id: unknown) =>
    [...articles.values()].filter((row) => (row.analysis as Row | null)?.id === id);
  /** As the list shows it. */
  const summary = (row: Row): Row => ({
    ...row,
    decision: decisionsOn(row.id)[0]?.decision ?? null,
    published: publishing(row.id).some(({ state }) => state === 'published'),
  });
  const analysisPage = (id: unknown): Row | null => {
    const row = analyses.find((item) => item.id === id);
    if (!row) return null;
    const isWithdrawn = row === WITHDRAWN_ANALYSIS;
    return {
      ...summary(row),
      version,
      content: ANALYSIS_CONTENT,
      changes: [
        {
          on: '2026-12-15',
          kind: isWithdrawn ? 'withdrawn' : 'corrected',
          reason: 'En siffra var fel.',
        },
      ],
      decisions: decisionsOn(id),
      marks: marks
        .filter(({ analysis }) => analysis === id)
        .map(({ address }) => ({ address, marked_by: EDITOR.name, marked_at: NOW })),
      articles: links
        .filter(({ analysis }) => analysis === row.id)
        .map((link) => {
          const article = articles.get(link.article);
          const published = article?.analysis as Row | null | undefined;
          return {
            id: link.article,
            headline: article?.headline,
            state: article?.state,
            flagged: isFlagged(link),
            language: published ? article?.language : null,
            version: published?.version ?? null,
          };
        }),
    };
  };
  /** The links of every article, the newest first. */
  const links: { article: string; analysis: string; handled: boolean }[] = [];
  const isFlagged = (link: (typeof links)[number]) =>
    (link.analysis === WITHDRAWN_ANALYSIS.id && !link.handled) ||
    (articles.get(link.article)?.draft as Row | undefined)?.flagged === true;
  const linked = (article: unknown) =>
    links
      .filter((link) => link.article === article)
      .map((link) => ({
        ...analyses.find(({ id }) => id === link.analysis),
        linked_at: NOW,
        linked_by: EDITOR.name,
        handled_at: link.handled ? NOW : null,
        handled_by: link.handled ? EDITOR.name : null,
        flagged: isFlagged(link),
      }));

  /** Which article is a translation of which, and the texts when it was marked (US-0103). */
  const translations: { translation: string; original: string; mark: unknown; texts: string[] }[] =
    [];
  const linkOf = (id: unknown) =>
    translations.find((link) => link.translation === id || link.original === id);
  const textOf = (id: string) => {
    const row = articles.get(id);
    return JSON.stringify([row?.headline, row?.standfirst, row?.body]);
  };
  const translationAnswer = (id: unknown) => {
    const row = articles.get(id as string);
    if (!row) return { outcome: 'not_found' };
    const link = linkOf(id);
    if (!link) {
      const originals = [...articles.values()].filter(
        (item) =>
          item.language &&
          row.language &&
          item.language !== row.language &&
          item.origin !== 'external_analysis' &&
          !linkOf(item.id),
      );
      return { outcome: 'done', translation: null, originals };
    }
    const isTranslation = link.translation === id;
    return {
      outcome: 'done',
      translation: {
        role: isTranslation ? 'translation' : 'original',
        other: {
          ...articles.get(isTranslation ? link.original : link.translation),
          archived: false,
        },
        mark: link.mark,
        marked_by: EDITOR.name,
        marked_at: NOW,
        translation_changed: textOf(link.translation) !== link.texts[0],
        original_changed: textOf(link.original) !== link.texts[1],
      },
      originals: [],
    };
  };
  const removeLink = (id: unknown) => {
    const link = linkOf(id);
    if (link) translations.splice(translations.indexOf(link), 1);
  };

  /** The reports and corrections, the newest first, as the database answers with them (US-0607). */
  const reports: (Row & { decisions: Row[] })[] = [];
  const corrections: Row[] = [];
  const correctionsOf = (article?: unknown): Row => {
    const isAsked = (row: Row) => article === undefined || (row.article as Row).id === article;
    return { reports: reports.filter(isAsked), corrections: corrections.filter(isAsked) };
  };
  const correctionsAnswer = (row: Row): Row => ({
    outcome: 'done',
    ...correctionsOf((row.article as Row).id),
  });
  const corrected = (id: unknown): Row => ({ ...articles.get(id as string), deleted: false });

  // Contributors' texts and the articles that they become (US-0201). They have the same id. The article is
  // here only while editors hold it.
  const newestRecord = (id: unknown) => stub.records.filter((row) => row.text_id === id).at(-1);
  const record = (id: unknown, kind: string, by: string, part: Row = {}) =>
    stub.records.push({
      ...{ id: stub.records.length + 1, text_id: id, kind, at: NOW, by, own: by === EDITOR.name },
      ...{ comment: null, publish_at: null, ...part },
    });
  const notThere = (id: unknown): Row => {
    const newest = newestRecord(id);
    return newest
      ? { outcome: 'state_changed', record: newest, contributor_state: heldState(id) }
      : { outcome: 'not_found' };
  };
  /** Who has a contributor's text that is not accepted now. Editors still have one that was only taken down. */
  const heldState = (id: unknown): unknown => {
    const state = stub.texts.find((text) => text.id === id)?.state;
    if (state === 'draft') return articles.has(id as string) ? 'unchanged' : 'working';
    return state === 'scheduled' || state === 'published' ? null : state;
  };
  /** Takes a contributor's text off the site, or its time away: it is a draft again, as readers saw it. */
  const takeDown = (args: Row, part: Row = {}): Row => {
    const before = articles.get(args.p_id as string);
    const text = stub.texts.find(({ id }) => id === args.p_id);
    const kept = versions.find(({ article }) => article === args.p_id)?.row.content as Row;
    const { language, headline, standfirst, body } = kept ?? {};
    const answer = change(args, () => ({
      ...(text ? { language, headline, standfirst, body } : {}),
      ...{ state: 'draft', published_at: null, has_changes: false, ...part },
    }));
    if (!answer.article || !before || before.state === 'draft') return answer;
    const wasPublic = before.state === 'published';
    if (text) {
      const kind = wasPublic ? 'taken_down' : 'time_cancelled';
      record(args.p_id, kind, EDITOR.name, { publish_at: before.published_at });
      Object.assign(text, {
        ...{ state: 'draft', publish_at: null, revision: Number(text.revision) + 1 },
        ...{ taken_down_at: NOW, take_down_unseen: true, once_public: wasPublic },
        content: { ...(text.content as Row), language, headline, standfirst, body },
      });
      answer.article = withSubmission(answer.article);
    }
    return { ...answer, was_public: wasPublic };
  };
  const contributorRow = () =>
    stub.access.find((person) => person.contributor_id === CONTRIBUTOR.id);
  const profileOfContributor = () => contributorRow()?.profile_id ?? null;
  const hasAccess = () => contributorRow()?.state !== 'removed';
  const canDelete = (text: Row) => stub.administrator && text.once_public === true;
  const leadImageOf = (row: Row): Row => ({
    lead_image_url: row.lead_image_url ?? null,
    lead_image_alt: row.lead_image_alt ?? null,
    lead_image_credit: row.lead_image_credit ?? null,
  });
  /** Makes the articles of texts that wait. A test can put such a text in `texts` itself. */
  function submitWaiting() {
    for (const { id, state, content } of stub.texts) {
      if (state !== 'waiting' || articles.has(id as string)) continue;
      const { suggested_format: format, suggested_section: section, ...text } = content as Row;
      record(id, 'submitted', CONTRIBUTOR.name);
      articles.set(id as string, {
        ...{ ...FIRST_ARTICLE, ...text, id, slug: 'en-inskickad-text', slug_locked: false },
        ...{ state: 'draft', published_at: null, released_at: null, released_by: null },
        ...{ format: format ?? 'column', sections: section ? [section] : [] },
        ...{ coverage_area: null, topic: null, contributor_id: profileOfContributor() },
        ...{ saved_by: null, from_contributor: true },
        ...leadImageOf(content as Row),
      });
    }
  }
  const ownText = (text: Row): Row => {
    const { kind, at, comment, publish_at } = newestRecord(text.id) ?? {};
    const last = kind ? { kind, at, comment, publish_at } : null;
    return {
      ...{ changed_by_editor: false, publish_at: null, record: last },
      ...{ article_address: null, delete_on: null, once_public: false },
      change: changeSummary(text.id),
      ...text,
      content: { ...(text.content as Row), ...leadImageOf(text.content as Row) },
    };
  };
  // Changes to published texts (US-0211).
  const changeOf = (id: unknown) => stub.changes.find(({ text_id }) => text_id === id);
  function changeSummary(id: unknown): Row | null {
    const change = changeOf(id);
    return change ? { state: change.state, at: NOW, closed: change.closed === true } : null;
  }
  const changeRecord = (text_id: unknown, kind: string, by: string, comment: unknown = null) =>
    stub.changeRecords.push({
      ...{ id: stub.changeRecords.length + 1, text_id, kind, at: NOW, by, comment },
      own: by === EDITOR.name,
    });
  const changeRecordsOf = (id: unknown) =>
    stub.changeRecords.filter(({ text_id }) => text_id === id);
  const shownParts = (row: Row): Row => ({
    ...{ headline: row.headline, standfirst: row.standfirst, body: row.body },
    ...leadImageOf(row),
  });
  const seenByReaders = (text: Row): Row => ({
    language: (text.content as Row).language,
    article_address: '/articles/en-inskickad-text',
    changed_by_editors_at: text.changed_by_editors_at ?? null,
    content: shownParts(text.content as Row),
  });
  const changeJson = (change: Row): Row => ({
    ...{ state: change.state, revision: change.revision, saved_at: NOW },
    ...{ published_changed: change.published_changed === true, changed_by_editor: false },
    ...{ explanation: change.explanation, content: shownParts(change.content as Row) },
  });
  const ownChange = (id: unknown, outcome: string): Row => {
    const text = stub.texts.find((item) => item.id === id);
    if (!text) return { outcome: 'not_found' };
    const change = changeOf(id);
    return {
      outcome,
      text: ownText(text),
      published: text.state === 'published' ? seenByReaders(text) : null,
      change: change ? changeJson(change) : null,
      records: changeRecordsOf(id),
    };
  };
  const waitingChange = (id: unknown): Row => {
    const text = stub.texts.find((item) => item.id === id);
    const change = changeOf(id);
    const records = changeRecordsOf(id);
    if (!text || records.length === 0) return { outcome: 'not_found' };
    const about = { contributor_name: CONTRIBUTOR.name, record: records.at(-1) };
    if (change?.state !== 'waiting') return { outcome: 'state_changed', ...about };
    return {
      ...{ outcome: 'done', ...about, records, submitted_at: NOW, article_revision: 1 },
      has_changes: change.has_changes === true,
      published: seenByReaders(text),
      change: changeJson(change),
    };
  };
  function withSubmission(row: Row): Row {
    const text = stub.texts.find(({ id }) => id === row.id);
    if (!row.from_contributor || !text) return row;
    const { suggested_format, suggested_section } = text.content as Row;
    const submission = {
      ...{ contributor_id: CONTRIBUTOR.id, contributor_name: CONTRIBUTOR.name, submitted_at: NOW },
      ...{ suggested_format, suggested_section, changed: Number(row.revision) > 1 },
      state: text.state === 'waiting' || text.state === 'draft' ? text.state : 'accepted',
      ...{ contributor_state: heldState(row.id), has_access: hasAccess() },
      ...{ once_public: text.once_public === true, can_delete: canDelete(text) },
      profile_missing: row.contributor_id === null,
      records: stub.records.filter(({ text_id }) => text_id === row.id),
    };
    return { ...row, submission };
  }
  /** The text goes back to the contributor, as the editors have it. */
  function handBack(id: unknown, kind: string, by: string, comment: unknown = null): void {
    const text = stub.texts.find((item) => item.id === id);
    const article = articles.get(id as string);
    if (!text || !article) return;
    const { language, headline, standfirst, body } = article;
    const before = { ...(text.content as Row), ...leadImageOf(text.content as Row) };
    const content = { ...before, language, headline, standfirst, body, ...leadImageOf(article) };
    text.changed_by_editor = JSON.stringify(content) !== JSON.stringify(before);
    const isDraft = kind === 'taken_back' || kind === 'access_removed';
    Object.assign(text, { content, state: isDraft ? 'draft' : kind });
    text.revision = Number(text.revision) + 1;
    record(id, kind, by, { comment });
    articles.delete(id as string);
  }
  const decide = (kind: string) => (args: Row) => {
    const article = articles.get(args.p_id as string);
    if (!article) return notThere(args.p_id);
    if (article.revision !== args.p_revision) return change(args, () => ({}));
    handBack(args.p_id, kind, EDITOR.name, args.p_comment);
    return { outcome: 'done' };
  };
  /** Puts a profile on the person, and on the text that waits. */
  const giveProfile = (contributor: unknown, profile: unknown) => {
    const person = stub.access.find((row) => row.contributor_id === contributor);
    if (person) person.profile_id = profile;
    else stub.access.push({ ...ACTIVE_CONTRIBUTOR, profile_id: profile });
    for (const [id, row] of articles) {
      if (row.from_contributor && contributor === CONTRIBUTOR.id)
        articles.set(id, { ...row, contributor_id: profile });
    }
  };
  const asProfile = (row: Row): Row => {
    const owner = stub.access.find((person) => person.profile_id === row.id);
    return { hidden: false, belongs_to: owner?.name ?? null, free: !owner, ...row };
  };

  const wasAccepted = (id: unknown) =>
    stub.records.some(({ text_id, kind }) => text_id === id && kind === 'accepted');
  /** A contributor's text is not among the editors' articles before it is accepted for the first time. */
  const isListed = (row: Row) =>
    (row.submission as Row | undefined)?.state !== 'waiting' || wasAccepted(row.id);
  /** Accepted before, and only the contributor has it now. */
  const heldTexts = () =>
    stub.texts
      .filter(({ id }) => wasAccepted(id) && !articles.has(id as string))
      .map(({ id, content }) => ({
        ...{ ...FIRST_ARTICLE, id, headline: (content as Row).headline },
        ...{ state: 'draft', published_at: null, contributor_id: profileOfContributor() },
      }));

  const keepText = (id: unknown, content: Row, state: string): Row => {
    const place = stub.texts.findIndex((text) => text.id === id);
    const [before] = place < 0 ? [] : stub.texts.splice(place, 1);
    const text: Row = {
      ...{ id, revision: Number(before?.revision ?? 0) + 1, state, saved_at: NOW, content },
      once_public: before?.once_public ?? false,
      taken_down_at: state === 'draft' ? (before?.taken_down_at ?? null) : null,
    };
    // From the first change on, only the contributor has it.
    if (before) articles.delete(id as string);
    stub.texts.unshift(text);
    return text;
  };
  const waitingText = ({ id, saved_at, content }: Row): Row => ({
    ...(content as Row),
    id,
    contributor_name: CONTRIBUTOR.name,
    submitted_at: saved_at,
    submitted_before: stub.records.filter(({ text_id }) => text_id === id).length > 1,
    profile_missing: profileOfContributor() === null,
  });

  /** Claps are on for every article from the start (US-0311). */
  const clapsOff = new Set<unknown>();
  const clapsAnswer = (id: unknown): Row => ({
    outcome: 'done',
    on: !clapsOff.has(id),
    turned_off_by: clapsOff.has(id) ? EDITOR.name : null,
    turned_off_at: clapsOff.has(id) ? NOW : null,
    other_version: translations.some((link) => [link.translation, link.original].includes(id as string)),
  });

  const functions: Record<string, (args: Row) => unknown> = {
    editorial_claps: (args) => clapsAnswer(args.p_article),
    editorial_set_claps: (args) => {
      if (args.p_on) clapsOff.delete(args.p_article);
      else clapsOff.add(args.p_article);
      return clapsAnswer(args.p_article);
    },
    editorial_corrections: (args) => correctionsOf(args.p_article),
    editorial_add_report: (args) => {
      const report = {
        id: `r-${reports.length + 1}`,
        article: corrected(args.p_article),
        summary: args.p_summary,
        received_on: args.p_received_on,
        created_by: EDITOR.name,
        created_at: NOW,
        open: true,
        decisions: [],
      };
      reports.unshift(report);
      return correctionsAnswer(report);
    },
    editorial_decide_report: (args) => {
      const report = reports.find(({ id }) => id === args.p_report);
      if (!report) return { outcome: 'not_found' };
      const { p_outcome: outcome, p_note: note } = args;
      report.open = outcome === 'reopened';
      report.decisions.unshift({ outcome, note: note || null, actor: EDITOR.name, at: NOW });
      return correctionsAnswer(report);
    },
    editorial_publish_correction: (args) => {
      const correction = {
        id: `k-${corrections.length + 1}`,
        article: corrected(args.p_article),
        report_id: args.p_report,
        what_changed: args.p_what_changed,
        why: args.p_why,
        published_by: EDITOR.name,
        published_at: NOW,
        withdrawn_by: null,
        withdrawn_at: null,
        withdrawal_note: null,
      };
      corrections.unshift(correction);
      return correctionsAnswer(correction);
    },
    editorial_withdraw_correction: (args) => {
      const correction = corrections.find(({ id }) => id === args.p_correction);
      if (!correction) return { outcome: 'not_found' };
      Object.assign(correction, {
        withdrawn_by: EDITOR.name,
        withdrawn_at: NOW,
        withdrawal_note: args.p_note,
      });
      return correctionsAnswer(correction);
    },
    editorial_translation: (args) => translationAnswer(args.p_id),
    editorial_set_translation: (args) => {
      const translation = args.p_article as string;
      const original = args.p_original as string;
      removeLink(translation);
      const texts = [textOf(translation), textOf(original)];
      translations.push({ translation, original, mark: args.p_mark, texts });
      return translationAnswer(translation);
    },
    editorial_remove_translation: (args) => {
      removeLink(args.p_article);
      return translationAnswer(args.p_article);
    },
    editorial_waiting: () => {
      const waiting = stub.texts.filter(({ state }) => state === 'waiting').reverse();
      const changes = stub.changes
        .filter(({ state }) => state === 'waiting')
        .map(({ text_id, content }) => ({
          ...{ id: text_id, headline: (content as Row).headline, language: 'sv' },
          ...{ contributor_name: CONTRIBUTOR.name, submitted_at: NOW, submitted_before: false },
        }));
      return { count: waiting.length, texts: waiting.map(waitingText), changes };
    },
    contributor_change: (args) => ownChange(args.p_id, 'done'),
    contributor_save_change: (args) => {
      const { explanation, ...content } = args.p_content as Row;
      const now = changeOf(args.p_id);
      if (now && now.revision !== args.p_revision) return { outcome: 'conflict', changed_at: NOW };
      if (now) Object.assign(now, { content, explanation, revision: Number(now.revision) + 1 });
      else {
        const text_id = args.p_id;
        stub.changes.push({ text_id, state: 'draft', revision: 1, content, explanation });
      }
      return ownChange(args.p_id, 'saved');
    },
    contributor_submit_change: (args) => {
      const change = changeOf(args.p_id);
      if (!change) return ownChange(args.p_id, 'state_changed');
      if (!change.explanation) {
        return {
          outcome: 'problems',
          problems: [{ field: 'explanation', reason: 'missing', detail: null }],
        };
      }
      change.state = 'waiting';
      changeRecord(args.p_id, 'submitted', CONTRIBUTOR.name);
      return ownChange(args.p_id, 'submitted');
    },
    contributor_take_back_change: (args) => {
      Object.assign(changeOf(args.p_id) ?? {}, { state: 'draft' });
      changeRecord(args.p_id, 'taken_back', CONTRIBUTOR.name);
      return ownChange(args.p_id, 'taken_back');
    },
    contributor_delete_change: (args) => {
      stub.changes = stub.changes.filter(({ text_id }) => text_id !== args.p_id);
      return { outcome: 'deleted' };
    },
    editorial_change: (args) => waitingChange(args.p_id),
    editorial_save_change: (args) => {
      const change = changeOf(args.p_id);
      if (change) {
        Object.assign(change, { content: args.p_content, revision: Number(change.revision) + 1 });
      }
      return { ...waitingChange(args.p_id), outcome: 'saved' };
    },
    editorial_return_change: (args) => {
      Object.assign(changeOf(args.p_id) ?? {}, { state: 'returned' });
      changeRecord(args.p_id, 'returned', EDITOR.name, args.p_comment);
      return { outcome: 'done' };
    },
    editorial_publish_change: (args) => {
      const change = changeOf(args.p_id);
      const text = stub.texts.find(({ id }) => id === args.p_id);
      if (!change || !text) return waitingChange(args.p_id);
      text.content = { ...(text.content as Row), ...(change.content as Row) };
      stub.changes = stub.changes.filter((item) => item !== change);
      changeRecord(args.p_id, 'published', EDITOR.name);
      return { outcome: 'done' };
    },
    editorial_past_submissions: () => ({
      more: false,
      texts: stub.records
        .filter((row) => newestRecord(row.text_id) === row && !articles.has(row.text_id as string))
        .map(({ id, text_id, kind, at }) => {
          const text = stub.texts.find((item) => item.id === text_id);
          const { headline } = text?.content as Row;
          return {
            ...{ id: text_id, record_id: id, kind, at, headline },
            contributor_name: CONTRIBUTOR.name,
          };
        })
        .reverse(),
    }),
    editorial_records: (args) => {
      const text = stub.texts.find(({ id }) => id === args.p_id);
      const records = stub.records.filter(({ text_id }) => text_id === args.p_id);
      if (!text || records.length === 0) return { outcome: 'not_found' };
      return {
        ...{ outcome: 'done', headline: (text.content as Row).headline, records },
        ...{ contributor_name: CONTRIBUTOR.name, contributor_state: heldState(args.p_id) },
        ...{ has_access: hasAccess(), revision: 1, once_public: text.once_public === true },
        ...{ can_delete: canDelete(text), editors_from: null, deleted_on: null },
      };
    },
    editorial_declined_text: (args) => {
      const text = stub.texts.find(({ id }) => id === args.p_id);
      if (text?.state !== 'declined' || !wasAccepted(text.id)) return { outcome: 'not_found' };
      const article = { ...FIRST_ARTICLE, ...(text.content as Row), id: text.id, state: 'draft' };
      return { outcome: 'done', article: { ...article, published_at: null } };
    },
    // Only what these tests use: a text that waits, one that is public, and the rest.
    editorial_removal_preview: () => {
      const inState = (state: string) =>
        stub.texts.filter((text) => text.state === state && !text.once_public).length;
      const kept = stub.texts.filter((text) => text.once_public && text.state !== 'published');
      return {
        ...{ outcome: 'done', terms_accepted: true, has_profile: true, delete_on: RESTORE_UNTIL },
        ...{ to_take_back: inState('waiting'), to_keep: kept.length },
        to_delete: inState('waiting') + inState('draft') + inState('returned'),
        ...{ unsubmitted_changes: kept.length > 0, declined: inState('declined'), scheduled: 0 },
        published: stub.texts.filter(({ state }) => state === 'published').length,
      };
    },
    editorial_remove_access: (args) => {
      const person = stub.access.find((row) => row.contributor_id === args.p_contributor);
      if (!person || person.state === 'removed') return { outcome: 'state_changed' };
      Object.assign(person, { state: 'removed', since: NOW, restore_until: RESTORE_UNTIL });
      for (const { id, state } of [...stub.texts]) {
        if (state === 'waiting') handBack(id, 'access_removed', EDITOR.name);
      }
      return { outcome: 'removed' };
    },
    editorial_restore_access: (args) => {
      const person = stub.access.find((row) => row.contributor_id === args.p_contributor);
      if (person?.state !== 'removed') return { outcome: 'state_changed' };
      Object.assign(person, { state: 'active', since: NOW, restore_until: null });
      return { outcome: 'active' };
    },
    contributor_opened: (args) => {
      const text = stub.texts.find(({ id }) => id === args.p_id);
      if (!text) return { outcome: 'not_found' };
      text.take_down_unseen = false;
      return { outcome: 'done' };
    },
    editorial_return: decide('returned'),
    editorial_decline: decide('declined'),
    contributor_take_back: (args) => {
      const isWaiting = articles.has(args.p_id as string);
      if (isWaiting) handBack(args.p_id, 'taken_back', CONTRIBUTOR.name);
      const text = ownText(stub.texts.find(({ id }) => id === args.p_id) ?? {});
      return { outcome: isWaiting ? 'taken_back' : 'state_changed', text };
    },
    editorial_connect_profile: (args) => {
      giveProfile(args.p_contributor, args.p_profile);
      return { outcome: 'done' };
    },
    editorial_save_profile: (args) => {
      const place = contributors.findIndex(({ id }) => id === args.p_id);
      const before = place < 0 ? { hidden: true } : contributors[place];
      const row = { ...before, ...(args.p_profile as Row), id: args.p_id, updated_at: NOW };
      if (place < 0) contributors.push(row);
      else contributors[place] = row;
      giveProfile(args.p_contributor, args.p_id);
      return { outcome: 'saved', contributor: asProfile(row) };
    },
    editorial_access: () =>
      stub.access.map((row) => ({ may_change_profile: true, restore_until: null, ...row })),
    contributor_texts: () => stub.texts.map(ownText),
    contributor_text: (args) =>
      stub.texts.filter(({ id }) => id === args.p_id).map(ownText)[0] ?? null,
    contributor_accept_terms: (args) => {
      if (args.p_version !== CONTRIBUTOR_TERMS_VERSION) return { outcome: 'newer_version' };
      stub.terms = null;
      return { outcome: 'accepted' };
    },
    contributor_save: (args) => {
      if (stub.terms) return { outcome: 'terms_required' };
      const now = stub.texts.find(({ id }) => id === args.p_id);
      if (now && now.revision !== args.p_revision) {
        return { outcome: 'conflict', changed_at: now.saved_at };
      }
      const state = now?.state === 'returned' ? 'returned' : 'draft';
      return { outcome: 'saved', text: ownText(keepText(args.p_id, args.p_content as Row, state)) };
    },
    contributor_submit: (args) => {
      const content = stub.texts.find(({ id }) => id === args.p_id)?.content as Row;
      const problems = ['language', 'headline', 'standfirst', 'body']
        .filter((field) => !content[field])
        .map((field) => ({ field, reason: 'missing', detail: null }));
      if (content.lead_image_url && !content.lead_image_alt) {
        problems.push({ field: 'lead_image_alt', reason: 'image_alt_missing', detail: null });
      }
      if (/!\[\s*\]\(/.test(String(content.body))) {
        problems.push({ field: 'body', reason: 'image_alt_missing', detail: null });
      }
      if (problems.length > 0) return { outcome: 'problems', problems };
      return { outcome: 'submitted', text: ownText(keepText(args.p_id, content, 'waiting')) };
    },
    contributor_picture_room: (args) => ({
      outcome: stub.texts.some(({ id }) => id === args.p_id) ? 'ok' : 'not_found',
    }),
    contributor_delete: (args) => {
      const place = stub.texts.findIndex(({ id }) => id === args.p_id);
      const text = stub.texts[place];
      if (!text) return { outcome: 'not_found' };
      if (text.once_public) return { outcome: 'once_public' };
      if (text.state !== 'draft' && text.state !== 'returned') {
        return { outcome: 'state_changed', text: ownText(text) };
      }
      if (text.revision !== args.p_revision) return { outcome: 'conflict' };
      stub.texts.splice(place, 1);
      return { outcome: 'deleted' };
    },
    editorial_analyses: () => ({
      sources: [
        {
          id: 'riksdagsmonitor',
          name: 'Riksdagsmonitor',
          read_at: new Date().toISOString(),
          failed_at: null,
          failure: null,
          failure_detail: null,
        },
      ],
      analyses: analyses.map(summary),
      failures: [
        {
          source_name: 'Riksdagsmonitor',
          external_id: '2026-12-12-trasig',
          reason: 'format',
          detail: 'languages',
          failed_at: NOW,
        },
      ],
    }),
    editorial_analysis: (args) => analysisPage(args.p_id),
    editorial_decide: (args) => {
      decisions.unshift({
        analysis: args.p_analysis,
        row: {
          version: args.p_version,
          decision: args.p_decision,
          note: args.p_note,
          decided_by: EDITOR.name,
          decided_at: NOW,
        },
      });
      return { outcome: 'done', analysis: analysisPage(args.p_analysis) };
    },
    editorial_mark_reference: (args) => {
      const place = marks.findIndex(
        (mark) => mark.analysis === args.p_analysis && mark.address === args.p_address,
      );
      if (args.p_unavailable && place < 0)
        marks.push({ analysis: args.p_analysis, address: args.p_address });
      if (!args.p_unavailable && place >= 0) marks.splice(place, 1);
      return { outcome: 'done', analysis: analysisPage(args.p_analysis) };
    },
    editorial_prepare_analysis: (args) => {
      const id = args.p_id as string;
      const language = args.p_language as 'sv' | 'en';
      const version = languageVersion(ANALYSIS[`title_${language}`] as string);
      articles.set(id, {
        ...FIRST_ARTICLE,
        id,
        state: 'draft',
        published_at: null,
        slug: args.p_slug,
        slug_locked: false,
        released_at: null,
        released_by: null,
        language,
        headline: version.title,
        standfirst: version.summary,
        body: version.body,
        sections: [],
        contributor_id: null,
        origin: 'external_analysis',
        lead_image_url: null,
        lead_image_alt: null,
        analysis: { id: args.p_analysis, version: args.p_version, source_name: 'Riksdagsmonitor' },
        provenance: {
          analysis: {
            source: 'Riksdagsmonitor',
            page_url: version.pageUrl,
            published_on: '2026-12-14',
            changed_on: '2026-12-15',
            covers: ANALYSIS_CONTENT.covers,
            version: args.p_version,
            documents: [{ id: 'HD2', title: null, url: null, state: 'missing' }],
            finding_sources: [],
          },
        },
        sources_changed: false,
      });
      links.unshift({ article: id, analysis: args.p_analysis as string, handled: false });
      return { outcome: 'done', id };
    },
    editorial_drafts: (args) => {
      const drafts = args.p_analysis === ANALYSIS.id ? [...attempts.values()] : [];
      for (const attempt of drafts) {
        // Waiting when it is asked for, then written, and done the third time the tool asks.
        attempt.asked += 1;
        if (attempt.asked === 2) attempt.row.state = 'writing';
        if (attempt.asked !== 3) continue;
        if (attempt.failure) {
          Object.assign(attempt.row, { state: 'failed', failure: attempt.failure });
        } else {
          const id = writeDraft(attempt.row.language);
          Object.assign(attempt.row, { state: 'finished', article_id: id });
        }
      }
      return { drafts: drafts.map(({ row }) => row), month_cost_usd: 0.42, budget_usd: 10 };
    },
    editorial_review_draft: (args) => {
      const row = articles.get(args.p_article as string);
      if (!row?.draft) return { outcome: 'not_found' };
      if (args.p_version !== version) return { outcome: 'new_version' };
      const article = { ...row, draft: { ...(row.draft as Row), flagged: false } };
      articles.set(row.id as string, article);
      return { outcome: 'done', article };
    },
    editorial_article_analyses: (args) => linked(args.p_article),
    editorial_link_analysis: (args) => {
      const place = links.findIndex(
        (link) => link.article === args.p_article && link.analysis === args.p_analysis,
      );
      if (args.p_linked && place < 0) {
        links.unshift({
          article: args.p_article as string,
          analysis: args.p_analysis as string,
          handled: false,
        });
      }
      if (!args.p_linked && place >= 0) links.splice(place, 1);
      return { outcome: 'done', analyses: linked(args.p_article) };
    },
    editorial_handle_withdrawal: (args) => {
      for (const link of links) {
        if (link.article === args.p_article && link.analysis === args.p_analysis)
          link.handled = true;
      }
      return { outcome: 'done', analyses: linked(args.p_article) };
    },
    editorial_attitudes: attitudesPage,
    editorial_save_attitudes: (args) => {
      const attitudes = args.p_attitudes as Row;
      const { versions } = stub.attitudes;
      const missing = PARTIES.filter((party) => !attitudes[party]);
      if (missing.length > 0) {
        return {
          outcome: 'problems',
          problems: missing.map((party) => ({
            field: `attitude_${party}`,
            reason: 'missing_attitude',
            detail: party,
          })),
        };
      }
      const newest = versions[0];
      if ((newest?.version ?? null) !== args.p_version) {
        return { outcome: 'conflict', changed_at: newest?.saved_at, changed_by: newest?.saved_by };
      }
      const saved = { attitudes, saved_at: NOW, saved_by: EDITOR.name };
      versions.unshift({ version: versions.length + 1, ...saved });
      return { outcome: 'saved', ...attitudesPage() };
    },
    editorial_list: () =>
      [...articles.values(), ...heldTexts()]
        .map(withSubmission)
        .reverse()
        .filter(isListed)
        .map((row) => ({
          ...row,
          contributor_state: wasAccepted(row.id) ? heldState(row.id) : null,
          flagged: links.some((link) => link.article === row.id && isFlagged(link)),
          written_with_ai: row.draft !== undefined,
          contributor_name:
            contributors.find(({ id }) => id === row.contributor_id)?.name ??
            (row.analysis as Row | null)?.source_name ??
            null,
          changed_at: row.saved_at,
        })),
    editorial_get: (args) => {
      const row = articles.get(args.p_id as string);
      return row ? withSubmission(row) : null;
    },
    editorial_contributors: () => contributors.map(asProfile),
    editorial_save: (args) => {
      const id = args.p_id as string;
      const content = { ...(args.p_article as Row) };
      delete content.slug_proposed;
      if (!articles.has(id) && !newestRecord(id)) {
        articles.set(id, {
          ...FIRST_ARTICLE,
          id,
          revision: args.p_revision,
          state: 'draft',
          published_at: null,
          slug_locked: false,
          released_at: null,
          released_by: null,
          created_by: EDITOR.name,
        });
      }
      const answer = change(args, (row) => ({ ...content, has_changes: row.state !== 'draft' }));
      return answer.outcome === 'done' ? { ...answer, outcome: 'saved' } : answer;
    },
    editorial_publish: (args) => {
      const answer = change(args, (row) => {
        const part: Row = { released_at: NOW, released_by: EDITOR.name };
        if (args.p_action !== 'reschedule') part.has_changes = false;
        if (args.p_action === 'publish') {
          return { ...part, state: 'published', published_at: NOW, slug_locked: true };
        }
        if (args.p_action === 'update') return { ...part, state: row.state };
        return { ...part, state: 'scheduled', published_at: args.p_publish_at };
      });
      if (answer.article) {
        const { state, published_at: publishAt } = answer.article;
        const text = stub.texts.find(({ id }) => id === args.p_id);
        if (text) {
          record(args.p_id, 'accepted', EDITOR.name, { publish_at: publishAt });
          Object.assign(text, { state, publish_at: publishAt });
          answer.article = withSubmission(answer.article);
          const profile = contributors.find(({ id }) => id === profileOfContributor());
          if (profile && state === 'published') profile.hidden = false;
        }
        const action = args.p_action === 'publish' ? 'published' : 'changes_published';
        keepVersion(answer.article, state === 'scheduled' ? 'scheduled' : action, publishAt);
      }
      return answer;
    },
    // A list with one row, or none for an article that readers cannot see (US-0108).
    article_dates: (args) => {
      if (articles.get(args.p_article as string)?.state !== 'published') return [];
      const newest = versions.find(({ article }) => article === args.p_article);
      const isUpdated = newest?.row.action === 'changes_published';
      return [{ first_published_at: null, changed_at: isUpdated ? NOW : null }];
    },
    editorial_versions: (args) =>
      versions.filter(({ article }) => article === args.p_id).map(({ row }) => row),
    editorial_unpublish: (args) => takeDown(args),
    editorial_archive: (args) => takeDown(args, { archived: true, may_delete: true }),
    editorial_restore: (args) => change(args, () => ({ archived: false })),
    editorial_delete: (args) => {
      const place = stub.texts.findIndex(({ id }) => id === args.p_id);
      if (place >= 0) stub.texts.splice(place, 1);
      articles.delete(args.p_id as string);
      return { outcome: 'done', images: [] };
    },
    editorial_save_contributor: (args) => {
      const contributor = { ...(args.p_contributor as Row), id: args.p_id, updated_at: NOW };
      contributors.push(contributor);
      return { outcome: 'saved', contributor: asProfile(contributor) };
    },
  };

  cy.intercept('POST', '**/auth/v1/token*', (req) => {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Row;
    const session = [
      { ...EDITOR, session: EDITOR_SESSION },
      { ...CONTRIBUTOR, session: CONTRIBUTOR_SESSION },
    ].find(({ email, password }) => email === body.email && password === body.password)?.session;
    if (!session) {
      req.reply({
        statusCode: 400,
        body: { code: 'invalid_credentials', msg: 'Invalid login credentials' },
      });
      return;
    }
    signedOut = false;
    req.reply(session);
  }).as('signIn');
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204, body: '' });

  cy.intercept('POST', '**/rest/v1/rpc/*', (req) => {
    const name = new URL(req.url).pathname.split('/').pop() ?? '';
    const args = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body) as Row;
    stub.calls.push({ name, args });
    if (signedOut) {
      req.reply({ statusCode: 401, body: { code: 'PGRST303', message: 'JWT expired' } });
      return;
    }
    const isContributor = String(req.headers.authorization).endsWith(
      CONTRIBUTOR_SESSION.access_token,
    );
    if (isContributor && !hasAccess()) {
      if (name === 'tool_me') req.reply({ role: 'none' });
      else req.reply({ statusCode: 403, body: { code: '42501', message: 'No access.' } });
      return;
    }
    if (name === 'tool_me') {
      req.reply(
        isContributor
          ? {
              role: 'contributor',
              name: CONTRIBUTOR.name,
              contributor_id: CONTRIBUTOR.id,
              language: 'sv',
              byline: {
                ...{ name: CONTRIBUTOR.name, slug: null, role: null },
                ...{ portrait_url: null, portrait_alt: null },
              },
              terms: {
                version: CONTRIBUTOR_TERMS_VERSION,
                first: false,
                must_accept: stub.terms !== null,
                ...stub.terms,
              },
            }
          : { role: 'editor', name: EDITOR.name },
      );
      return;
    }
    submitWaiting();
    const answer = functions[name];
    if (answer)
      req.reply({
        statusCode: 200,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(answer(args)),
      });
    else
      req.reply({
        statusCode: 404,
        body: { code: 'PGRST202', message: `No stand-in for ${name}` },
      });
  }).as('editorial');

  // Invitations, and choosing a password (US-0201). No e-mail is sent: after "forgot" the same code is that
  // of a link for a new password.
  let linkWorks = true;
  let linkIsFor = 'invitation';
  cy.intercept('POST', '**/functions/v1/access', (req) => {
    const args = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Row;
    stub.calls.push({ name: `access ${String(args.action)}`, args });
    const removed = stub.access.find(
      ({ email, state }) => email === args.email && state === 'removed',
    );
    if (args.action === 'invite' && removed) {
      const { contributor_id, name, since } = removed;
      const known = { outcome: 'was_removed', contributor_id, name, since };
      const texts = { texts_until: RESTORE_UNTIL, texts_kept: true };
      req.reply({ statusCode: 200, body: { ...known, must_be_invited: false, ...texts } });
      return;
    }
    if (args.action === 'invite') {
      const { id, name, email } = args;
      const person = {
        name,
        email,
        state: 'invited',
        since: NOW,
        was_sent: true,
        profile_id: null,
      };
      stub.access.unshift({ contributor_id: id, ...person });
    }
    let answer: Row = { outcome: 'sent' };
    if (args.action === 'forgot') {
      linkIsFor = 'password';
      answer = { outcome: 'received' };
    }
    if (args.action === 'open' || args.action === 'use') {
      const works = linkWorks && args.code === LINK_CODE;
      if (!works) answer = { outcome: 'invalid' };
      else if (args.action === 'open') answer = { outcome: linkIsFor };
      else answer = { outcome: 'done', email: CONTRIBUTOR.email };
      if (args.action === 'use') linkWorks = false;
    }
    req.reply({ statusCode: 200, body: answer });
  }).as('access');

  // The writer. The real one answers at once too, and writes in the background (US-0711).
  cy.intercept('POST', '**/functions/v1/write-draft', (req) => {
    const args = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Row;
    stub.calls.push({ name: 'write-draft', args });
    if (signedOut) {
      req.reply({ statusCode: 401, body: { error: 'refused' } });
      return;
    }
    attempts.set(args.language, {
      asked: 0,
      failure: nextFailure,
      row: {
        language: args.language,
        state: 'waiting',
        failure: null,
        requested_at: NOW,
        requested_by: EDITOR.name,
        article_id: null,
      },
    });
    nextFailure = null;
    req.reply({ statusCode: 200, body: { outcome: 'started' } });
  }).as('writeDraft');

  cy.intercept('POST', '**/storage/v1/object/images/*', (req) => {
    const body = req.body as string | ArrayBuffer;
    stub.uploads.push(typeof body === 'string' ? body : new TextDecoder('latin1').decode(body));
    req.reply({ Key: 'images/x', Id: 'x' });
  }).as('upload');
  cy.intercept('GET', '**/storage/v1/object/public/images/*', {
    fixture: '../../public/images/sample/turbines.webp,null',
    headers: { 'content-type': 'image/webp', 'access-control-allow-origin': '*' },
  });
  // Contributors' own pictures (US-0201). Only a request with a sign-in gets one.
  cy.intercept('POST', '**/storage/v1/object/contributor-pictures/**', (req) => {
    const body = req.body as string | ArrayBuffer;
    stub.uploads.push(typeof body === 'string' ? body : new TextDecoder('latin1').decode(body));
    req.reply({ Key: 'contributor-pictures/x', Id: 'x' });
  }).as('addPicture');
  cy.intercept('GET', '**/storage/v1/object/contributor-pictures/**', (req) => {
    if (!String(req.headers.authorization).startsWith('Bearer ')) {
      req.reply({ statusCode: 400, body: { statusCode: '404', error: 'not_found' } });
      return;
    }
    req.reply({
      fixture: '../../public/images/sample/turbines.webp,null',
      headers: { 'content-type': 'image/webp', 'access-control-allow-origin': '*' },
    });
  }).as('openPicture');

  return cy.wrap(stub, { log: false });
});

/** Signs in with the form that is on the page. */
const signIn = ({ email, password }: { email: string; password: string }) => {
  cy.get('[data-testid="sign-in-email"]').type(email);
  cy.get('[data-testid="sign-in-password"]').type(password, { log: false });
  cy.get('[data-testid="sign-in-submit"]').click();
};
Cypress.Commands.add('signInAsEditor', () => signIn(EDITOR));
Cypress.Commands.add('signInAsContributor', () => signIn(CONTRIBUTOR));

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Stands in for Supabase's sign-in, editorial functions and file storage. */
      stubEditorial(): Chainable<EditorialStub>;
      signInAsEditor(): Chainable<void>;
      signInAsContributor(): Chainable<void>;
    }
  }
}
