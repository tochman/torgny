import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEST_ATTITUDES } from '../../supabase/functions/_shared/draftTestData';
import { EMPTY_CONTENT } from '../editorial/model';
import { makeAnalysisRow, makeEditorialRow } from '../test/editorialFactories';

const rpc = vi.fn();
const auth = {
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
};
const upload = vi.fn();
const remove = vi.fn();
const download = vi.fn();
const bucket = {
  upload,
  download,
  remove,
  getPublicUrl: (name: string) => ({
    data: { publicUrl: `https://storage.example.org/images/${name}` },
  }),
};
const from = vi.fn(() => bucket);
const invoke = vi.fn();

vi.mock('./editorialClient', () => ({
  getEditorialClient: () => ({ rpc, auth, storage: { from }, functions: { invoke } }),
}));

const resource = await import('./editorialResource');

const SECRETS = ['hemlig-rubrik', 'anna@example.org', 'hemligt-lösenord'];
const answer = (data: unknown) => ({ data, error: null, status: 200 });
const refusal = (status: number, code = '') => ({
  data: null,
  error: { code, message: SECRETS.join(' '), details: SECRETS.join(' ') },
  status,
});

describe('editorialResource', () => {
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue(bucket);
    logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  // NFR8: whatever happened in a test, nothing sensitive was logged.
  afterEach(() => {
    const text = JSON.stringify(logged.mock.calls);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    logged.mockRestore();
  });

  const content = { ...EMPTY_CONTENT, headline: 'hemlig-rubrik', slug: 'hemlig-rubrik' };

  it('saves an article: what is sent, and what comes back (FR3)', async () => {
    rpc.mockResolvedValue(answer({ outcome: 'saved', article: makeEditorialRow({ revision: 4 }) }));
    const result = await resource.saveArticle({
      id: 'a-1',
      revision: 3,
      content,
      slugProposed: true,
    });

    expect(rpc).toHaveBeenCalledWith('editorial_save', {
      p_id: 'a-1',
      p_revision: 3,
      p_article: expect.objectContaining({
        headline: 'hemlig-rubrik',
        slug_proposed: true,
        language: null,
        contributor_id: null,
        sections: [],
      }),
    });
    expect(result).toMatchObject({
      ok: true,
      data: { outcome: 'saved', article: { revision: 4 } },
    });
  });

  it.each([
    [
      { outcome: 'conflict', changed_at: '2026-12-01T10:00:00Z', changed_by: 'Anna' },
      { outcome: 'conflict', changedAt: '2026-12-01T10:00:00Z', changedBy: 'Anna' },
    ],
    [
      { outcome: 'problems', problems: [{ field: 'headline', reason: 'missing', detail: null }] },
      {
        outcome: 'problems',
        problems: [{ field: 'headline', reason: 'missing', detail: undefined }],
      },
    ],
    [{ outcome: 'slug_taken' }, { outcome: 'slug_taken' }],
  ])('reads the outcome %o', async (row, expected) => {
    rpc.mockResolvedValue(answer(row));
    const result = await resource.saveArticle({
      id: 'a-1',
      revision: 3,
      content,
      slugProposed: false,
    });
    expect(result).toEqual({ ok: true, data: expected });
  });

  it('publishes, unpublishes and discards with the revision (FR7)', async () => {
    rpc.mockResolvedValue(answer({ outcome: 'time_passed' }));
    expect(await resource.publishArticle('a-1', 2, 'schedule', '2026-12-24T14:00:00Z')).toEqual({
      ok: true,
      data: { outcome: 'time_passed' },
    });
    await resource.unpublishArticle('a-1', 2);
    await resource.discardChanges('a-1', 2);
    expect(rpc.mock.calls).toEqual([
      [
        'editorial_publish',
        { p_id: 'a-1', p_revision: 2, p_action: 'schedule', p_publish_at: '2026-12-24T14:00:00Z' },
      ],
      ['editorial_unpublish', { p_id: 'a-1', p_revision: 2 }],
      ['editorial_discard', { p_id: 'a-1', p_revision: 2 }],
    ]);
  });

  it("reads a contributor's article, and what happened to it meanwhile (US-0201)", async () => {
    const record = {
      id: 3,
      kind: 'taken_back',
      at: '2026-12-30T10:00:00Z',
      by: 'Karin Holm',
      own: false,
      comment: null,
      publish_at: null,
    };
    const submission = {
      contributor_id: 'w-1',
      contributor_name: 'Karin Holm',
      state: 'waiting',
      submitted_at: '2026-12-30T09:00:00Z',
      suggested_format: 'column',
      suggested_section: null,
      profile_missing: true,
      changed: false,
      records: [{ ...record, kind: 'submitted' }],
    };
    rpc.mockResolvedValueOnce(answer(makeEditorialRow({ contributor_id: null, submission })));
    expect(await resource.getEditorialArticle('a-1')).toMatchObject({
      data: {
        submission: {
          contributorName: 'Karin Holm',
          suggestedFormat: 'column',
          suggestedSection: '',
          profileMissing: true,
          records: [{ kind: 'submitted' }],
        },
      },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'state_changed', record }));
    expect(
      await resource.saveArticle({
        id: 'a-1',
        revision: 1,
        content: EMPTY_CONTENT,
        slugProposed: false,
      }),
    ).toMatchObject({
      data: { outcome: 'state_changed', record: { kind: 'taken_back', by: 'Karin Holm' } },
    });
    rpc.mockResolvedValueOnce(
      answer({ outcome: 'conflict', changed_at: 'x', changed_by: null, record }),
    );
    expect(await resource.publishArticle('a-1', 1, 'publish')).toMatchObject({
      data: { outcome: 'conflict', record: { id: 3 } },
    });
  });

  describe("a contributor's text that is taken down (US-0201, US5.4)", () => {
    const record = {
      id: 9,
      kind: 'taken_down',
      at: '2026-12-31T10:00:00Z',
      by: 'Anna',
      own: true,
      comment: null,
      publish_at: '2026-12-30T10:00:00Z',
    };
    const submission = {
      contributor_id: 'w-1',
      contributor_name: 'Karin Holm',
      state: 'draft',
      contributor_state: 'unchanged',
      has_access: true,
      once_public: true,
      submitted_at: '2026-12-30T09:00:00Z',
      suggested_format: null,
      suggested_section: null,
      profile_missing: false,
      changed: false,
      records: [record],
    };

    it('says whether it had been public, and who has it now (after BR3.3, BR4.7)', async () => {
      const article = makeEditorialRow({ submission });
      rpc.mockResolvedValueOnce(answer({ outcome: 'done', was_public: true, article }));
      expect(await resource.unpublishArticle('a-1', 1)).toMatchObject({
        data: {
          outcome: 'done',
          wasPublic: true,
          article: {
            submission: {
              state: 'draft',
              contributorState: 'unchanged',
              hasAccess: true,
              oncePublic: true,
              records: [{ kind: 'taken_down', publishAt: '2026-12-30T10:00:00Z' }],
            },
          },
        },
      });
      rpc.mockResolvedValueOnce(answer({ outcome: 'done', was_public: false, article }));
      expect(await resource.unpublishArticle('a-1', 1)).toMatchObject({
        data: { wasPublic: false },
      });
    });

    const request = { id: 'a-1', revision: 1, content: EMPTY_CONTENT, slugProposed: false };
    it.each([
      ['save', () => resource.saveArticle(request)],
      ['publish', () => resource.publishArticle('a-1', 1, 'publish')],
      ['unpublish', () => resource.unpublishArticle('a-1', 1)],
      ['archive', () => resource.archiveArticle('a-1', 1)],
      ['restore', () => resource.restoreArticle('a-1', 1)],
      ['delete', () => resource.deleteArticle('a-1', 1)],
    ])('says that the contributor works with it: %s', async (_, send) => {
      rpc.mockResolvedValue(
        answer({ outcome: 'state_changed', record, contributor_state: 'working' }),
      );
      expect(await send()).toMatchObject({
        ok: true,
        data: {
          outcome: 'state_changed',
          contributorState: 'working',
          record: { kind: 'taken_down' },
        },
      });
      expect(remove).not.toHaveBeenCalled();
    });

    it('gives the list who has each text, and nothing for the others', async () => {
      const row = {
        id: 'a-1',
        slug: 'x',
        headline: 'x',
        language: 'sv',
        format: 'column',
        contributor_name: 'Karin Holm',
        state: 'draft',
        has_changes: false,
        published_at: null,
        changed_at: '2026-12-31T10:00:00Z',
      };
      rpc.mockResolvedValueOnce(
        answer([
          { ...row, contributor_state: 'working' },
          { ...row, contributor_state: null },
          row,
        ]),
      );
      const list = await resource.listEditorialArticles();
      expect(list.ok && list.data.map(({ contributorState }) => contributorState)).toEqual([
        'working',
        undefined,
        undefined,
      ]);
      rpc.mockResolvedValueOnce(answer([{ ...row, contributor_state: 'something' }]));
      expect(await resource.listEditorialArticles()).toEqual({ ok: false, error: 'invalid_data' });
    });
  });

  describe('archive, restore and permanent delete (US-0612)', () => {
    it('archives and restores with the revision and an optional reason, and reads the article (FR1, FR2.3)', async () => {
      rpc.mockResolvedValue(
        answer({
          outcome: 'done',
          article: makeEditorialRow({ archived: true, may_delete: true }),
        }),
      );
      expect(await resource.archiveArticle('a-1', 2, 'Inaktuell')).toMatchObject({
        ok: true,
        data: { outcome: 'done', article: { archived: true, mayDelete: true } },
      });
      await resource.restoreArticle('a-1', 3);
      expect(rpc.mock.calls).toEqual([
        ['editorial_archive', { p_id: 'a-1', p_revision: 2, p_reason: 'Inaktuell' }],
        ['editorial_restore', { p_id: 'a-1', p_revision: 3, p_reason: null }],
      ]);
    });

    it('reads an article from a database without the mark as not archived, and not deletable (NFR4)', async () => {
      rpc.mockResolvedValueOnce(answer(makeEditorialRow()));
      expect(await resource.getEditorialArticle('a-1')).toMatchObject({
        data: { archived: false, mayDelete: false },
      });
    });

    it.each([
      [{ outcome: 'already_archived' }, resource.archiveArticle],
      [{ outcome: 'not_archived' }, resource.restoreArticle],
    ])('reads the outcome %o', async (row, send) => {
      rpc.mockResolvedValue(answer(row));
      expect(await send('a-1', 2)).toEqual({ ok: true, data: row });
    });

    it('deletes, then removes the images that nothing else uses (FR4.6)', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'done', images: ['x.jpg', 'y.webp'] }));
      remove.mockResolvedValue({ data: [], error: null });
      expect(await resource.deleteArticle('a-1', 4, 'Felpublicerad')).toEqual({
        ok: true,
        data: { outcome: 'done', imagesLeft: false },
      });
      expect(rpc).toHaveBeenCalledWith('editorial_delete', {
        p_id: 'a-1',
        p_revision: 4,
        p_reason: 'Felpublicerad',
        p_contributor_state: null,
      });
      expect(from).toHaveBeenCalledWith('images');
      expect(remove).toHaveBeenCalledWith(['x.jpg', 'y.webp']);
    });

    it('says who had the text, and learns that somebody else has it now (leaving BR4.2)', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'state_changed', contributor_state: 'left' }));
      expect(await resource.deleteArticle('a-1', 4, '', 'working')).toEqual({
        ok: true,
        data: { outcome: 'state_changed', contributorState: 'left' },
      });
      expect(rpc).toHaveBeenCalledWith(
        'editorial_delete',
        expect.objectContaining({ p_contributor_state: 'working' }),
      );
      expect(remove).not.toHaveBeenCalled();
    });

    it('removes nothing when there are no images', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'done', images: [] }));
      expect(await resource.deleteArticle('a-1', 4)).toEqual({
        ok: true,
        data: { outcome: 'done', imagesLeft: false },
      });
      expect(remove).not.toHaveBeenCalled();
    });

    it('still counts the article as deleted when the images cannot be removed, and says so (NFR2)', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'done', images: ['x.jpg'] }));
      remove.mockResolvedValueOnce({ data: null, error: { status: 403, statusCode: '403' } });
      expect(await resource.deleteArticle('a-1', 4)).toEqual({
        ok: true,
        data: { outcome: 'done', imagesLeft: true },
      });
      remove.mockRejectedValueOnce(new Error('x'));
      expect(await resource.deleteArticle('a-1', 4)).toEqual({
        ok: true,
        data: { outcome: 'done', imagesLeft: true },
      });
      expect(JSON.stringify(logged.mock.calls)).toContain(
        'image removal failed (status 403, code 403)',
      );
    });

    it('reads "not allowed" as an outcome, not as no access, and removes nothing (FR4.1)', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'not_allowed' }));
      expect(await resource.deleteArticle('a-1', 4)).toEqual({
        ok: true,
        data: { outcome: 'not_allowed' },
      });
      expect(remove).not.toHaveBeenCalled();
    });

    it('refuses a delete answer in the wrong form', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'done', images: [1] }));
      expect(await resource.deleteArticle('a-1', 4)).toEqual({ ok: false, error: 'invalid_data' });
      expect(remove).not.toHaveBeenCalled();
    });
  });

  describe('kept versions (US-0609)', () => {
    const version = (content: Record<string, unknown>, overrides = {}) => ({
      id: 7,
      action: 'changes_published',
      at: '2026-12-02T10:00:00Z',
      publish_at: '2026-12-01T10:00:00Z',
      actor: 'Anna',
      content,
      ...overrides,
    });

    it('reads every version, and a field missing from an old copy as empty (FR1.2, FR2.5)', async () => {
      const old: Record<string, unknown> = {
        ...makeEditorialRow({ headline: 'Förr', lead_image_url: '/a.webp' }),
      };
      delete old.lead_image_source_url;
      delete old.topic;
      const imported = version(old, { id: 3, action: 'imported', actor: null, publish_at: null });
      rpc.mockResolvedValue(answer([version(makeEditorialRow({ topic: 'Energi' })), imported]));
      expect(await resource.listArticleVersions('a-1')).toMatchObject({
        ok: true,
        data: [
          {
            id: 7,
            action: 'changes_published',
            at: '2026-12-02T10:00:00Z',
            publishAt: '2026-12-01T10:00:00Z',
            actor: 'Anna',
            content: { topic: 'Energi' },
          },
          {
            id: 3,
            action: 'imported',
            actor: undefined,
            content: {
              headline: 'Förr',
              topic: '',
              leadImageUrl: '/a.webp',
              leadImageSourceUrl: '',
            },
          },
        ],
      });
      expect(rpc.mock.calls).toEqual([['editorial_versions', { p_id: 'a-1' }]]);
    });

    it('says when they cannot be fetched or read, without logging any text (FR4.1, NFR5)', async () => {
      rpc.mockResolvedValueOnce(refusal(403, '42501'));
      expect(await resource.listArticleVersions('a-1')).toEqual({ ok: false, error: 'no_access' });
      const wrong = makeEditorialRow({ headline: 'hemlig-rubrik', format: 'hemlig-rubrik' });
      for (const data of [
        [version(wrong)],
        [version(makeEditorialRow(), { action: 'unpublished' })],
        [version(makeEditorialRow(), { content: null })],
        null,
      ]) {
        rpc.mockResolvedValueOnce(answer(data));
        expect(await resource.listArticleVersions('a-1')).toEqual({
          ok: false,
          error: 'invalid_data',
        });
      }
      expect(logged).toHaveBeenCalledTimes(5);
    });
  });

  it('reads when readers see that an article was first published and last updated (updates FR4.3)', async () => {
    const row = {
      first_published_at: '2026-11-20T08:00:00Z',
      changed_at: '2026-12-08T08:00:00Z',
    };
    rpc.mockResolvedValueOnce(answer([row]));
    expect(await resource.getArticleDates('a-1')).toEqual({
      ok: true,
      data: { firstPublishedAt: '2026-11-20T08:00:00Z', changedAt: '2026-12-08T08:00:00Z' },
    });
    expect(rpc.mock.calls).toEqual([['article_dates', { p_article: 'a-1' }]]);
    // Neither published again nor updated, and an article that readers cannot see.
    for (const rows of [[{ first_published_at: null, changed_at: null }], []]) {
      rpc.mockResolvedValueOnce(answer(rows));
      expect(await resource.getArticleDates('a-1')).toEqual({ ok: true, data: {} });
    }
    for (const wrong of [null, [{ ...row, changed_at: 8 }]]) {
      rpc.mockResolvedValueOnce(answer(wrong));
      expect(await resource.getArticleDates('a-1')).toEqual({ ok: false, error: 'invalid_data' });
    }
  });

  it('reads an article, a missing article and the lists', async () => {
    rpc.mockResolvedValueOnce(answer(makeEditorialRow()));
    expect(await resource.getEditorialArticle('a-1')).toMatchObject({
      ok: true,
      data: { id: 'a-1', content: { standfirst: '', language: 'sv' } },
    });
    rpc.mockResolvedValueOnce(answer(null));
    expect(await resource.getEditorialArticle('a-2')).toEqual({ ok: true, data: null });
    rpc.mockResolvedValue(answer([]));
    expect(await resource.listEditorialArticles()).toEqual({ ok: true, data: [] });
    expect(await resource.listEditorialContributors()).toEqual({ ok: true, data: [] });
  });

  it('reads which analysis an article publishes, and that its sources have changed (review FR4.3, FR6.2)', async () => {
    rpc.mockResolvedValueOnce(answer(makeEditorialRow()));
    expect(await resource.getEditorialArticle('a-1')).toMatchObject({
      data: { analysis: undefined, provenance: undefined, sourcesChanged: false },
    });
    const row = makeEditorialRow({
      analysis: { id: 'n-1', version: 'v', source_name: 'Riksdagsmonitor' },
      provenance: {
        analysis: {
          source: 'Riksdagsmonitor',
          version: 'v',
          documents: [{ id: 'HD1', title: null, url: null, state: 'missing' }],
          finding_sources: [],
        },
      },
      sources_changed: true,
    });
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.getEditorialArticle('a-1')).toMatchObject({
      data: {
        analysis: { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' },
        provenance: { analysis: { source: 'Riksdagsmonitor' } },
        sourcesChanged: true,
      },
    });
  });

  it('reads the flag in the article list, also from a database without it (US-0710 FR6.3, NFR7)', async () => {
    const row = makeEditorialRow({ contributor_name: null, changed_at: '2026-12-01T09:00:00Z' });
    rpc.mockResolvedValue(answer([row, { ...row, flagged: true }]));
    const result = await resource.listEditorialArticles();
    expect(result.ok && result.data.map(({ flagged }) => flagged)).toEqual([false, true]);
  });

  it('reads how an article came about that the job wrote, also from a database without it (drafts FR3.5, FR4.3, NFR7)', async () => {
    const draft = {
      analysis: { id: 'n-1', source_name: 'Riksdagsmonitor', withdrawn: false },
      written_from: 'v1',
      newest_version: 'v2',
      flagged: true,
      claims: [
        {
          claim: 'hemlig-rubrik',
          supported: true,
          pointers: [
            { kind: 'document', id: 'HD1', title: null, url: 'https://x.se' },
            { kind: 'finding', statement: 'S', sources: [{ name: 'SCB', url: null }] },
          ],
        },
        { claim: 'B', supported: false, pointers: [] },
      ],
      marked_claims: 1,
      model: 'claude-opus-5-5',
      line_version: 1,
    };
    rpc.mockResolvedValueOnce(answer(makeEditorialRow()));
    expect(await resource.getEditorialArticle('a-1')).toMatchObject({ data: { draft: undefined } });
    const article = makeEditorialRow({ draft });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', article }));
    expect(await resource.reviewDraft('a-1', 'v2')).toMatchObject({
      data: {
        outcome: 'done',
        article: {
          draft: {
            analysis: { id: 'n-1', sourceName: 'Riksdagsmonitor', withdrawn: false },
            writtenFrom: 'v1',
            newestVersion: 'v2',
            flagged: true,
            markedClaims: 1,
            claims: [{ supported: true, pointers: draft.claims[0]?.pointers }, { pointers: [] }],
          },
        },
      },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_review_draft', {
      p_article: 'a-1',
      p_version: 'v2',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'new_version' }));
    expect(await resource.reviewDraft('a-1', 'v2')).toEqual({
      ok: true,
      data: { outcome: 'new_version' },
    });
    for (const [attitudes, expected] of [
      [
        { version: 3, saved_at: 'T' },
        { version: 3, savedAt: 'T' },
      ],
      [null, undefined],
    ]) {
      rpc.mockResolvedValueOnce(answer(makeEditorialRow({ draft: { ...draft, attitudes } })));
      const result = await resource.getEditorialArticle('a-1');
      expect(result.ok && result.data?.draft?.attitudes).toEqual(expected);
    }
    const wrong = { ...draft, claims: [{ ...draft.claims[0], pointers: [{ kind: 'x' }] }] };
    rpc.mockResolvedValueOnce(answer(makeEditorialRow({ draft: wrong })));
    expect(await resource.getEditorialArticle('a-1')).toEqual({ ok: false, error: 'invalid_data' });

    const row = makeEditorialRow({ contributor_name: null, changed_at: '2026-12-01T09:00:00Z' });
    rpc.mockResolvedValue(answer([row, { ...row, written_with_ai: true }]));
    const list = await resource.listEditorialArticles();
    expect(list.ok && list.data.map(({ writtenWithAi }) => writtenWithAi)).toEqual([false, true]);
  });

  it('asks for a draft, and reads how it goes and what it costs (drafts FR2, FR7.4)', async () => {
    invoke.mockResolvedValueOnce({ data: { outcome: 'started' }, error: null });
    const analysis = { id: 'n-1', version: 'v1' };
    expect(await resource.requestDraft(analysis, 'en')).toEqual({
      ok: true,
      data: { outcome: 'started' },
    });
    expect(invoke).toHaveBeenCalledWith('write-draft', {
      body: { analysisId: 'n-1', version: 'v1', language: 'en' },
    });
    const attempt = {
      language: 'sv',
      state: 'failed',
      failure: 'ai_timeout',
      requested_at: 'T',
      requested_by: 'Anna',
      article_id: null,
    };
    rpc.mockResolvedValue(answer({ drafts: [attempt], month_cost_usd: 1.5, budget_usd: 10 }));
    expect(await resource.getDrafts('n-1')).toMatchObject({
      ok: true,
      data: { drafts: [{ failure: 'ai_timeout' }], monthCostUsd: 1.5, budgetUsd: 10 },
    });
    expect(rpc).toHaveBeenCalledWith('editorial_drafts', { p_analysis: 'n-1' });
  });

  it.each([
    [{ status: 401 }, 'session_ended'],
    [{ status: 403 }, 'no_access'],
    [{ status: 500 }, 'network'],
    [undefined, 'network'],
  ])('tells why a draft could not be asked for: %o (drafts NFR1)', async (response, error) => {
    invoke.mockResolvedValueOnce({ data: null, error: new Error('hemlig-rubrik'), response });
    expect(await resource.requestDraft({ id: 'n-1', version: 'v1' }, 'sv')).toEqual({
      ok: false,
      error,
    });
  });

  it('refuses an answer about a draft that it does not know', async () => {
    invoke.mockResolvedValueOnce({ data: { outcome: 'hemlig-rubrik' }, error: null });
    expect(await resource.requestDraft({ id: 'n-1', version: 'v1' }, 'sv')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  describe('the attitudes to the parties, which are invented here (US-0713)', () => {
    const version = {
      version: 2,
      attitudes: TEST_ATTITUDES,
      saved_at: '2026-12-16T08:00:00Z',
      saved_by: 'Anna',
    };
    const overview = { may_change: true, changers: ['Anna'], versions: [version] };
    const read = {
      mayChange: true,
      changers: ['Anna'],
      versions: [
        {
          version: 2,
          attitudes: TEST_ATTITUDES,
          savedAt: '2026-12-16T08:00:00Z',
          savedBy: 'Anna',
        },
      ],
    };

    it('reads every version, and who may change them (attitudes FR1)', async () => {
      rpc.mockResolvedValue(answer(overview));
      expect(await resource.getAttitudes()).toEqual({ ok: true, data: read });
      expect(rpc).toHaveBeenCalledWith('editorial_attitudes', {});
    });

    it('saves them with the version that the editor started from (attitudes FR2)', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'saved', ...overview }));
      const choices = { ...TEST_ATTITUDES, MP: '' as const };
      expect(await resource.saveAttitudes(1, choices)).toEqual({
        ok: true,
        data: { outcome: 'saved', overview: read },
      });
      expect(rpc).toHaveBeenCalledWith('editorial_save_attitudes', {
        p_version: 1,
        p_attitudes: { ...TEST_ATTITUDES, MP: null },
      });
    });

    it.each([
      [{ outcome: 'not_allowed' }, { outcome: 'not_allowed' }],
      [
        { outcome: 'conflict', changed_at: 'T', changed_by: 'Bertil' },
        { outcome: 'conflict', changedAt: 'T', changedBy: 'Bertil' },
      ],
    ])('reads the outcome %o', async (row, data) => {
      rpc.mockResolvedValue(answer(row));
      expect(await resource.saveAttitudes(1, TEST_ATTITUDES)).toEqual({ ok: true, data });
    });

    it('refuses an answer that it does not know, without saying what it was (attitudes NFR2)', async () => {
      for (const attitudes of [
        { ...TEST_ATTITUDES, KD: 'hemlig-rubrik' },
        { S: 'neutral' },
        'hemlig-rubrik',
      ]) {
        rpc.mockResolvedValue(answer({ ...overview, versions: [{ ...version, attitudes }] }));
        expect(await resource.getAttitudes()).toEqual({ ok: false, error: 'invalid_data' });
      }
      expect(JSON.stringify(logged.mock.calls)).not.toMatch(/positive|negative|neutral/);
    });
  });

  it('reads the list of analyses, with sources and failures (US-0701 FR4)', async () => {
    const times = { failed_at: '2026-12-15T12:00:00Z' };
    rpc.mockResolvedValue(
      answer({
        sources: [
          { id: 's', name: 'S', read_at: null, ...times, failure: 'status', failure_detail: '404' },
        ],
        analyses: [makeAnalysisRow()],
        failures: [
          { source_name: 'S', external_id: 'x', reason: 'format', detail: null, ...times },
        ],
      }),
    );
    expect(await resource.listAnalyses()).toEqual({
      ok: true,
      data: {
        sources: [
          {
            id: 's',
            name: 'S',
            readAt: undefined,
            failedAt: times.failed_at,
            failure: 'status',
            failureDetail: '404',
          },
        ],
        analyses: [
          {
            id: 'n-1',
            externalId: '2026-12-15-testanalys',
            sourceName: 'Riksdagsmonitor',
            type: 'interpellations',
            title: { sv: 'Frågor om värmen', en: null },
            publishedOn: '2026-12-15',
            receivedAt: '2026-12-15T16:00:00Z',
            status: 'new',
            withdrawnAt: undefined,
            decision: undefined,
            published: false,
          },
        ],
        failures: [
          {
            sourceName: 'S',
            externalId: 'x',
            reason: 'format',
            detail: undefined,
            failedAt: times.failed_at,
          },
        ],
      },
    });
  });

  it('reads an analysis and a missing one, and refuses one in the wrong form (US-0701 FR5)', async () => {
    const finding = {
      statement: 'F',
      confidence: 'high',
      evidence: [{ source: 'imf', excerpt: null, url: null }],
    };
    const specialist = {
      role: 'R',
      summary: null,
      confidence: 'low',
      findings: [finding],
      openQuestions: ['Q'],
    };
    const change = { on: '2026-12-16', kind: 'withdrawn', reason: 'R' };
    const article = { id: 'a-1', headline: 'H', state: 'draft', flagged: true };
    const text = { title: 'T', summary: null, pageUrl: 'https://x.se', body: 'hemlig-rubrik' };
    const row = makeAnalysisRow({
      version: 'v',
      changes: [change],
      articles: [article],
      content: {
        changedOn: '2026-12-16',
        covers: null,
        languages: { sv: text, en: null },
        documents: [{ id: 'HD1', title: null, url: null }],
        evidence: { status: 'available', specialists: [specialist] },
      },
    });
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.getAnalysis('n-1')).toMatchObject({
      ok: true,
      data: {
        covers: null,
        languages: { sv: text, en: null },
        documents: [{ id: 'HD1', title: null, url: null }],
        specialists: [specialist],
        changes: [change],
        articles: [article],
      },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_analysis', { p_id: 'n-1' });
    rpc.mockResolvedValueOnce(answer(null));
    expect(await resource.getAnalysis('n-2')).toEqual({ ok: true, data: null });
    rpc.mockResolvedValueOnce(answer({ ...row, status: 'hemlig-rubrik' }));
    expect(await resource.getAnalysis('n-1')).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('reads decisions and marks, and an answer from before they existed (review FR1.4, NFR5)', async () => {
    const content = {
      changedOn: '2026-12-16',
      covers: null,
      languages: { sv: null, en: null },
      documents: [],
      evidence: { status: 'unavailable' },
    };
    const old = makeAnalysisRow({ version: 'v', changes: [], articles: [], content });
    rpc.mockResolvedValueOnce(answer(old));
    expect(await resource.getAnalysis('n-1')).toMatchObject({
      ok: true,
      data: { published: false, decisions: [], marks: [] },
    });
    const row = {
      ...old,
      decision: 'held',
      published: true,
      articles: [
        { id: 'a', headline: 'H', state: 'draft', flagged: false, language: 'sv', version: 'v' },
      ],
      decisions: [
        { version: 'v', decision: 'held', note: null, decided_by: 'Anna', decided_at: 'T' },
      ],
      marks: [{ address: 'https://x.se', marked_by: 'Anna', marked_at: 'T' }],
    };
    const data = {
      decision: 'held',
      published: true,
      articles: [{ language: 'sv', version: 'v' }],
      decisions: [{ version: 'v', decision: 'held', decidedBy: 'Anna', decidedAt: 'T' }],
      marks: [{ address: 'https://x.se', markedBy: 'Anna', markedAt: 'T' }],
    };
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', analysis: row }));
    expect(await resource.decideOnAnalysis({ id: 'n-1', version: 'v' }, 'held', '')).toMatchObject({
      ok: true,
      data: { outcome: 'done', analysis: data },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_decide', {
      p_analysis: 'n-1',
      p_version: 'v',
      p_decision: 'held',
      p_note: null,
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', analysis: row }));
    expect(await resource.markReference('n-1', 'https://x.se', true)).toMatchObject({
      ok: true,
      data: { outcome: 'done', analysis: data },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_mark_reference', {
      p_analysis: 'n-1',
      p_address: 'https://x.se',
      p_unavailable: true,
    });
  });

  it('reads why a decision or an article was refused (review FR1.3, FR4.2)', async () => {
    const analysis = { id: 'n-1', version: 'v' };
    const problems = [{ field: 'note', reason: 'missing', detail: null }];
    rpc.mockResolvedValueOnce(answer({ outcome: 'problems', problems }));
    expect(await resource.decideOnAnalysis(analysis, 'rejected', 'x')).toMatchObject({
      data: { outcome: 'problems', problems: [{ field: 'note', reason: 'missing' }] },
    });
    const request = { analysis, language: 'sv', articleId: 'a-9', slug: 's' } as const;
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_selected' }));
    expect(await resource.prepareAnalysis(request)).toEqual({
      ok: true,
      data: { outcome: 'not_selected' },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', id: 'a-9' }));
    expect(await resource.prepareAnalysis(request)).toEqual({
      ok: true,
      data: { outcome: 'done', id: 'a-9' },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_prepare_analysis', {
      p_analysis: 'n-1',
      p_version: 'v',
      p_language: 'sv',
      p_id: 'a-9',
      p_slug: 's',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'hemlig-rubrik' }));
    expect(await resource.prepareAnalysis(request)).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('reads, sets and removes the link between two language versions (US-0103 FR1, FR2)', async () => {
    const row = {
      outcome: 'done',
      translation: {
        role: 'translation',
        other: { id: 'a-2', headline: 'Värmen', language: 'sv', state: 'draft', archived: true },
        mark: 'reviewed',
        marked_by: 'Anna',
        marked_at: '2026-12-16T08:00:00Z',
        translation_changed: false,
        original_changed: true,
      },
      originals: [],
    };
    const overview = {
      link: {
        role: 'translation',
        other: { id: 'a-2', headline: 'Värmen', language: 'sv', state: 'draft', archived: true },
        mark: 'reviewed',
        markedBy: 'Anna',
        markedAt: '2026-12-16T08:00:00Z',
        translationChanged: false,
        originalChanged: true,
      },
      originals: [],
    };
    const originals = [{ id: 'a-3', headline: 'Skolan', state: 'published' }];
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.getTranslation('a-1')).toEqual({ ok: true, data: overview });
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.setTranslation('a-1', 'a-2', 'reviewed')).toEqual({
      ok: true,
      data: { outcome: 'done', overview },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', translation: null, originals }));
    expect(await resource.removeTranslation('a-1')).toEqual({
      ok: true,
      data: { outcome: 'done', overview: { link: undefined, originals } },
    });
    expect(rpc.mock.calls).toEqual([
      ['editorial_translation', { p_id: 'a-1' }],
      ['editorial_set_translation', { p_article: 'a-1', p_original: 'a-2', p_mark: 'reviewed' }],
      ['editorial_remove_translation', { p_article: 'a-1' }],
    ]);
    rpc.mockResolvedValueOnce(answer({ outcome: 'same_language' }));
    expect(await resource.setTranslation('a-1', 'a-2', 'machine')).toEqual({
      ok: true,
      data: { outcome: 'same_language' },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'hemlig-rubrik' }));
    expect(await resource.setTranslation('a-1', 'a-2', 'machine')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('reads and changes the reports and corrections (US-0607 FR2, FR3, FR5)', async () => {
    const article = { id: 'a-1', headline: 'Värmen', slug: 'varmen', deleted: false };
    const at = '2026-12-21T08:00:00Z';
    const row = {
      reports: [
        {
          id: 'r-1',
          article,
          summary: 'Fel siffra.',
          received_on: '2026-12-20',
          created_by: 'Anna',
          created_at: at,
          open: true,
          decisions: [{ outcome: 'reopened', note: null, actor: 'Erik', at }],
        },
      ],
      corrections: [
        {
          id: 'k-1',
          article,
          report_id: 'r-1',
          what_changed: 'Siffran.',
          why: 'Läsfel.',
          published_by: 'Anna',
          published_at: at,
          withdrawn_by: 'Erik',
          withdrawn_at: at,
          withdrawal_note: 'Fel igen.',
        },
        {
          id: 'k-2',
          article,
          report_id: null,
          what_changed: 'Namnet.',
          why: 'Skrivfel.',
          published_by: 'Anna',
          published_at: at,
          withdrawn_by: null,
          withdrawn_at: null,
          withdrawal_note: null,
        },
      ],
    };
    const overview = {
      reports: [
        {
          id: 'r-1',
          article,
          summary: 'Fel siffra.',
          receivedOn: '2026-12-20',
          createdBy: 'Anna',
          createdAt: at,
          open: true,
          decisions: [{ outcome: 'reopened', note: undefined, actor: 'Erik', at }],
        },
      ],
      corrections: [
        {
          id: 'k-1',
          article,
          reportId: 'r-1',
          whatChanged: 'Siffran.',
          why: 'Läsfel.',
          publishedBy: 'Anna',
          publishedAt: at,
          withdrawn: { by: 'Erik', at, note: 'Fel igen.' },
        },
        {
          id: 'k-2',
          article,
          reportId: undefined,
          whatChanged: 'Namnet.',
          why: 'Skrivfel.',
          publishedBy: 'Anna',
          publishedAt: at,
          withdrawn: undefined,
        },
      ],
    };
    rpc.mockResolvedValue(answer(row));
    expect(await resource.getCorrections('a-1')).toEqual({ ok: true, data: overview });
    expect(await resource.listCorrections()).toEqual({ ok: true, data: overview });
    rpc.mockResolvedValue(answer({ outcome: 'done', ...row }));
    const done = { ok: true, data: { outcome: 'done', overview } };
    expect(await resource.addReport('a-1', 'Fel siffra.', '2026-12-20')).toEqual(done);
    expect(await resource.decideReport('r-1', 'no_error', 'Den stämmer.')).toEqual(done);
    expect(await resource.publishCorrection('a-1', 'Siffran.', 'Läsfel.', null)).toEqual(done);
    expect(await resource.withdrawCorrection('k-1', 'Fel igen.')).toEqual(done);
    expect(rpc.mock.calls).toEqual([
      ['editorial_corrections', { p_article: 'a-1' }],
      ['editorial_corrections', {}],
      [
        'editorial_add_report',
        { p_article: 'a-1', p_summary: 'Fel siffra.', p_received_on: '2026-12-20' },
      ],
      [
        'editorial_decide_report',
        { p_report: 'r-1', p_outcome: 'no_error', p_note: 'Den stämmer.' },
      ],
      [
        'editorial_publish_correction',
        { p_article: 'a-1', p_what_changed: 'Siffran.', p_why: 'Läsfel.', p_report: null },
      ],
      ['editorial_withdraw_correction', { p_correction: 'k-1', p_note: 'Fel igen.' }],
    ]);
    rpc.mockResolvedValue(answer({ outcome: 'already_closed' }));
    expect(await resource.decideReport('r-1', 'other', 'x')).toEqual({
      ok: true,
      data: { outcome: 'already_closed' },
    });
    rpc.mockResolvedValue(answer({ outcome: 'something else' }));
    expect(await resource.decideReport('r-1', 'other', 'x')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('reads and changes whether readers can clap (US-0311 FR4.2)', async () => {
    const at = '2027-01-02T08:14:00Z';
    const on = { outcome: 'done', on: true, other_version: true };
    rpc.mockResolvedValueOnce(answer({ ...on, turned_off_by: null, turned_off_at: null }));
    expect(await resource.getClapsSetting('a-1')).toEqual({
      ok: true,
      data: { on: true, turnedOff: undefined, otherVersion: true },
    });
    rpc.mockResolvedValueOnce(
      answer({ ...on, on: false, turned_off_by: 'Eva', turned_off_at: at }),
    );
    expect(await resource.setClaps('a-1', false)).toEqual({
      ok: true,
      data: { on: false, turnedOff: { by: 'Eva', at }, otherVersion: true },
    });
    expect(rpc.mock.calls).toEqual([
      ['editorial_claps', { p_article: 'a-1' }],
      ['editorial_set_claps', { p_article: 'a-1', p_on: false }],
    ]);
    // Somebody else has archived the article meanwhile.
    rpc.mockResolvedValueOnce(answer({ outcome: 'archived' }));
    expect(await resource.setClaps('a-1', true)).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('links, removes and handles, and reads what is linked then (US-0710 FR6)', async () => {
    const linked = makeAnalysisRow({
      linked_at: '2026-12-16T08:00:00Z',
      linked_by: 'Anna',
      handled_at: null,
      handled_by: null,
      flagged: true,
    });
    rpc.mockResolvedValueOnce(answer([linked]));
    expect(await resource.listArticleAnalyses('a-1')).toMatchObject({
      ok: true,
      data: [{ id: 'n-1', linkedBy: 'Anna', handledAt: undefined, flagged: true }],
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', analyses: [linked] }));
    expect(await resource.linkAnalysis('a-1', 'n-1', true)).toMatchObject({
      ok: true,
      data: { outcome: 'done', analyses: [{ id: 'n-1' }] },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.handleWithdrawal('a-1', 'n-1')).toEqual({
      ok: true,
      data: { outcome: 'not_found' },
    });
    expect(rpc.mock.calls.slice(1)).toEqual([
      ['editorial_link_analysis', { p_article: 'a-1', p_analysis: 'n-1', p_linked: true }],
      ['editorial_handle_withdrawal', { p_article: 'a-1', p_analysis: 'n-1' }],
    ]);
    rpc.mockResolvedValueOnce(answer({ outcome: 'hemlig-rubrik' }));
    expect(await resource.linkAnalysis('a-1', 'n-1', false)).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('adds a contributor (FR8.1)', async () => {
    rpc.mockResolvedValue(answer({ outcome: 'not_found' }));
    const person = {
      name: 'N',
      role: 'R',
      language: 'sv' as const,
      bio: 'B',
      topics: [],
      portraitUrl: '',
      portraitAlt: '',
    };
    await resource.saveContributor({ id: 'c-1', updatedAt: null, slug: 'n', content: person });
    expect(rpc).toHaveBeenCalledWith('editorial_save_contributor', {
      p_id: 'c-1',
      p_updated_at: null,
      p_contributor: expect.objectContaining({ slug: 'n', name: 'N', portrait_url: null }),
    });
  });

  it.each([
    [401, 'session_ended'],
    [403, 'no_access'],
    [400, 'invalid'],
    [500, 'network'],
    [0, 'network'],
  ])('tells status %i apart as %s (FR1.6, FR1.7, FR3.7)', async (status, error) => {
    rpc.mockResolvedValue(refusal(status, '42501'));
    expect(await resource.listEditorialArticles()).toEqual({ ok: false, error });
    expect(logged).toHaveBeenCalledOnce();
  });

  it('tells a lost connection and an answer in the wrong form', async () => {
    rpc.mockRejectedValueOnce(new TypeError(SECRETS.join(' ')));
    expect(await resource.listEditorialArticles()).toEqual({ ok: false, error: 'network' });
    rpc.mockResolvedValueOnce(answer(makeEditorialRow({ headline: null, body: 'hemlig-rubrik' })));
    expect(await resource.getEditorialArticle('a-1')).toEqual({ ok: false, error: 'invalid_data' });
    rpc.mockResolvedValueOnce(answer({ outcome: 'hemlig-rubrik' }));
    expect(await resource.unpublishArticle('a-1', 1)).toEqual({ ok: false, error: 'invalid_data' });
  });

  it.each([
    [400, 'wrong'],
    [422, 'wrong'],
    [429, 'too_many'],
    [500, 'network'],
    [undefined, 'network'],
  ])('a sign-in refused with status %s is "%s" (FR1.3)', async (status, error) => {
    auth.signInWithPassword.mockResolvedValue({
      error: { status, code: 'x', message: 'anna@example.org' },
    });
    expect(await resource.signIn(' anna@example.org ', 'hemligt-lösenord')).toEqual({
      ok: false,
      error,
    });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'anna@example.org',
      password: 'hemligt-lösenord',
    });
  });

  it('signs in, reads the session and the name, and signs out on this device only (FR1)', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    expect(await resource.signIn('anna@example.org', 'x')).toEqual({ ok: true, data: null });
    auth.getSession.mockResolvedValue({ data: { session: {} } });
    expect(await resource.hasSession()).toBe(true);
    rpc.mockResolvedValue(answer('Anna'));
    expect(await resource.getEditorName()).toEqual({ ok: true, data: 'Anna' });
    auth.signOut.mockRejectedValue(new Error('anna@example.org'));
    await expect(resource.signOut()).resolves.toBeUndefined();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('tells when the session ends, until it is asked to stop (FR1.7)', () => {
    const unsubscribe = vi.fn();
    auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe } } });
    const listener = vi.fn();
    const stop = resource.onSessionEnd(listener);
    const emit = auth.onAuthStateChange.mock.calls[0]?.[0] as (event: string) => void;
    emit('TOKEN_REFRESHED');
    expect(listener).not.toHaveBeenCalled();
    emit('SIGNED_OUT');
    expect(listener).toHaveBeenCalledOnce();
    stop();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('says who is signed in: an editor, a contributor or nobody (US-0201)', async () => {
    rpc.mockResolvedValueOnce(answer({ role: 'editor', name: 'Anna' }));
    expect(await resource.whoAmI()).toEqual({ ok: true, data: { role: 'editor', name: 'Anna' } });
    expect(rpc).toHaveBeenCalledWith('tool_me', {});
    const row = {
      role: 'contributor',
      contributor_id: 'c-1',
      name: 'Karin',
      language: 'en',
      byline: {
        name: 'Karin Holm',
        slug: 'karin-holm',
        role: null,
        portrait_url: null,
        portrait_alt: null,
      },
    };
    const karin = {
      role: 'contributor',
      contributorId: 'c-1',
      name: 'Karin',
      language: 'en',
      byline: { name: 'Karin Holm', slug: 'karin-holm' },
    };
    const version = '2026-12-31';
    // entry BR1.2. No terms in the answer means that there is nothing to accept.
    for (const [terms, expected] of [
      [
        { must_accept: true, version, first: true },
        { version, first: true },
      ],
      [{ must_accept: false, version, first: false }, null],
      [undefined, null],
    ]) {
      rpc.mockResolvedValueOnce(answer({ ...row, terms }));
      expect(await resource.whoAmI()).toEqual({ ok: true, data: { ...karin, terms: expected } });
    }
    rpc.mockResolvedValueOnce(answer({ ...row, terms: { must_accept: 'yes' } }));
    expect(await resource.whoAmI()).toEqual({ ok: false, error: 'invalid_data' });
    rpc.mockResolvedValueOnce(answer({ role: 'none' }));
    expect(await resource.whoAmI()).toEqual({ ok: true, data: { role: 'none' } });
    rpc.mockResolvedValueOnce(answer({ role: 'owner', name: 'Anna' }));
    expect(await resource.whoAmI()).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('accepts the terms for the person and in the version that were shown (US-0201)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'accepted' }));
    expect(await resource.acceptTerms('c-1', '2026-12-31')).toEqual({ ok: true, data: 'accepted' });
    expect(rpc).toHaveBeenCalledWith('contributor_accept_terms', {
      p_contributor: 'c-1',
      p_version: '2026-12-31',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'newer_version' }));
    expect(await resource.acceptTerms('c-1', '2026-12-31')).toEqual({
      ok: true,
      data: 'newer_version',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'something new' }));
    expect(await resource.acceptTerms('c-1', '2026-12-31')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('tells which account is signed in, also when it changes in another tab (US-0201)', async () => {
    auth.getSession.mockResolvedValueOnce({ data: { session: { user: { id: 'u-1' } } } });
    expect(await resource.getAccount()).toBe('u-1');
    auth.getSession.mockRejectedValueOnce(new Error('anna@example.org'));
    expect(await resource.getAccount()).toBeNull();

    const unsubscribe = vi.fn();
    auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe } } });
    const listener = vi.fn();
    const stop = resource.onAccount(listener);
    const emit = auth.onAuthStateChange.mock.calls[0]?.[0] as (event: string, s: unknown) => void;
    emit('SIGNED_OUT', null);
    expect(listener).not.toHaveBeenCalled();
    emit('SIGNED_IN', { user: { id: 'u-2' } });
    expect(listener).toHaveBeenCalledWith('u-2');
    stop();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it("fetches a contributor's picture with the sign-in, by its address in the text (US-0201)", async () => {
    const file = new Blob(['x']);
    download.mockResolvedValueOnce({ data: file, error: null });
    expect(await resource.getPicture('/bilder/t-1/a.jpg')).toEqual({ ok: true, data: file });
    expect(from).toHaveBeenCalledWith('contributor-pictures');
    expect(download).toHaveBeenCalledWith('t-1/a.jpg');
    download.mockResolvedValueOnce({ data: null, error: { status: 400, statusCode: '404' } });
    expect(await resource.getPicture('/bilder/t-1/a.jpg')).toEqual({ ok: false, error: 'invalid' });
    download.mockRejectedValueOnce(new Error('x'));
    expect(await resource.getPicture('/bilder/t-1/a.jpg')).toEqual({ ok: false, error: 'network' });
  });

  it('uploads an image under a random name, never the name of the file (FR5.2)', async () => {
    upload.mockResolvedValue({ error: null });
    const file = new File(['x'], 'hemlig-rubrik.webp', { type: 'image/webp' });
    const result = await resource.uploadImage(file);
    const name = upload.mock.calls[0]?.[0] as string;
    expect(name).toMatch(/^[0-9a-f-]{36}\.webp$/);
    expect(result).toEqual({ ok: true, data: `https://storage.example.org/images/${name}` });
  });

  it.each([
    [answer('Anna'), 'invalid'],
    [answer(null), 'no_access'],
    [refusal(401), 'session_ended'],
  ])('finds out why an upload was refused', async (me, error) => {
    upload.mockResolvedValue({ error: { status: 400, statusCode: '403' } });
    rpc.mockResolvedValue(me);
    expect(await resource.uploadImage(new Blob(['x'], { type: 'image/jpeg' }))).toEqual({
      ok: false,
      error,
    });
  });

  it('tells a lost connection during an upload', async () => {
    upload.mockResolvedValue({ error: { message: 'x' } });
    expect(await resource.uploadImage(new Blob(['x']))).toEqual({ ok: false, error: 'network' });
    upload.mockRejectedValue(new Error('x'));
    expect(await resource.uploadImage(new Blob(['x']))).toEqual({ ok: false, error: 'network' });
  });
});
