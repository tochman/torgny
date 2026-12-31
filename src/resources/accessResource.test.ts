import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialContributor } from '../test/editorialFactories';

const rpc = vi.fn();
const invoke = vi.fn();
vi.mock('./editorialClient', () => ({
  getEditorialClient: () => ({ rpc, functions: { invoke } }),
}));
const resource = await import('./accessResource');

const SECRETS = ['sam@example.org', 'Sam Dahl', 'ett hemligt lösenord', 'hemlig-kod'];
const invitation = {
  id: 'c-1',
  name: 'Sam Dahl',
  email: 'sam@example.org',
  language: 'sv',
} as const;
const said = (data: unknown) => ({ data, error: null, response: { status: 200 } });
const answer = (data: unknown) => ({ data, error: null, status: 200 });

describe('invitations, links and what waits', () => {
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetAllMocks();
    logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    const text = JSON.stringify(logged.mock.calls);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    logged.mockRestore();
    vi.useRealTimers();
  });

  it('invites, and sends a new link', async () => {
    invoke.mockResolvedValue(said({ outcome: 'sent' }));
    expect(await resource.inviteContributor(invitation)).toEqual({
      ok: true,
      data: { outcome: 'sent' },
    });
    expect(invoke).toHaveBeenCalledWith('access', { body: { action: 'invite', ...invitation } });
    await resource.resendInvitation('c-1');
    expect(invoke).toHaveBeenLastCalledWith('access', {
      body: { action: 'resend', contributor_id: 'c-1' },
    });
  });

  it('says who has an address that is known', async () => {
    invoke.mockResolvedValue(
      said({
        outcome: 'was_removed',
        contributor_id: 'c-2',
        name: 'Eva Lund',
        since: '2026-11-14T10:00:00Z',
      }),
    );
    expect(await resource.inviteContributor(invitation)).toEqual({
      ok: true,
      data: { outcome: 'was_removed', name: 'Eva Lund', since: '2026-11-14T10:00:00Z' },
    });
  });

  it('asks about a link and uses it', async () => {
    invoke.mockResolvedValueOnce(said({ outcome: 'invitation' }));
    expect(await resource.openLink('hemlig-kod')).toEqual({ ok: true, data: 'invitation' });
    invoke.mockResolvedValueOnce(said({ outcome: 'password' }));
    expect(await resource.openLink('hemlig-kod')).toEqual({ ok: true, data: 'password' });
    invoke.mockResolvedValueOnce(said({ outcome: 'done', email: 'sam@example.org' }));
    expect(await resource.choosePassword('hemlig-kod', 'ett hemligt lösenord')).toEqual({
      ok: true,
      data: { outcome: 'done', email: 'sam@example.org' },
    });
    invoke.mockResolvedValueOnce(said({ outcome: 'password_refused', reason: 'too_common' }));
    expect(await resource.choosePassword('hemlig-kod', 'ett hemligt lösenord')).toEqual({
      ok: true,
      data: { outcome: 'password_refused', reason: 'too_common' },
    });
  });

  it('asks for a new password, and gets the same answer for every address (entry BR3.1)', async () => {
    invoke.mockResolvedValueOnce(said({ outcome: 'received' }));
    expect(await resource.askForPassword(' sam@example.org ', 'en')).toEqual({
      ok: true,
      data: 'received',
    });
    expect(invoke).toHaveBeenCalledWith('access', {
      body: { action: 'forgot', email: 'sam@example.org', language: 'en' },
    });
    invoke.mockResolvedValueOnce(said({ outcome: 'no_access' }));
    expect(await resource.askForPassword('sam@example.org', 'sv')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it.each([
    [{ status: 401 }, 'session_ended'],
    [{ status: 403 }, 'no_access'],
    [{ status: 500 }, 'network'],
    [undefined, 'network'],
  ])('gives a named error for the response %j', async (response, error) => {
    invoke.mockResolvedValue({ data: null, error: new Error(SECRETS.join(' ')), response });
    expect(await resource.inviteContributor(invitation)).toEqual({ ok: false, error });
  });

  it('does not take an unknown answer for a good one', async () => {
    invoke.mockResolvedValue(said({ outcome: 'something new' }));
    expect(await resource.openLink('hemlig-kod')).toEqual({ ok: false, error: 'invalid_data' });
    expect(await resource.choosePassword('hemlig-kod', 'ett hemligt lösenord')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('stops waiting after 15 seconds (NFR7.1)', async () => {
    vi.useFakeTimers();
    invoke.mockReturnValue(new Promise(() => undefined));
    const choosing = resource.choosePassword('hemlig-kod', 'ett hemligt lösenord');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await choosing).toEqual({ ok: false, error: 'network' });
  });

  it('lists who has access', async () => {
    const row = {
      contributor_id: 'c-1',
      name: 'Sam Dahl',
      email: 'sam@example.org',
      language: 'sv',
      state: 'invited',
      since: '2026-12-30T10:00:00Z',
      was_sent: false,
      may_change_profile: true,
    };
    rpc.mockResolvedValue(answer([row]));
    expect(await resource.listAccess()).toEqual({
      ok: true,
      data: [
        {
          contributorId: 'c-1',
          name: 'Sam Dahl',
          email: 'sam@example.org',
          state: 'invited',
          since: '2026-12-30T10:00:00Z',
          wasSent: false,
          mayChangeProfile: true,
        },
      ],
    });
    rpc.mockResolvedValue(answer([{ ...row, state: 'unknown' }]));
    expect(await resource.listAccess()).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('says which profile somebody has, and whether it can be exchanged (pictures BR7.2)', async () => {
    const row = { name: 'Sam Dahl', email: 'sam@example.org', state: 'active', since: 'x' };
    rpc.mockResolvedValue(
      answer([
        {
          ...row,
          contributor_id: 'c-1',
          was_sent: true,
          profile_id: 'p-1',
          may_change_profile: false,
        },
      ]),
    );
    expect(await resource.listAccess()).toMatchObject({
      data: [{ profileId: 'p-1', mayChangeProfile: false }],
    });
  });

  it('gets what waits, and what is special about it (decisions BR1.6)', async () => {
    const text = {
      id: 't-1',
      contributor_name: 'Karin Holm',
      headline: 'En rubrik',
      language: 'sv',
      submitted_at: '2026-12-30T10:00:00Z',
      submitted_before: true,
      profile_missing: false,
    };
    rpc.mockResolvedValueOnce(answer({ count: 1, texts: [text] }));
    expect(await resource.listWaiting()).toMatchObject({
      ok: true,
      data: {
        count: 1,
        texts: [{ contributorName: 'Karin Holm', submittedBefore: true, profileMissing: false }],
      },
    });
  });

  it('gets what has left the list, and continues after the last one (decisions BR3.3)', async () => {
    const text = {
      id: 't-1',
      record_id: 7,
      contributor_name: 'Karin Holm',
      headline: 'En rubrik',
      kind: 'returned',
      at: '2026-12-30T10:00:00.123456+00:00',
    };
    rpc.mockResolvedValue(answer({ texts: [text], more: true }));
    const page = await resource.listPastSubmissions();
    expect(page).toMatchObject({
      ok: true,
      data: { more: true, texts: [{ id: 't-1', recordId: 7, kind: 'returned' }] },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_past_submissions', {
      p_before_at: null,
      p_before_id: null,
    });
    await resource.listPastSubmissions(page.ok ? page.data.texts[0] : undefined);
    // Every decimal of the time, or the same text would come again.
    expect(rpc).toHaveBeenLastCalledWith('editorial_past_submissions', {
      p_before_at: '2026-12-30T10:00:00.123456+00:00',
      p_before_id: 7,
    });
    rpc.mockResolvedValue(answer({ texts: [{ ...text, kind: 'accepted' }], more: false }));
    expect(await resource.listPastSubmissions()).toEqual({ ok: false, error: 'invalid_data' });
  });

  const record = {
    id: 7,
    kind: 'returned',
    at: '2026-12-30T10:00:00Z',
    by: 'Anna',
    own: false,
    comment: 'Skriv om början.',
    publish_at: null,
  };

  it('gets what was decided about a text, and says when there is none', async () => {
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'done',
        headline: 'Därför behövs byn',
        contributor_name: 'Nils Prov',
        state: 'returned',
        contributor_state: 'returned',
        records: [record],
      }),
    );
    expect(await resource.getRecords('t-1')).toEqual({
      ok: true,
      data: {
        headline: 'Därför behövs byn',
        contributorName: 'Nils Prov',
        contributorState: 'returned',
        records: [
          {
            id: 7,
            kind: 'returned',
            at: '2026-12-30T10:00:00Z',
            by: 'Anna',
            own: false,
            comment: 'Skriv om början.',
          },
        ],
      },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.getRecords('t-1')).toEqual({ ok: true, data: null });
  });

  it('returns and declines with a comment, and says what was done instead (decisions BR1.3)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'done' }));
    expect(await resource.decideOnText('return', 't-1', 2, 'Skriv om.')).toEqual({
      ok: true,
      data: { outcome: 'done' },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_return', {
      p_id: 't-1',
      p_revision: 2,
      p_comment: 'Skriv om.',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'state_changed', record }));
    expect(await resource.decideOnText('decline', 't-1', 2, 'Nej.')).toMatchObject({
      data: { outcome: 'state_changed', record: { kind: 'returned', by: 'Anna' } },
    });
    expect(rpc.mock.lastCall?.[0]).toBe('editorial_decline');
    rpc.mockResolvedValueOnce(answer({ outcome: 'problems', problems: [] }));
    expect(await resource.decideOnText('decline', 't-1', 2, 'Nej.')).toEqual({
      ok: false,
      error: 'invalid_data',
    });
  });

  it('connects a profile, and writes a new one (decisions BR4.2, BR4.4)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'profile_taken' }));
    expect(await resource.connectProfile('c-1', 'p-1')).toEqual({
      ok: true,
      data: 'profile_taken',
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_connect_profile', {
      p_contributor: 'c-1',
      p_profile: 'p-1',
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'has_texts' }));
    const content = { ...makeEditorialContributor(), name: 'Sam Dahl' };
    expect(
      await resource.saveProfile('c-1', { id: 'p-2', updatedAt: null, slug: 'sam-dahl', content }),
    ).toEqual({ ok: true, data: { outcome: 'has_texts' } });
    expect(rpc).toHaveBeenLastCalledWith('editorial_save_profile', {
      p_contributor: 'c-1',
      p_id: 'p-2',
      p_updated_at: null,
      p_profile: expect.objectContaining({ slug: 'sam-dahl', name: 'Sam Dahl' }) as unknown,
    });
  });
});
