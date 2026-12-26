// The whole way of an analysis against a real local Supabase: a signed notification from a fake
// source, the function's own logic, the real database, and what an editor then sees (US-0710 AC9).
// Run by `npm run test:integration` after `supabase start`, in the "Database tests" job in CI.
//
// The logic runs here and not in the function's own process, so that the fake source can stand in
// for its fetch. The last test calls the real function as well, and what readers get comes from the
// real `articles` function (US-0703, US-0704).
import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { EMPTY_CONTENT } from '../../src/editorial/model';
import {
  decideOnAnalysis,
  getAnalysis,
  getDrafts,
  getEditorialArticle,
  handleWithdrawal,
  linkAnalysis,
  listAnalyses,
  listEditorialArticles,
  prepareAnalysis,
  publishArticle,
  requestDraft,
  saveArticle,
  signIn,
  signOut,
  unpublishArticle,
} from '../../src/resources/editorialResource';
import { type DraftSurroundings, handleDraftRequest } from '../functions/_shared/draftHandler';
import { createDraftRepository } from '../functions/_shared/draftRepository';
import {
  TEST_ATTITUDES,
  TEST_LINE,
  testAnalysis,
  testAnswer,
} from '../functions/_shared/draftTestData';
import { type FeedSurroundings, handleFeedRequest } from '../functions/_shared/feedHandler';
import { createFeedRepository } from '../functions/_shared/feedRepository';

/** The addresses and keys of the running local Supabase. */
function localSupabase() {
  const output = execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8' });
  const values = new Map(
    [...output.matchAll(/^(\w+)="?([^"\n]*)"?$/gm)].map(([, name, value]) => [name, value]),
  );
  const read = (...names: string[]): string => {
    const value = names.map((name) => values.get(name)).find(Boolean);
    if (!value) throw new Error(`\`supabase status\` did not give ${names.join(' or ')}`);
    return value;
  };
  return {
    url: read('API_URL'),
    publicKey: read('ANON_KEY', 'PUBLISHABLE_KEY'),
    adminKey: read('SERVICE_ROLE_KEY', 'SECRET_KEY'),
    database: read('DB_URL'),
  };
}

type Answer<T> = { ok: true; data: T } | { ok: false; error: string };
function data<T>(answer: Answer<T>): T {
  if (!answer.ok) throw new Error(`The request failed: ${answer.error}`);
  return answer.data;
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const run = randomUUID().slice(0, 8);
const SOURCE = `test-${run}`;
const FEED = `https://${SOURCE}.example.org/feed/v1`;
const SECRET = randomUUID() + randomUUID();
const ID = `2026-12-15-kedjan-${run}`;
const V1 = '1'.repeat(16);
const V2 = '2'.repeat(16);
const editor = { email: `${randomUUID()}@example.org`, password: randomUUID() };

/** The file that the fake source publishes now. */
let published: Record<string, unknown>;
const file = (version: string, changes: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  id: ID,
  version,
  status: 'published',
  type: 'committeeReports',
  publishedOn: '2026-12-15',
  changedOn: '2026-12-15',
  covers: null,
  aiGenerated: true,
  languages: {
    sv: {
      title: 'Hela kedjan',
      summary: 'Kort.',
      pageUrl: `https://${SOURCE}.example.org/a`,
      body: '## Text',
    },
    en: null,
  },
  documents: [],
  evidence: testAnalysis().evidence,
  changes: [],
  ...changes,
});

describe('from a notification to what an editor sees, with a real Supabase', () => {
  let around: FeedSurroundings;
  let functionsAddress: string;
  let draftsAround: DraftSurroundings;
  let askAsReader: (request: Record<string, unknown>) => Promise<Record<string, unknown>>;

  /** Sends a signed notification, as a source does, and waits until it has been dealt with. */
  async function notify(event: string, version: string, secret = SECRET): Promise<number> {
    const body = JSON.stringify({ event, id: published.id, version });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const mark = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
    const { response, work } = await handleFeedRequest(
      new Request('https://torgny.example.org/feed', {
        method: 'POST',
        body,
        headers: {
          'X-Feed-Source': SOURCE,
          'X-Feed-Timestamp': timestamp,
          'X-Feed-Signature': `sha256=${mark}`,
        },
      }),
      around,
    );
    await work?.();
    return response.status;
  }

  const listed = async () =>
    data(await listAnalyses()).analyses.find((analysis) => analysis.externalId === ID);

  beforeAll(async () => {
    const local = localSupabase();
    functionsAddress = `${local.url}/functions/v1`;
    vi.stubEnv('VITE_SUPABASE_URL', local.url);
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', local.publicKey);
    askAsReader = async (request) => {
      const response = await fetch(`${local.url}/functions/v1/articles`, {
        method: 'POST',
        headers: { apikey: local.publicKey, Authorization: `Bearer ${local.publicKey}` },
        body: JSON.stringify(request),
      });
      expect(response.status, JSON.stringify(request)).toBe(200);
      return (await response.json()) as Record<string, unknown>;
    };
    const admin = createClient(local.url, local.adminKey, noSession);
    const { data: made, error } = await admin.auth.admin.createUser({
      ...editor,
      email_confirm: true,
    });
    if (error) throw error;
    // A draft needs attitudes to the parties (US-0713). These are invented, see TEST_ATTITUDES.
    const statement =
      `select editorial.add_editor('${editor.email}', 'Test Editor'); ` +
      `insert into editorial.party_attitudes (version, attitudes, saved_by) ` +
      `select coalesce(max(version), 0) + 1, '${JSON.stringify(TEST_ATTITUDES)}', '${made.user.id}' from editorial.party_attitudes; ` +
      `insert into editorial.sources (id, name, feed_url, coverage_area) values ('${SOURCE}', 'Testkälla', '${FEED}', 'europa')`;
    execFileSync('psql', [local.database, '-v', 'ON_ERROR_STOP=1', '-c', statement]);

    around = {
      repository: createFeedRepository(admin),
      secret: (name) =>
        name === `FEED_SECRET_${SOURCE.toUpperCase().replace('-', '_')}` ? SECRET : undefined,
      fetch: async (address) =>
        address === `${FEED}/articles/${String(published.id)}.json`
          ? Response.json(published)
          : new Response(null, { status: 404 }),
      now: () => Date.now(),
      log: { info: () => undefined, error: (message) => console.error(message) },
    };
    draftsAround = {
      repository: createDraftRepository(admin),
      signedIn: async () => made.user.id,
      key: () => 'not-a-key',
      // Stands in for the AI service, which no test calls (drafts NFR8).
      writer: () => ({
        model: 'test-model',
        highestCost: () => 0.5,
        write: async () => ({
          ok: true,
          content: testAnswer({ claims: [{ claim: 'Värmen blev dyrare.', labels: ['F1'] }] }),
          usage: { model: 'test-model', inputTokens: 1_000, outputTokens: 500, costUsd: 0.014 },
        }),
      }),
      line: TEST_LINE,
      log: { info: () => undefined, error: (message) => console.error(message) },
    };
    data(await signIn(editor.email, editor.password));
  });

  it('stores a new analysis once, and nothing from somebody else (FR1, FR3.1, FR4.1)', async () => {
    published = file(V1);
    expect(await notify('published', V1, randomUUID())).toBe(401);
    expect(await listed()).toBeUndefined();
    expect(await notify('published', V1)).toBe(202);
    expect(await notify('published', V1)).toBe(202);
    const analysis = await listed();
    expect(analysis).toMatchObject({ sourceName: 'Testkälla', status: 'new' });
    expect(analysis?.title).toEqual({ sv: 'Hela kedjan', en: null });
  });

  it('reaches readers with its source, after a decision (review FR1, FR4, FR5)', async () => {
    const analysis = data(await getAnalysis((await listed())?.id ?? ''));
    if (!analysis) throw new Error('The analysis was not stored.');
    const id = randomUUID();
    const slug = `publicerad-${run}`;
    const prepare = async () =>
      data(await prepareAnalysis({ analysis, language: 'sv', articleId: id, slug }));
    expect(await prepare()).toMatchObject({ outcome: 'not_selected' });
    data(await decideOnAnalysis(analysis, 'selected', 'Bara för redaktionen'));
    expect(await prepare()).toMatchObject({ outcome: 'done', id });

    const draft = data(await getEditorialArticle(id));
    if (!draft) throw new Error('The article was not made.');
    const content = { ...draft.content, sections: ['politik' as const] };
    const saved = data(
      await saveArticle({ id, revision: draft.revision, content, slugProposed: false }),
    );
    if (saved.outcome !== 'saved') throw new Error(`Not saved: ${saved.outcome}`);
    expect(data(await publishArticle(id, saved.article.revision, 'publish'))).toMatchObject({
      outcome: 'done',
    });

    const read = await askAsReader({ action: 'get', slug });
    expect(read.article).toMatchObject({
      body: '## Text',
      contributor: null,
      provenance: { analysis: { source: 'Testkälla', version: V1 } },
    });
    expect(JSON.stringify(read)).not.toMatch(/Bara för redaktionen|Test Editor/);
    const inLists = expect.arrayContaining([
      expect.objectContaining({ slug, source_name: 'Testkälla', contributor: null }),
    ]);
    expect((await askAsReader({ action: 'list' })).articles).toEqual(inLists);
    expect((await askAsReader({ action: 'list', q: 'Testkälla' })).articles).toEqual(inLists);
    const { home } = await askAsReader({ action: 'home' });
    expect((home as { lead: { slug: string } | null }).lead?.slug).not.toBe(slug);
  });

  it('gives a draft that an editor publishes, marked as written with AI (drafts FR2, FR4, FR5)', async () => {
    const analysis = data(await getAnalysis((await listed())?.id ?? ''));
    if (!analysis) throw new Error('The analysis was not stored.');
    // The real function knows the editor and finds the analysis, but has no key here.
    expect(data(await requestDraft(analysis, 'sv'))).toEqual({ outcome: 'not_set_up' });

    const { response, work } = await handleDraftRequest(
      new Request('https://torgny.example.org/write-draft', {
        method: 'POST',
        headers: { Authorization: 'Bearer checked-above' },
        body: JSON.stringify({ analysisId: analysis.id, version: V1, language: 'sv' }),
      }),
      draftsAround,
    );
    expect(await response.json()).toEqual({ outcome: 'started' });
    await work?.();
    const { drafts, monthCostUsd } = data(await getDrafts(analysis.id));
    expect(drafts).toHaveLength(1);
    expect(monthCostUsd).toBeCloseTo(0.014);
    const id = drafts[0]?.articleId ?? '';

    const draft = data(await getEditorialArticle(id));
    if (!draft) throw new Error(`No article was made: ${drafts[0]?.failure}`);
    const { slug } = draft.content;
    const reader = { action: 'list', q: 'Värmen är för dyr' };
    expect((await askAsReader(reader)).articles).toEqual([]);

    const content = { ...draft.content, sections: ['politik' as const] };
    const saved = data(
      await saveArticle({ id, revision: draft.revision, content, slugProposed: false }),
    );
    if (saved.outcome !== 'saved') throw new Error(`Not saved: ${saved.outcome}`);
    expect(data(await publishArticle(id, saved.article.revision, 'publish'))).toMatchObject({
      outcome: 'done',
    });
    expect((await askAsReader({ action: 'get', slug })).article).toMatchObject({
      format: 'analysis',
      origin: 'editorial',
      provenance: {
        ai: { line_version: TEST_LINE.version },
        built_on: [{ source: 'Testkälla', version: V1 }],
      },
    });
  });

  it('leads readers between the two languages of an analysis, with its source’s area (languages FR1, FR2.1)', async () => {
    // An analysis of its own, so that the other tests keep theirs.
    const externalId = `2026-12-15-sprak-${run}`;
    const text = { summary: null, pageUrl: `https://${SOURCE}.example.org/b`, body: '## Text' };
    published = file(V1, {
      id: externalId,
      languages: { sv: { ...text, title: 'Två språk' }, en: { ...text, title: 'Two languages' } },
    });
    expect(await notify('published', V1)).toBe(202);
    const stored = data(await listAnalyses()).analyses.find(
      (item) => item.externalId === externalId,
    );
    const analysis = data(await getAnalysis(stored?.id ?? ''));
    if (!analysis) throw new Error('The analysis was not stored.');
    data(await decideOnAnalysis(analysis, 'selected', ''));

    const ids = { sv: randomUUID(), en: randomUUID() };
    const slugs = { sv: `tva-sprak-${run}`, en: `two-languages-${run}` };
    const publish = async (language: 'sv' | 'en') => {
      const id = ids[language];
      data(await prepareAnalysis({ analysis, language, articleId: id, slug: slugs[language] }));
      const draft = data(await getEditorialArticle(id));
      if (!draft) throw new Error('The article was not made.');
      const content = { ...draft.content, sections: ['politik' as const] };
      const saved = data(
        await saveArticle({ id, revision: draft.revision, content, slugProposed: false }),
      );
      if (saved.outcome !== 'saved') throw new Error(`Not saved: ${saved.outcome}`);
      expect(data(await publishArticle(id, saved.article.revision, 'publish'))).toMatchObject({
        outcome: 'done',
      });
    };
    const read = async (language: 'sv' | 'en') =>
      (await askAsReader({ action: 'get', slug: slugs[language] })).article;

    await publish('sv');
    expect(await read('sv')).toMatchObject({ coverage_area: 'europa', language_version: null });
    await publish('en');
    // Exactly these fields: readers get nothing else of the other article (languages NFR1).
    expect(await read('sv')).toHaveProperty('language_version', {
      slug: slugs.en,
      headline: 'Two languages',
      language: 'en',
    });
    expect(await read('en')).toMatchObject({ coverage_area: 'europa' });
    expect(await read('en')).toHaveProperty('language_version', {
      slug: slugs.sv,
      headline: 'Två språk',
      language: 'sv',
    });

    // And lists have the two as one, in the reader's language (US-0104 FR2.1, FR2.5).
    const inList = async (reader_language?: 'sv' | 'en') => {
      const list = { action: 'list', coverage: 'europa', section: 'politik', limit: 24 };
      const { articles, total } = await askAsReader({ ...list, reader_language });
      const both = (articles as { slug: string }[]).filter(({ slug }) =>
        Object.values(slugs).includes(slug),
      );
      return { slugs: both.map(({ slug }) => slug), total: total as number };
    };
    const everything = await inList();
    expect(everything.slugs).toHaveLength(2);
    expect(await inList('sv')).toEqual({ slugs: [slugs.sv], total: everything.total - 1 });
    expect(await inList('en')).toEqual({ slugs: [slugs.en], total: everything.total - 1 });

    // And a reading list with one of them opens the one that the reader reads (US-0106 FR3.2, FR3.4).
    const inSaved = async (asked: string[]) => {
      const { saved } = await askAsReader({ action: 'saved', slugs: asked, reader_language: 'en' });
      return (saved as { slug: string; versions: string[]; article: { slug: string } }[]).map(
        ({ slug, versions, article }) => ({ slug, versions, opens: article.slug }),
      );
    };
    expect(await inSaved([slugs.sv, `finns-inte-${run}`])).toEqual([
      { slug: slugs.sv, versions: [slugs.sv, slugs.en], opens: slugs.en },
    ]);

    const english = data(await getEditorialArticle(ids.en));
    expect(data(await unpublishArticle(ids.en, english?.revision ?? 0))).toMatchObject({
      outcome: 'done',
    });
    expect(await read('sv')).toHaveProperty('language_version', null);
    // Only the public one is left, also when both are asked for (US-0106 FR4.2, NFR2).
    expect(await inSaved([slugs.sv, slugs.en])).toEqual([
      { slug: slugs.sv, versions: [slugs.sv], opens: slugs.sv },
    ]);
  });

  it('flags a linked article when the source withdraws, until it is handled (FR3.4, FR6)', async () => {
    const analysis = await listed();
    if (!analysis) throw new Error('The analysis was not stored.');
    const article = randomUUID();
    const content = { ...EMPTY_CONTENT, headline: 'Bygger på den', slug: `kedjan-${run}` };
    data(await saveArticle({ id: article, revision: null, content, slugProposed: false }));
    data(await linkAnalysis(article, analysis.id, true));
    const isFlagged = async () =>
      data(await listEditorialArticles()).find((item) => item.id === article)?.flagged;
    expect(await isFlagged()).toBe(false);

    published = file(V2, {
      status: 'withdrawn',
      languages: { sv: null, en: null },
      changes: [{ on: '2026-12-16', kind: 'withdrawn', reason: 'Fel källa' }],
    });
    expect(await notify('withdrawn', V2)).toBe(202);
    expect(await isFlagged()).toBe(true);
    const read = data(await getAnalysis(analysis.id));
    expect(read?.status).toBe('withdrawn');
    expect(read?.articles.find((item) => item.id === article)?.flagged).toBe(true);
    expect(read?.languages.sv?.body).toBe('## Text');
    expect(read?.changes.at(-1)?.reason).toBe('Fel källa');

    data(await handleWithdrawal(article, analysis.id));
    expect(await isFlagged()).toBe(false);
    await signOut();
  });

  it.each(['feed', 'write-draft'])(
    'is refused by the function %s itself, in its own words (NFR4, NFR9, drafts NFR1)',
    async (name) => {
      const times: number[] = [];
      // The first call starts the function, and a local Supabase may have to fetch its packages then.
      for (const call of ['first', 'second']) {
        const start = performance.now();
        const response = await fetch(`${functionsAddress}/${name}`, { method: 'POST', body: '{}' });
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: 'refused' });
        times.push(performance.now() - start);
        console.info(`${name}, ${call} call: ${Math.round(times.at(-1) ?? 0)} ms`);
      }
      expect(times[1]).toBeLessThan(5_000);
    },
  );
});
