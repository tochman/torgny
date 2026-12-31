import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_TEXT, sameText } from '../editorial/contributorModel';
import { makeTextRow } from '../test/editorialFactories';

const rpc = vi.fn();
vi.mock('./editorialClient', () => ({ getEditorialClient: () => ({ rpc }) }));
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
        { id: 't-1', state: 'draft', savedAt: makeTextRow().saved_at, headline: '', language: '' },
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
        problems: [{ field: 'body', reason: 'missing', detail: null }],
      }),
    );
    expect(await resource.submitOwnText('c-1', 't-1', 2)).toMatchObject({
      data: { problems: [{ field: 'body', reason: 'write' }] },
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
});
