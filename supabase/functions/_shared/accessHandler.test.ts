import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type AccessSurroundings, handleAccessRequest } from './accessHandler';
import type { AccessRepository, AccountService, Reserved } from './accessRepository';

const PERSON = 'c2000000-0000-4000-8000-000000000001';
const OTHER = 'c2000000-0000-4000-8000-000000000002';
const CODE = 'K'.repeat(43);
const PASSWORD = 'ett långt lösenord';
const INVITE = {
  action: 'invite',
  id: PERSON,
  name: ' Karin Holm ',
  email: ' Karin@Example.org ',
  language: 'sv',
};
const SEND = {
  outcome: 'send',
  mail: 'link',
  name: 'Karin Holm',
  email: 'karin@example.org',
  language: 'sv',
} as const;
const RESERVED = {
  outcome: 'reserved',
  purpose: 'invitation',
  contributor_id: PERSON,
  email: 'karin@example.org',
  account: 'none',
  account_id: null,
} satisfies Reserved;
const OURS: Reserved = { ...RESERVED, account: 'ours', account_id: 'account-0' };
const FORGOT = { action: 'forgot', email: ' Karin@Example.org ', language: 'en' };

type Mocks<T> = {
  [K in keyof T]: T[K] extends (...a: infer A) => infer R
    ? ReturnType<typeof vi.fn<(...a: A) => R>>
    : never;
};
let repository: Mocks<AccessRepository>;
let accounts: Mocks<AccountService>;
let mailService: ReturnType<typeof vi.fn<typeof fetch>>;
let around: AccessSurroundings;
let logged: string[];
/** What goes on after the answer. */
let afterwards: Promise<void>[];

async function ask(
  body: unknown,
  headers: Record<string, string> = { Authorization: 'Bearer EDITOR' },
) {
  const response = await handleAccessRequest(
    new Request('https://torgny.example.org/access', {
      method: 'POST',
      headers,
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    around,
  );
  return { status: response.status, body: (await response.json()) as unknown };
}
const answers = (body: unknown) => ask(body).then((answer) => answer.body);
const mailed = (call = 0) =>
  JSON.parse(String(mailService.mock.calls[call]?.[1]?.body)) as { to: string[]; text: string };
async function fingerprintOf(code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Buffer.from(digest).toString('hex');
}

beforeEach(() => {
  logged = [];
  afterwards = [];
  repository = {
    invite: vi.fn<AccessRepository['invite']>(async () => SEND),
    resend: vi.fn<AccessRepository['resend']>(async () => SEND),
    forgot: vi.fn<AccessRepository['forgot']>(async () => ({
      outcome: 'send',
      email: 'karin@example.org',
      language: 'sv',
      id: PERSON,
    })),
    sent: vi.fn<AccessRepository['sent']>(async () => undefined),
    open: vi.fn<AccessRepository['open']>(async () => ({
      outcome: 'invitation',
      contributor_id: PERSON,
    })),
    reserve: vi.fn<AccessRepository['reserve']>(async () => RESERVED),
    finish: vi.fn<AccessRepository['finish']>(async () => ({ outcome: 'done' })),
    release: vi.fn<AccessRepository['release']>(async () => undefined),
    accountsToDelete: vi.fn<AccessRepository['accountsToDelete']>(async () => []),
    checkAccount: vi.fn<AccessRepository['checkAccount']>(async () => ({
      outcome: 'delete',
      account_id: 'account-1',
    })),
    accountDone: vi.fn<AccessRepository['accountDone']>(async () => undefined),
    status: vi.fn<AccessRepository['status']>(async () => ({
      late: false,
      uncertain_account: true,
    })),
  };
  accounts = {
    make: vi.fn<AccountService['make']>(async () => ({ outcome: 'made', id: 'account-1' })),
    setPassword: vi.fn<AccountService['setPassword']>(async () => 'done'),
    remove: vi.fn<AccountService['remove']>(async () => undefined),
  };
  mailService = vi.fn<typeof fetch>(async () => Response.json({ id: 'mail-1' }));
  around = {
    repository,
    accounts,
    signedIn: async (token) => (token === 'EDITOR' ? 'editor-1' : null),
    later: (work) => afterwards.push(work),
    key: () => 'NYCKELN',
    fetch: mailService,
    log: { info: (line) => logged.push(line), error: (line) => logged.push(`! ${line}`) },
  };
});

describe('inviting (US-0201)', () => {
  it('BR1.2, BR1.6: saves the person, sends the link and records it', async () => {
    expect(await ask(INVITE)).toEqual({ status: 200, body: { outcome: 'sent' } });
    const [editor, invitation, fingerprint] = repository.invite.mock.calls[0] ?? [];
    expect([editor, invitation]).toEqual([
      'editor-1',
      { id: PERSON, name: 'Karin Holm', email: 'karin@example.org', language: 'sv' },
    ]);
    expect(mailed().to).toEqual(['karin@example.org']);
    // Only the fingerprint of the code in the e-mail reaches the database (NFR1.7).
    const code = /losenord#kod=([A-Za-z0-9_-]{43})\n/.exec(mailed().text)?.[1] ?? '';
    expect(await fingerprintOf(code)).toBe(fingerprint);
    expect(repository.sent).toHaveBeenCalledExactlyOnceWith(fingerprint, null);
  });

  it('BR1.7: a new link has a new code', async () => {
    expect(await answers({ action: 'resend', contributor_id: PERSON })).toEqual({
      outcome: 'sent',
    });
    await ask({ action: 'resend', contributor_id: PERSON });
    expect(repository.resend.mock.calls[0]?.slice(0, 2)).toEqual(['editor-1', PERSON]);
    expect(mailed(0).text).not.toBe(mailed(1).text);
  });

  it('BR1.1: is only for editors, and says so before anything about the fields', async () => {
    const refused = { status: 401, body: { error: 'refused' } };
    expect(await ask(INVITE, {})).toEqual(refused);
    expect(await ask(INVITE, { Authorization: 'Bearer PUBLIC-KEY' })).toEqual(refused);
    expect(await ask({ ...INVITE, name: '' }, {})).toEqual(refused);
    expect(repository.invite).not.toHaveBeenCalled();
    repository.invite.mockResolvedValue({ outcome: 'refused' });
    expect(await ask(INVITE)).toEqual({ status: 403, body: { error: 'refused' } });
    expect(mailService).not.toHaveBeenCalled();
  });

  it.each([
    ['an id that is not one', { ...INVITE, id: '1' }],
    ['no name', { ...INVITE, name: ' ' }],
    ['a name on two lines', { ...INVITE, name: 'Karin\nBcc: x@example.org' }],
    ['a name that is too long', { ...INVITE, name: 'å'.repeat(201) }],
    ['no address', { ...INVITE, email: '' }],
    ['an address that is not one', { ...INVITE, email: 'karin' }],
    ['another language', { ...INVITE, language: 'de' }],
    ['sending again to nobody', { action: 'resend' }],
    ['an unknown action', { action: 'read' }],
    ['a link that is not text', { action: 'open', code: 1 }],
    ['no password', { action: 'use', code: CODE }],
    ['something else than JSON', 'x'],
    ['more than 4 KB', { ...INVITE, more: 'x'.repeat(4_096) }],
  ])('BR1.2: is refused with %s', async (_name, body) => {
    expect(await ask(body)).toEqual({ status: 400, body: { error: 'invalid' } });
    expect(repository.invite).not.toHaveBeenCalled();
  });

  it('BR1.3 to BR1.8: passes on why nothing was sent', async () => {
    const known = { contributor_id: OTHER, name: 'Karin H', since: '2026-12-02T10:00:00+00:00' };
    for (const answer of [
      { outcome: 'already_invited', ...known },
      { outcome: 'already_active', ...known },
      { outcome: 'was_removed', ...known },
      { outcome: 'is_editor' },
      { outcome: 'limit' },
      { outcome: 'busy' },
      { outcome: 'sent' },
    ] as const) {
      repository.invite.mockResolvedValue(answer);
      expect(await ask(INVITE)).toEqual({ status: 200, body: answer });
    }
    repository.resend.mockResolvedValue({ outcome: 'state_changed' });
    expect(await answers({ action: 'resend', contributor_id: PERSON })).toEqual({
      outcome: 'state_changed',
    });
    repository.invite.mockResolvedValue({ outcome: 'invalid' });
    expect((await ask(INVITE)).status).toBe(400);
    expect(mailService).not.toHaveBeenCalled();
  });

  it('BR1.6, BR7.2: says when the e-mail was not taken, and records why', async () => {
    mailService.mockResolvedValue(new Response(null, { status: 429 }));
    expect(await answers(INVITE)).toEqual({ outcome: 'not_sent' });
    expect(repository.sent.mock.lastCall?.[1]).toBe('http_429');
    around.key = () => undefined;
    expect(await answers(INVITE)).toEqual({ outcome: 'not_sent' });
    expect(repository.sent.mock.lastCall?.[1]).toBe('no_key');
  });

  it('entry BR2.2, BR2.4: asks somebody who has a password to sign in, and tells nobody', async () => {
    await ask(INVITE);
    repository.invite.mockResolvedValue({ ...SEND, mail: 'sign_in' });
    expect(await ask(INVITE)).toEqual({ status: 200, body: { outcome: 'sent' } });
    expect(mailed(1).text).not.toContain('#kod=');
    // Recorded and logged as every other invitation.
    expect(repository.sent).toHaveBeenCalledTimes(2);
    const [link, signIn] = logged.map((line) => line.replace(/ms=\d+$/, ''));
    expect(signIn).toBe(link);
  });

  it('is sent also when the result could not be recorded', async () => {
    repository.sent.mockRejectedValue(new Error('database error 57014'));
    expect(await answers(INVITE)).toEqual({ outcome: 'sent' });
  });

  it('NFR7.1: the sign-in and the e-mail share ten seconds', async () => {
    vi.useFakeTimers();
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    around.signedIn = async () => {
      vi.advanceTimersByTime(7_000);
      return 'editor-1';
    };
    await ask(INVITE);
    around.signedIn = async () => {
      vi.advanceTimersByTime(12_000);
      return 'editor-1';
    };
    await ask(INVITE);
    expect(timeout.mock.calls).toEqual([[3_000], [0]]);
    timeout.mockRestore();
    vi.useRealTimers();
  });
});

describe('choosing a password (US-0201)', () => {
  const USE = { action: 'use', code: CODE, password: PASSWORD };

  it('BR2.1, BR2.2: a link is opened without using it up, and never says why it does not work', async () => {
    expect(await ask({ action: 'open', code: CODE }, {})).toEqual({
      status: 200,
      body: { outcome: 'invitation' },
    });
    expect(repository.open).toHaveBeenCalledExactlyOnceWith(await fingerprintOf(CODE));
    repository.open.mockResolvedValue({ outcome: 'invalid', reason: 'used' });
    expect(await answers({ action: 'open', code: CODE })).toEqual({ outcome: 'invalid' });
    expect(await answers({ action: 'open', code: 'halva' })).toEqual({ outcome: 'invalid' });
    expect(repository.reserve).not.toHaveBeenCalled();
  });

  it('BR2.6, BR2.8: makes an account and gives access with one mark for the whole call', async () => {
    expect(await ask(USE, {})).toEqual({
      status: 200,
      body: { outcome: 'done', email: 'karin@example.org' },
    });
    const fingerprint = await fingerprintOf(CODE);
    const mark = repository.reserve.mock.calls[0]?.[1];
    expect(mark).toMatch(/^[0-9a-f-]{36}$/);
    expect(repository.reserve).toHaveBeenCalledExactlyOnceWith(fingerprint, mark);
    expect(accounts.make).toHaveBeenCalledExactlyOnceWith('karin@example.org', PASSWORD, PERSON);
    expect(repository.finish).toHaveBeenCalledExactlyOnceWith(fingerprint, mark, 'account-1');
    expect(repository.release).not.toHaveBeenCalled();
    expect(accounts.setPassword).not.toHaveBeenCalled();
  });

  it('BR2.3: refuses a password that is too short or too long, before the link is touched', async () => {
    const refused = (reason: string) => ({ outcome: 'password_refused', reason });
    expect(await answers({ ...USE, password: 'x'.repeat(11) })).toEqual(refused('too_short'));
    // 37 characters, but 74 bytes.
    expect(await answers({ ...USE, password: 'åäö'.repeat(12) + 'å' })).toEqual(
      refused('too_long'),
    );
    expect(repository.reserve).not.toHaveBeenCalled();
    expect(await answers({ ...USE, password: 'åäö'.repeat(12) })).toMatchObject({
      outcome: 'done',
    });
  });

  it('BR2.3: refuses a password that is too common, and the link works again at once', async () => {
    const refused = { outcome: 'password_refused', reason: 'too_common' };
    accounts.make.mockResolvedValue({ outcome: 'refused' });
    expect(await answers(USE)).toEqual(refused);
    repository.reserve.mockResolvedValue(OURS);
    accounts.setPassword.mockResolvedValue('refused');
    expect(await answers(USE)).toEqual(refused);
    expect(repository.release.mock.calls).toEqual(repository.reserve.mock.calls);
    expect(repository.finish).not.toHaveBeenCalled();
  });

  it('BR2.4: waits for another call, and refuses a link that does not work', async () => {
    repository.reserve.mockResolvedValue({ outcome: 'busy', contributor_id: PERSON });
    expect(await answers(USE)).toEqual({ outcome: 'busy' });
    repository.reserve.mockResolvedValue({ outcome: 'invalid', reason: 'old' });
    expect(await answers(USE)).toEqual({ outcome: 'invalid' });
    expect(await answers({ ...USE, code: 'halva' })).toEqual({ outcome: 'invalid' });
    expect(accounts.make).not.toHaveBeenCalled();
  });

  it('BR2.5: never touches an account that somebody already has', async () => {
    repository.reserve.mockResolvedValue({ ...RESERVED, account: 'other' });
    expect(await answers(USE)).toEqual({ outcome: 'account_exists' });
    expect(repository.release).toHaveBeenCalledOnce();
    for (const change of [
      accounts.make,
      accounts.setPassword,
      accounts.remove,
      repository.finish,
    ]) {
      expect(change).not.toHaveBeenCalled();
    }
  });

  it('BR2.7: finishes what an earlier try began, also when it was not seen at first', async () => {
    repository.reserve.mockResolvedValue(OURS);
    expect(await answers(USE)).toMatchObject({ outcome: 'done' });
    expect(accounts.make).not.toHaveBeenCalled();
    expect(accounts.setPassword).toHaveBeenLastCalledWith('account-0', PASSWORD);

    repository.reserve.mockReset().mockResolvedValueOnce(RESERVED).mockResolvedValueOnce(OURS);
    accounts.make.mockResolvedValue({ outcome: 'exists' });
    expect(await answers(USE)).toMatchObject({ outcome: 'done' });
    expect(repository.finish.mock.lastCall?.[2]).toBe('account-0');
    // Both looks are by the same call.
    expect(repository.reserve.mock.calls[0]).toEqual(repository.reserve.mock.calls[1]);

    repository.reserve
      .mockResolvedValueOnce(RESERVED)
      .mockResolvedValueOnce({ ...RESERVED, account: 'other' });
    expect(await answers(USE)).toEqual({ outcome: 'account_exists' });
  });

  it('BR2.8, NFR1.12: deletes the account only when the database says that it may', async () => {
    repository.finish.mockResolvedValue({
      outcome: 'invalid',
      reason: 'stopped',
      may_delete: false,
    });
    expect(await answers(USE)).toEqual({ outcome: 'invalid' });
    expect(accounts.remove).not.toHaveBeenCalled();
    repository.finish.mockResolvedValue({
      outcome: 'invalid',
      reason: 'stopped',
      may_delete: true,
    });
    expect(await answers(USE)).toEqual({ outcome: 'invalid' });
    expect(accounts.remove).toHaveBeenCalledExactlyOnceWith('account-1');
  });

  it.each<[string, () => void]>([
    [
      'the database, before',
      () => repository.reserve.mockRejectedValue(new Error('database error 57014')),
    ],
    ['the account service', () => accounts.make.mockRejectedValue(new Error('account error 503'))],
    [
      'the database, after',
      () => repository.finish.mockRejectedValue(new Error('database error 57014')),
    ],
  ])('W3: an interruption leaves the link to be used again: %s', async (_name, breakIt) => {
    breakIt();
    expect(await ask(USE)).toEqual({ status: 500, body: { error: 'internal' } });
    expect(repository.release).toHaveBeenCalledOnce();
    expect(accounts.remove).not.toHaveBeenCalled();
  });

  it('answers also when the link could not be let go of', async () => {
    repository.release.mockRejectedValue(new Error('database error 57014'));
    accounts.make.mockResolvedValue({ outcome: 'refused' });
    expect(await answers(USE)).toMatchObject({ outcome: 'password_refused' });
  });
});

describe('a forgotten password (US-0201)', () => {
  const lines = () => logged.map((line) => line.replace(/ms=\d+$/, 'ms=0'));

  it('BR3.1: answers before anything has been looked up', async () => {
    let answer = (_: { outcome: 'no_access' }) => {};
    repository.forgot.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    expect(await ask(FORGOT, {})).toEqual({ status: 200, body: { outcome: 'received' } });
    expect(lines()).toEqual(['forgot received ms=0']);
    answer({ outcome: 'no_access' });
    await Promise.all(afterwards);
    expect(lines()).toEqual(['forgot received ms=0', 'forgot no_access ms=0']);
    expect(mailService).not.toHaveBeenCalled();
  });

  it('BR3.2, BR3.7: sends a link to the address of the account, in the language of the person', async () => {
    await ask(FORGOT, {});
    await Promise.all(afterwards);
    const [email, language, fingerprint] = repository.forgot.mock.calls[0] ?? [];
    expect([email, language]).toEqual(['Karin@Example.org', 'en']);
    expect(mailed()).toMatchObject({
      to: ['karin@example.org'],
      subject: 'Välj ett nytt lösenord',
    });
    const code = /losenord#kod=([A-Za-z0-9_-]{43})\n/.exec(mailed().text)?.[1] ?? '';
    expect(await fingerprintOf(code)).toBe(fingerprint);
    expect(repository.sent).toHaveBeenCalledExactlyOnceWith(fingerprint, null);
  });

  it.each([
    ['no address', { ...FORGOT, email: undefined }],
    ['an address that is not one', { ...FORGOT, email: 'karin' }],
    ['another language', { ...FORGOT, language: 'de' }],
  ])('BR3.1: is refused by its form alone: %s', async (_name, body) => {
    expect(await ask(body, {})).toEqual({ status: 400, body: { error: 'invalid' } });
    expect(afterwards).toEqual([]);
  });

  it('BR5.1, NFR7.27, NFR7.28: logs two lines, without the address, and what went wrong as errors', async () => {
    await ask(FORGOT, {});
    await Promise.all(afterwards);
    mailService.mockResolvedValue(new Response(null, { status: 429 }));
    await ask(FORGOT, {});
    await Promise.all(afterwards);
    repository.forgot.mockResolvedValue({ outcome: 'limit' });
    await ask(FORGOT, {});
    await Promise.all(afterwards);
    repository.forgot.mockRejectedValue(new Error('database error 57014'));
    await ask(FORGOT, {});
    await Promise.all(afterwards);
    expect(lines()).toEqual([
      'forgot received ms=0',
      `forgot sent id=${PERSON} ms=0`,
      'forgot received ms=0',
      `! forgot not_sent id=${PERSON} (http_429) ms=0`,
      'forgot received ms=0',
      '! forgot limit ms=0',
      'forgot received ms=0',
      '! forgot failed (database error 57014) ms=0',
    ]);
    expect(repository.sent.mock.lastCall?.[1]).toBe('http_429');
  });

  it('BR3.4: changes only the account that the link names, also an editor’s', async () => {
    repository.open.mockResolvedValue({ outcome: 'password', contributor_id: null });
    expect(await answers({ action: 'open', code: CODE })).toEqual({ outcome: 'password' });
    repository.reserve.mockResolvedValue({
      outcome: 'reserved',
      purpose: 'password',
      contributor_id: null,
      email: 'karin@example.org',
      account: 'ours',
      account_id: 'editor-1',
    });
    const use = { action: 'use', code: CODE, password: PASSWORD };
    expect(await answers(use)).toEqual({ outcome: 'done', email: 'karin@example.org' });
    expect(accounts.setPassword).toHaveBeenCalledExactlyOnceWith('editor-1', PASSWORD);
    expect(repository.finish.mock.lastCall?.[2]).toBe('editor-1');

    // The access or the address has changed meanwhile.
    repository.finish.mockResolvedValue({
      outcome: 'invalid',
      reason: 'closed',
      may_delete: false,
    });
    expect(await answers(use)).toEqual({ outcome: 'invalid' });
    expect(accounts.make).not.toHaveBeenCalled();
    expect(accounts.remove).not.toHaveBeenCalled();
    expect(logged.at(-1)).toMatch(/^use invalid \(closed\) ms=\d+$/);
  });
});

describe('the accounts of people who are erased (leaving BR3.8, BR3.11)', () => {
  const lines = () => logged.map((line) => line.replace(/ ms=\d+$/, ''));

  it('says whether something is late or uncertain, and nothing else', async () => {
    expect(await ask({ action: 'status' }, {})).toEqual({
      status: 200,
      body: { late: false, uncertain_account: true },
    });
    repository.status.mockRejectedValue(new Error('database error 42501'));
    expect((await ask({ action: 'status' })).status).toBe(500);
  });

  it('asks again directly before it deletes, and records it after', async () => {
    repository.accountsToDelete.mockResolvedValue([{ contributor_id: PERSON }]);
    expect(await ask({ action: 'clean' }, {})).toEqual({
      status: 202,
      body: { outcome: 'started' },
    });
    await Promise.all(afterwards);
    expect(accounts.remove).toHaveBeenCalledExactlyOnceWith('account-1');
    expect(repository.accountDone).toHaveBeenCalledExactlyOnceWith(PERSON);
    const order = [repository.checkAccount, accounts.remove, repository.accountDone].map(
      (call) => call.mock.invocationCallOrder[0] ?? 0,
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(lines()).toEqual(['clean started', `clean deleted contributor=${PERSON}`]);
  });

  it.each(['keep', 'uncertain'] as const)(
    'deletes nothing when the second answer is "%s"',
    async (outcome) => {
      repository.accountsToDelete.mockResolvedValue([{ contributor_id: PERSON }]);
      repository.checkAccount.mockResolvedValue({ outcome });
      await ask({ action: 'clean' });
      await Promise.all(afterwards);
      expect(accounts.remove).not.toHaveBeenCalled();
      expect(repository.accountDone).not.toHaveBeenCalled();
      expect(lines()).toContain(`clean ${outcome} contributor=${PERSON}`);
    },
  );

  it('goes on after one that fails, and does not record it as done', async () => {
    repository.accountsToDelete.mockResolvedValue([
      { contributor_id: PERSON },
      { contributor_id: OTHER },
    ]);
    accounts.remove.mockRejectedValueOnce(new Error('account error 503'));
    await ask({ action: 'clean' });
    await Promise.all(afterwards);
    expect(repository.accountDone).toHaveBeenCalledExactlyOnceWith(OTHER);
    expect(lines()).toEqual([
      'clean started',
      `! clean failed contributor=${PERSON} (account error 503)`,
      `clean deleted contributor=${OTHER}`,
    ]);
  });

  it('deletes nothing when the database cannot say which', async () => {
    repository.accountsToDelete.mockRejectedValue(new Error('database error 57014'));
    expect((await ask({ action: 'clean' })).status).toBe(202);
    await Promise.all(afterwards);
    expect(accounts.remove).not.toHaveBeenCalled();
    expect(lines()).toContain('! clean failed (database error 57014)');
  });
});

it('refuses other methods', async () => {
  const request = new Request('https://torgny.example.org/access');
  expect((await handleAccessRequest(request, around)).status).toBe(405);
});

it('BR7.1, NFR7.15: logs one line for each call, with ids and codes and nothing that was sent', async () => {
  await ask(INVITE);
  mailService.mockRejectedValue(new Error('karin@example.org'));
  await ask({ action: 'resend', contributor_id: PERSON });
  repository.invite.mockResolvedValue({ outcome: 'limit' });
  await ask(INVITE);
  await ask(INVITE, {});
  await ask({ action: 'open', code: CODE });
  repository.open.mockResolvedValue({ outcome: 'invalid', reason: 'old', contributor_id: PERSON });
  await ask({ action: 'open', code: CODE });
  await ask({ action: 'use', code: CODE, password: PASSWORD });
  await ask({ action: 'use', code: CODE, password: 'kort' });
  accounts.make.mockRejectedValue(new Error('account error 503'));
  await ask({ action: 'use', code: CODE, password: PASSWORD });
  await ask({ action: 'karin@example.org' });

  expect(logged.map((line) => line.replace(/ms=\d+$/, 'ms=0'))).toEqual([
    `invite sent contributor=${PERSON} ms=0`,
    `! resend not_sent contributor=${PERSON} (unreachable) ms=0`,
    `! invite limit contributor=${PERSON} ms=0`,
    'invite refused ms=0',
    `open invitation contributor=${PERSON} ms=0`,
    `open invalid contributor=${PERSON} (old) ms=0`,
    `use done contributor=${PERSON} ms=0`,
    'use password_refused (too_short) ms=0',
    '! use failed (account error 503) ms=0',
    'unknown invalid ms=0',
  ]);
});
