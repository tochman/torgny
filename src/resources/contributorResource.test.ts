import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_TEXT, sameText } from '../editorial/contributorModel';
import { makeChangeRow, makeOwnChangeRow, makeTextRow } from '../test/editorialFactories';

const rpc = vi.fn();
const upload = vi.fn();
const from = vi.fn(() => ({ upload }));
vi.mock('./editorialClient', () => ({
  getEditorialClient: () => ({ rpc, storage: { from } }),
}));
const resource = await import('./contributorResource');

const SECRETS = ['hemlig-rubrik', 'karin@example.org'];
const answer = (data: unknown) => ({ data, error: null, status: 200 });
const refusal = (status: number, code = '') => ({
  data: null,
  error: { code, message: SECRETS.join(' ') },
  status,
});
const content = { ...EMPTY_TEXT, headline: 'hemlig-rubrik', body: 'Text.' };
const save = () => resource.saveOwnText({ contributorId: 'c-1', id: 't-1', revision: 2, content });

describe("a contributor's own texts", () => {
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetAllMocks();
    from.mockReturnValue({ upload });
    logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  // Whatever happened in a test, nothing that was written is in the log (writing NFR4.1).
  afterEach(() => {
    const text = JSON.stringify(logged.mock.calls);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    logged.mockRestore();
    vi.useRealTimers();
  });

  it('lists them, and a headline or language that is not written yet is empty', async () => {
    rpc.mockResolvedValue(
      answer([{ ...makeTextRow(), content: { headline: null, language: null } }]),
    );
    expect(await resource.listOwnTexts()).toEqual({
      ok: true,
      data: [
        {
          id: 't-1',
          state: 'draft',
          savedAt: makeTextRow().saved_at,
          headline: '',
          language: '',
          oncePublic: false,
          takeDownUnseen: false,
        },
      ],
    });
    expect(rpc).toHaveBeenCalledWith('contributor_texts', {});
  });

  it('reads one of them, and says when there is none', async () => {
    rpc.mockResolvedValueOnce(answer(makeTextRow()));
    expect(await resource.getOwnText('t-1')).toMatchObject({
      ok: true,
      data: { id: 't-1', revision: 1, content: { language: 'sv', suggestedFormat: 'column' } },
    });
    rpc.mockResolvedValueOnce(answer(null));
    expect(await resource.getOwnText('t-1')).toEqual({ ok: true, data: null });
  });

  it('saves, and says whom the page was opened for (NFR1.14)', async () => {
    rpc.mockResolvedValue(answer({ outcome: 'saved', text: makeTextRow({ revision: 3 }) }));
    expect(await save()).toMatchObject({
      ok: true,
      data: { outcome: 'saved', text: { revision: 3 } },
    });
    expect(rpc).toHaveBeenCalledWith('contributor_save', {
      p_contributor: 'c-1',
      p_id: 't-1',
      p_revision: 2,
      p_content: {
        language: null,
        headline: 'hemlig-rubrik',
        standfirst: '',
        body: 'Text.',
        suggested_format: null,
        suggested_section: null,
        lead_image_url: '',
        lead_image_alt: '',
        lead_image_credit: '',
      },
    });
  });

  it.each([
    [
      { outcome: 'conflict', changed_at: '2026-12-30T10:00:00Z' },
      { outcome: 'conflict', changedAt: '2026-12-30T10:00:00Z' },
    ],
    [{ outcome: 'not_found' }, { outcome: 'not_found' }],
    [{ outcome: 'terms_required' }, { outcome: 'terms_required' }],
    [
      { outcome: 'state_changed', text: makeTextRow({ state: 'waiting' }) },
      { outcome: 'state_changed', text: { state: 'waiting' } },
    ],
    [
      { outcome: 'problems', problems: [{ field: 'headline', reason: 'too_long', detail: null }] },
      { outcome: 'problems', problems: [{ field: 'headline', reason: 'too_long' }] },
    ],
  ])('says why nothing was saved: %j', async (given, expected) => {
    rpc.mockResolvedValue(answer(given));
    expect(await save()).toMatchObject({ ok: true, data: expected });
  });

  it('submits the saved revision, and says what is missing as something to do', async () => {
    rpc.mockResolvedValueOnce(
      answer({ outcome: 'submitted', text: makeTextRow({ state: 'waiting' }) }),
    );
    expect(await resource.submitOwnText('c-1', 't-1', 2)).toMatchObject({
      ok: true,
      data: { outcome: 'submitted' },
    });
    expect(rpc).toHaveBeenCalledWith('contributor_submit', {
      p_contributor: 'c-1',
      p_id: 't-1',
      p_revision: 2,
    });
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'problems',
        problems: [
          { field: 'body', reason: 'missing', detail: null },
          { field: 'lead_image_alt', reason: 'image_alt_missing', detail: null },
          { field: 'lead_image_url', reason: 'image_not_allowed', detail: null },
        ],
      }),
    );
    expect(await resource.submitOwnText('c-1', 't-1', 2)).toMatchObject({
      data: {
        problems: [
          { field: 'body', reason: 'write' },
          { field: 'lead_image_alt', reason: 'describe' },
          { field: 'lead_image_url', reason: 'image_not_allowed' },
        ],
      },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'terms_required' }));
    expect(await resource.submitOwnText('c-1', 't-1', 2)).toEqual({
      ok: true,
      data: { outcome: 'terms_required' },
    });
  });

  it('reads what happened last, and the comment (decisions BR3.2)', async () => {
    const row = makeTextRow({
      state: 'returned',
      changed_by_editor: true,
      record: { kind: 'returned', at: '2026-12-30T10:00:00Z', comment: 'Skriv om.' },
    });
    rpc.mockResolvedValueOnce(answer(row));
    const record = { kind: 'returned', at: '2026-12-30T10:00:00Z', comment: 'Skriv om.' };
    expect(await resource.getOwnText('t-1')).toMatchObject({
      data: { state: 'returned', changedByEditor: true, record },
    });
    rpc.mockResolvedValueOnce(answer([{ ...row, state: 'scheduled', publish_at: '2027-01-02' }]));
    expect(await resource.listOwnTexts()).toMatchObject({
      data: [{ state: 'scheduled', publishAt: '2027-01-02', record }],
    });
  });

  it('reads the main picture, and what follows from the state (pictures BR4.3, BR4.4)', async () => {
    const row = makeTextRow({
      state: 'published',
      once_public: true,
      article_address: '/articles/byn',
      delete_on: '2027-12-30',
    });
    Object.assign(row.content, { lead_image_url: '/bilder/t-1/a.jpg', lead_image_alt: 'En by' });
    const standing = { oncePublic: true, articleAddress: '/articles/byn', deleteOn: '2027-12-30' };
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.getOwnText('t-1')).toMatchObject({
      data: {
        ...standing,
        content: { leadImageUrl: '/bilder/t-1/a.jpg', leadImageAlt: 'En by', leadImageCredit: '' },
      },
    });
    rpc.mockResolvedValueOnce(answer([row]));
    expect(await resource.listOwnTexts()).toMatchObject({ data: [standing] });
  });

  it('reads when a text was taken down, and says that it has been opened (after BR3.6)', async () => {
    const at = '2026-12-31T10:00:00Z';
    const row = makeTextRow({
      record: { kind: 'time_cancelled', at, comment: null, publish_at: '2027-01-02T08:00:00Z' },
      taken_down_at: at,
      take_down_unseen: true,
    });
    const standing = {
      takenDownAt: at,
      takeDownUnseen: true,
      record: { kind: 'time_cancelled', publishAt: '2027-01-02T08:00:00Z' },
    };
    rpc.mockResolvedValueOnce(answer([row]));
    expect(await resource.listOwnTexts()).toMatchObject({ data: [standing] });
    rpc.mockResolvedValueOnce(answer(row));
    expect(await resource.getOwnText('t-1')).toMatchObject({ data: standing });

    rpc.mockResolvedValueOnce(answer({ outcome: 'done' }));
    expect(await resource.markOpened('c-1', 't-1')).toEqual({ ok: true, data: 'done' });
    expect(rpc).toHaveBeenLastCalledWith('contributor_opened', {
      p_contributor: 'c-1',
      p_id: 't-1',
    });
    rpc.mockResolvedValueOnce(refusal(403, '42501'));
    expect(await resource.markOpened('c-1', 't-1')).toEqual({ ok: false, error: 'no_access' });
  });

  it.each([
    [{ outcome: 'deleted' }, { outcome: 'deleted' }],
    [{ outcome: 'not_found' }, { outcome: 'not_found' }],
    [{ outcome: 'once_public' }, { outcome: 'once_public' }],
    [{ outcome: 'conflict', changed_at: '2026-12-30T10:00:00Z' }, { outcome: 'conflict' }],
    [
      { outcome: 'state_changed', text: makeTextRow({ state: 'waiting' }) },
      { outcome: 'state_changed', text: { state: 'waiting' } },
    ],
  ])('deletes a text, or says why not (pictures BR6.1): %j', async (given, expected) => {
    rpc.mockResolvedValue(answer(given));
    expect(await resource.deleteOwnText('c-1', 't-1', 2)).toMatchObject({
      ok: true,
      data: expected,
    });
    expect(rpc).toHaveBeenCalledWith('contributor_delete', {
      p_contributor: 'c-1',
      p_id: 't-1',
      p_revision: 2,
    });
  });

  describe('a picture (pictures BR1.3)', () => {
    const picture = new Blob(['x'], { type: 'image/webp' });
    const add = () => resource.addPicture('c-1', 't-1', picture);
    const refused = { data: null, error: { status: 400, statusCode: '403', message: SECRETS[0] } };

    it('is stored for its text under a random name', async () => {
      rpc.mockResolvedValue(answer({ outcome: 'ok' }));
      upload.mockResolvedValue({ data: {}, error: null });
      const result = await add();
      const [name] = upload.mock.calls[0] as [string];
      expect(name).toMatch(/^t-1\/[0-9a-f-]{36}\.webp$/);
      expect(from).toHaveBeenCalledWith('contributor-pictures');
      expect(result).toEqual({ ok: true, data: { outcome: 'stored', address: `/bilder/${name}` } });
      expect(rpc).toHaveBeenCalledWith('contributor_picture_room', {
        p_contributor: 'c-1',
        p_id: 't-1',
      });
    });

    it.each(['text_full', 'day_full', 'state_changed', 'terms_required', 'not_found'])(
      'is not sent when there is no room: %s',
      async (outcome) => {
        rpc.mockResolvedValue(answer({ outcome }));
        expect(await add()).toEqual({ ok: true, data: { outcome } });
        expect(upload).not.toHaveBeenCalled();
      },
    );

    it('finds out why the storage refused it, without ending the session', async () => {
      upload.mockResolvedValue(refused);
      rpc.mockResolvedValueOnce(answer({ outcome: 'ok' }));
      rpc.mockResolvedValueOnce(answer({ outcome: 'state_changed' }));
      expect(await add()).toEqual({ ok: true, data: { outcome: 'state_changed' } });
      rpc.mockResolvedValue(answer({ outcome: 'ok' }));
      expect(await add()).toEqual({ ok: false, error: 'invalid' });
      rpc.mockResolvedValueOnce(answer({ outcome: 'ok' }));
      rpc.mockResolvedValueOnce(refusal(401));
      expect(await add()).toEqual({ ok: false, error: 'session_ended' });
    });

    it('is given up after 15 seconds (pictures NFR7.48)', async () => {
      vi.useFakeTimers();
      rpc.mockResolvedValue(answer({ outcome: 'ok' }));
      upload.mockReturnValue(new Promise(() => undefined));
      const adding = add();
      await vi.advanceTimersByTimeAsync(15_000);
      expect(await adding).toEqual({ ok: false, error: 'network' });
    });
  });

  it('takes back a text, and says when an editor was first (decisions BR3.5)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'taken_back', text: makeTextRow() }));
    expect(await resource.takeBackText('c-1', 't-1')).toMatchObject({
      data: { outcome: 'taken_back', text: { state: 'draft' } },
    });
    expect(rpc).toHaveBeenCalledWith('contributor_take_back', {
      p_contributor: 'c-1',
      p_id: 't-1',
    });
    const declined = makeTextRow({ state: 'declined' });
    rpc.mockResolvedValueOnce(answer({ outcome: 'state_changed', text: declined }));
    expect(await resource.takeBackText('c-1', 't-1')).toMatchObject({
      data: { outcome: 'state_changed', text: { state: 'declined' } },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.takeBackText('c-1', 't-1')).toMatchObject({
      data: { outcome: 'not_found' },
    });
  });

  it.each([
    [refusal(401), 'session_ended'],
    [refusal(403, '42501'), 'no_access'],
    [refusal(500), 'network'],
    [answer({ outcome: 'something new' }), 'invalid_data'],
  ])('gives a named error, without what was written: %#', async (given, error) => {
    rpc.mockResolvedValue(given);
    expect(await save()).toEqual({ ok: false, error });
  });

  it('stops waiting after 15 seconds (NFR7.1)', async () => {
    vi.useFakeTimers();
    rpc.mockReturnValue(new Promise(() => undefined));
    const saving = save();
    await vi.advanceTimersByTimeAsync(14_999);
    const early = await Promise.race([saving, Promise.resolve('waiting')]);
    expect(early).toBe('waiting');
    await vi.advanceTimersByTimeAsync(1);
    expect(await saving).toEqual({ ok: false, error: 'network' });
  });

  it('compares texts as the database stores them', () => {
    const written = { ...content, headline: ' hemlig-rubrik ', body: 'Rad\r\nrad' };
    expect(sameText(written, { ...content, body: 'Rad\nrad' })).toBe(true);
    expect(sameText(written, content)).toBe(false);
  });

  const written = {
    headline: 'hemlig-rubrik',
    standfirst: '',
    body: 'Text.',
    leadImageUrl: '',
    leadImageAlt: '',
    leadImageCredit: '',
    explanation: 'Fel årtal.',
  };

  it('reads a change to a published text, with what readers see now (US-0211 FR1.1)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', ...makeOwnChangeRow(makeChangeRow()) }));
    expect(await resource.getOwnChange('t-1')).toMatchObject({
      ok: true,
      data: {
        outcome: 'done',
        page: {
          text: { state: 'published', change: { state: 'draft', closed: false } },
          published: { articleAddress: '/articles/byn', content: { standfirst: 'Kort om byn.' } },
          change: { revision: 1, content: { explanation: 'Jag räknade fel.', leadImageUrl: '' } },
        },
      },
    });
    rpc.mockResolvedValueOnce(
      answer({ outcome: 'done', ...makeOwnChangeRow(null, { published: null }) }),
    );
    expect(await resource.getOwnChange('t-1')).toMatchObject({
      ok: true,
      data: { page: { published: null, change: null } },
    });
  });

  it('saves, submits, takes back and deletes a change (US-0211 FR1, FR2)', async () => {
    const page = makeOwnChangeRow(makeChangeRow({ state: 'waiting' }));
    rpc.mockResolvedValueOnce(answer({ outcome: 'saved', ...page }));
    const request = { contributorId: 'c-1', id: 't-1', revision: null, content: written };
    expect(await resource.saveOwnChange(request)).toMatchObject({ data: { outcome: 'saved' } });
    expect(rpc).toHaveBeenLastCalledWith('contributor_save_change', {
      p_contributor: 'c-1',
      p_id: 't-1',
      p_revision: null,
      p_content: {
        headline: 'hemlig-rubrik',
        standfirst: '',
        body: 'Text.',
        lead_image_url: '',
        lead_image_alt: '',
        lead_image_credit: '',
        explanation: 'Fel årtal.',
      },
    });
    const args = { p_contributor: 'c-1', p_id: 't-1' };
    rpc.mockResolvedValueOnce(answer({ outcome: 'submitted', ...page }));
    expect(await resource.submitOwnChange('c-1', 't-1', 2)).toMatchObject({
      data: { outcome: 'submitted', page: { records: [{ kind: 'submitted' }] } },
    });
    expect(rpc).toHaveBeenLastCalledWith('contributor_submit_change', { ...args, p_revision: 2 });
    rpc.mockResolvedValueOnce(answer({ outcome: 'taken_back', ...page }));
    expect(await resource.takeBackChange('c-1', 't-1')).toMatchObject({
      data: { outcome: 'taken_back' },
    });
    expect(rpc).toHaveBeenLastCalledWith('contributor_take_back_change', args);
    rpc.mockResolvedValueOnce(answer({ outcome: 'deleted' }));
    expect(await resource.deleteOwnChange('c-1', 't-1', 2)).toEqual({
      ok: true,
      data: { outcome: 'deleted' },
    });
    expect(rpc).toHaveBeenLastCalledWith('contributor_delete_change', { ...args, p_revision: 2 });
  });

  it('says why a change was not submitted, and takes no unknown answer for a good one', async () => {
    const missing = { field: 'explanation', reason: 'missing', detail: null };
    for (const [given, expected] of [
      [{ outcome: 'unchanged' }, { outcome: 'unchanged' }],
      [
        { outcome: 'problems', problems: [missing] },
        { outcome: 'problems', problems: [{ field: 'explanation', reason: 'write' }] },
      ],
      [
        { outcome: 'conflict', changed_at: '2027-01-09T14:05:00Z' },
        { outcome: 'conflict', changedAt: '2027-01-09T14:05:00Z' },
      ],
    ] as const) {
      rpc.mockResolvedValueOnce(answer(given));
      expect(await resource.submitOwnChange('c-1', 't-1', 2)).toEqual({ ok: true, data: expected });
    }
    for (const given of [{ outcome: 'later' }, { outcome: 'saved' }]) {
      rpc.mockResolvedValueOnce(answer(given));
      expect(await resource.submitOwnChange('c-1', 't-1', 2)).toEqual({
        ok: false,
        error: 'invalid_data',
      });
    }
  });
});
