import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
        },
      ],
    });
    rpc.mockResolvedValue(answer([{ ...row, state: 'unknown' }]));
    expect(await resource.listAccess()).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('gets what waits, and one text to read', async () => {
    const text = {
      id: 't-1',
      contributor_name: 'Karin Holm',
      headline: 'En rubrik',
      language: 'sv',
      submitted_at: '2026-12-30T10:00:00Z',
    };
    rpc.mockResolvedValueOnce(answer({ count: 1, texts: [text] }));
    expect(await resource.listWaiting()).toMatchObject({
      ok: true,
      data: { count: 1, texts: [{ id: 't-1', contributorName: 'Karin Holm' }] },
    });
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'done',
        text: {
          ...text,
          standfirst: 'Kort.',
          body: 'Text.',
          suggested_format: null,
          suggested_section: 'eu',
        },
      }),
    );
    expect(await resource.getSubmission('t-1')).toMatchObject({
      ok: true,
      data: { headline: 'En rubrik', suggestedFormat: '', suggestedSection: 'eu' },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_submission', { p_id: 't-1' });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.getSubmission('t-1')).toEqual({ ok: true, data: null });
  });
});
