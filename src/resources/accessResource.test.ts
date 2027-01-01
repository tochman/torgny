import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeEditorialContributor,
  makeEditorialRow,
  makeWaitingChangeRow,
} from '../test/editorialFactories';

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
        must_be_invited: true,
        texts_until: '2026-12-14',
        texts_kept: false,
      }),
    );
    expect(await resource.inviteContributor(invitation)).toEqual({
      ok: true,
      data: {
        outcome: 'was_removed',
        contributorId: 'c-2',
        name: 'Eva Lund',
        since: '2026-11-14T10:00:00Z',
        mustBeInvited: true,
        textsUntil: '2026-12-14',
        textsKept: false,
      },
    });
  });

  it('asks what a removal means, and removes (leaving BR1.1, BR1.2)', async () => {
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'done',
        terms_accepted: true,
        has_profile: false,
        delete_on: '2027-01-30',
        to_take_back: 1,
        to_delete: 3,
        to_keep: 2,
        unsubmitted_changes: true,
        declined: 0,
        published: 4,
        scheduled: 5,
      }),
    );
    expect(await resource.previewRemoval('c-1')).toEqual({
      ok: true,
      data: {
        termsAccepted: true,
        hasProfile: false,
        deleteOn: '2027-01-30',
        toTakeBack: 1,
        toDelete: 3,
        toKeep: 2,
        unsubmittedChanges: true,
        declined: 0,
        published: 4,
        scheduled: 5,
      },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_removal_preview', { p_contributor: 'c-1' });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.previewRemoval('c-1')).toEqual({ ok: true, data: null });
    // A number that is missing must not be shown as none.
    rpc.mockResolvedValueOnce(answer({ outcome: 'done' }));
    expect(await resource.previewRemoval('c-1')).toEqual({ ok: false, error: 'invalid_data' });

    rpc.mockResolvedValueOnce(answer({ outcome: 'state_changed' }));
    expect(await resource.removeAccess('c-1')).toEqual({ ok: true, data: 'state_changed' });
    expect(rpc).toHaveBeenLastCalledWith('editorial_remove_access', { p_contributor: 'c-1' });
  });

  it('gives access back, and only then sends an invitation if one is needed (leaving BR2.2)', async () => {
    rpc.mockResolvedValueOnce(answer({ outcome: 'active' }));
    expect(await resource.restoreAccess('c-1')).toEqual({ ok: true, data: 'active' });
    expect(rpc).toHaveBeenLastCalledWith('editorial_restore_access', { p_contributor: 'c-1' });
    expect(invoke).not.toHaveBeenCalled();

    rpc.mockResolvedValue(answer({ outcome: 'must_be_invited' }));
    invoke.mockResolvedValueOnce(said({ outcome: 'sent' }));
    expect(await resource.restoreAccess('c-1')).toEqual({ ok: true, data: 'sent' });
    expect(invoke).toHaveBeenCalledWith('access', {
      body: { action: 'resend', contributor_id: 'c-1' },
    });
    // The person is invited again whatever happens to the e-mail.
    invoke.mockRejectedValueOnce(new Error('x'));
    expect(await resource.restoreAccess('c-1')).toEqual({ ok: true, data: 'not_sent' });
  });

  it('reads a declined text, and says when there is none (leaving BR4.3)', async () => {
    const article = makeEditorialRow({
      submission: {
        contributor_id: 'w-1',
        contributor_name: null,
        state: 'declined',
        contributor_state: 'declined',
        has_access: false,
        once_public: true,
        can_delete: true,
        submitted_at: null,
        suggested_format: null,
        suggested_section: null,
        profile_missing: false,
        changed: false,
        records: [],
      },
    });
    rpc.mockResolvedValueOnce(answer({ outcome: 'done', article }));
    expect(await resource.getDeclinedText('t-1')).toMatchObject({
      ok: true,
      // Nobody has the name any more, and the page says so.
      data: { submission: { state: 'declined', contributorName: '', canDelete: true } },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_declined_text', { p_id: 't-1' });
    rpc.mockResolvedValueOnce(answer({ outcome: 'not_found' }));
    expect(await resource.getDeclinedText('t-1')).toEqual({ ok: true, data: null });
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
      restore_until: null,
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
          restore_until: null,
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
        has_access: true,
        records: [record],
        editors_from: null,
        deleted_on: null,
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
        hasAccess: true,
        oncePublic: false,
        canDelete: false,
      },
    });
    // Somebody without access has it, and it was taken back because an invitation was not used.
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'done',
        headline: 'Därför behövs byn',
        contributor_name: 'Nils Prov',
        contributor_state: 'left',
        has_access: false,
        editors_from: '2027-01-30',
        deleted_on: null,
        revision: 6,
        once_public: true,
        can_delete: true,
        records: [{ ...record, kind: 'access_removed', by: null, comment: null }],
      }),
    );
    expect(await resource.getRecords('t-1')).toMatchObject({
      data: {
        contributorState: 'left',
        hasAccess: false,
        editorsFrom: '2027-01-30',
        revision: 6,
        oncePublic: true,
        canDelete: true,
        records: [{ kind: 'access_removed', by: undefined }],
      },
    });
    // One that was never accepted is deleted instead.
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'done',
        headline: 'Därför behövs byn',
        contributor_name: 'Nils Prov',
        contributor_state: 'left',
        editors_from: null,
        deleted_on: '2027-01-30',
        records: [],
      }),
    );
    expect(await resource.getRecords('t-1')).toMatchObject({
      data: { editorsFrom: undefined, deletedOn: '2027-01-30' },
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

  it('counts changes to published texts with the texts that wait (US-0211 FR3.1, C1)', async () => {
    const change = {
      id: 't-2',
      contributor_name: 'Nils Prov',
      headline: 'En rubrik',
      language: 'sv',
      submitted_at: '2027-01-09T13:05:00Z',
      submitted_before: false,
    };
    rpc.mockResolvedValueOnce(answer({ count: 0, texts: [], changes: [change] }));
    expect(await resource.listWaiting()).toMatchObject({
      ok: true,
      data: { count: 1, texts: [], changes: [{ id: 't-2', contributorName: 'Nils Prov' }] },
    });
  });

  it('opens a change, adjusts it and returns it (US-0211 FR3.2, FR3.3, FR3.6)', async () => {
    rpc.mockResolvedValueOnce(answer(makeWaitingChangeRow()));
    const opened = await resource.getWaitingChange('t-1');
    expect(opened).toMatchObject({
      ok: true,
      data: {
        outcome: 'waiting',
        waiting: {
          contributorName: 'Nils Prov',
          articleRevision: 7,
          hasChanges: false,
          change: { revision: 3, content: { body: 'Två bibliotek har stängt.' } },
          published: { content: { body: 'Tre bibliotek har stängt.' } },
          records: [{ kind: 'submitted', by: 'Nils Prov' }],
        },
      },
    });
    rpc.mockResolvedValueOnce(answer(makeWaitingChangeRow({ outcome: 'saved' })));
    const content = {
      headline: 'Ny',
      standfirst: '',
      body: 'Text.',
      leadImageUrl: '',
      leadImageAlt: '',
      leadImageCredit: '',
    };
    expect(await resource.adjustChange('t-1', 3, content)).toMatchObject({
      data: { outcome: 'waiting' },
    });
    // The explanation is the writer's own.
    expect(rpc).toHaveBeenLastCalledWith('editorial_save_change', {
      p_id: 't-1',
      p_revision: 3,
      p_content: {
        headline: 'Ny',
        standfirst: '',
        body: 'Text.',
        lead_image_url: '',
        lead_image_alt: '',
        lead_image_credit: '',
      },
    });
    const taken = {
      id: 2,
      kind: 'taken_back',
      at: '2027-01-09T13:20:00Z',
      by: 'Nils Prov',
      own: false,
    };
    rpc.mockResolvedValueOnce(
      answer({
        outcome: 'state_changed',
        contributor_name: 'Nils Prov',
        record: { ...taken, comment: null },
      }),
    );
    expect(await resource.returnChange('t-1', 3, 'Källa?')).toEqual({
      ok: true,
      data: { outcome: 'state_changed', contributorName: 'Nils Prov', record: taken },
    });
    expect(rpc).toHaveBeenLastCalledWith('editorial_return_change', {
      p_id: 't-1',
      p_revision: 3,
      p_comment: 'Källa?',
    });
  });

  it('publishes a change with a correction, or says that readers need none (US-0211 FR3.4)', async () => {
    const request = { id: 't-1', revision: 3, articleRevision: 7, replace: false };
    rpc.mockResolvedValue(answer({ outcome: 'done' }));
    const correction = { whatChanged: 'Två, inte tre.', why: 'Fel räknat.' };
    expect(await resource.publishChange({ ...request, correction })).toEqual({
      ok: true,
      data: { outcome: 'done' },
    });
    const args = { p_id: 't-1', p_revision: 3, p_article_revision: 7, p_replace: false };
    expect(rpc).toHaveBeenLastCalledWith('editorial_publish_change', {
      ...args,
      p_correct: true,
      p_what_changed: 'Två, inte tre.',
      p_why: 'Fel räknat.',
    });
    await resource.publishChange({ ...request, correction: null });
    expect(rpc).toHaveBeenLastCalledWith('editorial_publish_change', {
      ...args,
      p_correct: false,
      p_what_changed: null,
      p_why: null,
    });
    rpc.mockResolvedValue(answer({ outcome: 'has_changes' }));
    expect(await resource.publishChange({ ...request, correction })).toMatchObject({
      data: { outcome: 'has_changes' },
    });
  });
});
