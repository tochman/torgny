// The way of a contributor against a real local Supabase (US-0201). Run by `npm run test:integration`
// after `supabase start`, in the "Database tests" job in CI. The accounts exist only in that temporary
// database and get random passwords.
//
// The logic of the function `access` runs here and not in the function's own process, so that a stand-in
// can keep the e-mails. The last tests call the real function as well, which has no key for e-mail in CI.
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { type SupabaseClient, createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_TEXT, type TextContent } from '../../src/editorial/contributorModel';
import { EMPTY_PROFILE } from '../../src/editorial/profile';
import {
  askForPassword,
  choosePassword,
  decideOnText,
  getRecords,
  inviteContributor,
  listAccess,
  listPastSubmissions,
  listWaiting,
  openLink,
  resendInvitation,
  saveProfile,
} from '../../src/resources/accessResource';
import {
  getArticleBySlug,
  getContributor,
  getHome,
  getSavedArticles,
  listArticles,
  searchContributors,
} from '../../src/resources/articleResource';
import {
  addPicture,
  deleteOwnText,
  getOwnText,
  listOwnTexts,
  markOpened,
  saveOwnText,
  submitOwnText,
  takeBackText,
} from '../../src/resources/contributorResource';
import {
  acceptTerms,
  archiveArticle,
  deleteArticle,
  getEditorialArticle,
  getPicture,
  listEditorialArticles,
  publishArticle,
  restoreArticle,
  saveArticle,
  signIn,
  signOut,
  unpublishArticle,
  uploadImage,
  whoAmI,
} from '../../src/resources/editorialResource';
import { type AccessSurroundings, handleAccessRequest } from '../functions/_shared/accessHandler';
import {
  createAccessRepository,
  createAccountService,
} from '../functions/_shared/accessRepository';
import { handleMailRequest } from '../functions/_shared/mailHandler';
import { createMailRepository } from '../functions/_shared/mailRepository';
import { handlePicturesRequest } from '../functions/_shared/picturesHandler';
import { createPicturesRepository } from '../functions/_shared/picturesRepository';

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

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const person = () => ({ email: `${randomUUID()}@example.org`, password: randomUUID() });

describe('an account for a contributor, with a real Supabase', () => {
  let admin: SupabaseClient;
  let visitor: SupabaseClient;

  beforeAll(() => {
    const local = localSupabase();
    admin = createClient(local.url, local.adminKey, noSession);
    visitor = createClient(local.url, local.publicKey, noSession);
  });

  it('is made by the server and can be used while open sign-up is closed (ADR-003)', async () => {
    // Nobody can register on their own.
    expect((await visitor.auth.signUp(person())).error?.code).toBe('signup_disabled');

    const contributor = person();
    const mark = { torgny_contributor: randomUUID() };
    const made = await admin.auth.admin.createUser({
      ...contributor,
      email_confirm: true,
      app_metadata: mark,
    });
    expect(made.error).toBeNull();
    expect(made.data.user?.app_metadata).toMatchObject(mark);

    const signedIn = await visitor.auth.signInWithPassword(contributor);
    expect(signedIn.error).toBeNull();
    expect(signedIn.data.user?.id).toBe(made.data.user?.id);

    // The person cannot change the mark themselves (BR2.6).
    await visitor.auth.updateUser({ data: { torgny_contributor: randomUUID() } });
    const after = await admin.auth.admin.getUserById(made.data.user?.id ?? '');
    expect(after.data.user?.app_metadata).toMatchObject(mark);
  });

  it('cannot renew an earlier sign-in when the database has ended it (entry BR3.5)', async () => {
    const account = person();
    const made = await admin.auth.admin.createUser({ ...account, email_confirm: true });
    const id = made.data.user?.id ?? '';
    const sql = (query: string) =>
      execFileSync('psql', [localSupabase().database, '-v', 'ON_ERROR_STOP=1', '-Atqc', query], {
        encoding: 'utf8',
      }).trim();
    const signedIn = async (password: string) => {
      const { data } = await visitor.auth.signInWithPassword({ ...account, password });
      return { refresh_token: data.session?.refresh_token ?? '' };
    };
    const renewed = async (session: { refresh_token: string }) =>
      (await visitor.auth.refreshSession(session)).error?.code ?? 'renewed';

    // What Supabase does by itself when the server sets a new password. Torgny does not rely on it.
    const earlier = await signedIn(account.password);
    const password = randomUUID();
    expect((await admin.auth.admin.updateUserById(id, { password })).error).toBeNull();
    console.info(`Renewing a sign-in after the server set a password: ${await renewed(earlier)}`);

    // The role that owns the tool's functions may remove sign-ins, and that is what ends them.
    const later = await signedIn(password);
    const other = await signedIn(password);
    expect(await renewed(other)).toBe('renewed');
    expect(
      sql(`select pg_get_userbyid(proowner) = current_user from pg_proc
           where oid = 'public.access_finish'::regproc`),
    ).toBe('t');
    sql(`delete from auth.sessions where user_id = '${id}'`);
    expect(await renewed(later)).not.toBe('renewed');
    expect((await visitor.auth.signInWithPassword({ ...account, password })).error).toBeNull();
  });
});

type Answer<T> = { ok: true; data: T } | { ok: false; error: string };
function data<T>(answer: Answer<T>): T {
  if (!answer.ok) throw new Error(`The request failed: ${answer.error}`);
  return answer.data;
}

describe('from an invitation to what an editor sees, with a real Supabase', () => {
  const local = localSupabase();
  const editor = person();
  const run = randomUUID().slice(0, 8);
  const accessAddress = `${local.url}/functions/v1/access`;
  const network = globalThis.fetch;
  const admin = createClient(local.url, local.adminKey, noSession);
  const accounts = createAccountService(admin);
  /** What the mail service was given, the newest last. */
  const mails: { to: string[]; text: string }[] = [];
  const times: string[] = [];
  /** What the function goes on with after its answer. */
  const afterwards: Promise<void>[] = [];

  /** The single value that a query gives. */
  const sql = (query: string): string =>
    execFileSync('psql', [local.database, '-v', 'ON_ERROR_STOP=1', '-At', '-c', query], {
      encoding: 'utf8',
    }).trim();

  const around: AccessSurroundings = {
    repository: createAccessRepository(admin),
    accounts,
    signedIn: async (token) => (await admin.auth.getUser(token)).data.user?.id ?? null,
    key: () => 'a stand-in for the key',
    fetch: async (_address, init) => {
      mails.push(JSON.parse(String(init?.body)));
      return new Response('{}');
    },
    later: (work) => afterwards.push(work),
    log: { info: () => undefined, error: () => undefined },
  };

  /** Calls the logic here, as the function would. */
  const ask = async (body: Record<string, string>, changes: Partial<AccessSurroundings> = {}) => {
    const response = await handleAccessRequest(
      new Request(accessAddress, { method: 'POST', body: JSON.stringify(body) }),
      { ...around, ...changes },
    );
    return (await response.json()) as { outcome?: string; error?: string };
  };

  /** Runs one step, and notes the time it took (writing NFR7.3). */
  async function timed<T>(what: string, limitMs: number, work: Promise<T>): Promise<T> {
    const started = Date.now();
    const result = await work;
    const ms = Date.now() - started;
    times.push(`${what}: ${ms} ms${ms > limitMs ? `, SLOWER than ${limitMs} ms` : ''}`);
    return result;
  }

  const codeSentTo = (email: string): string => {
    const text = mails.filter(({ to }) => to.includes(email)).at(-1)?.text ?? '';
    const code = /\/redaktion\/losenord#kod=([\w-]{43})\s/.exec(text)?.[1];
    if (!code) throw new Error('No e-mail with a link was sent.');
    return code;
  };

  /** Invites as the editor, who is signed in only meanwhile. */
  async function invite(email: string, name = 'Test Contributor'): Promise<string> {
    const id = randomUUID();
    data(await signIn(editor.email, editor.password));
    const invited = data(await inviteContributor({ id, name, email, language: 'sv' }));
    await signOut();
    expect(invited).toEqual({ outcome: 'sent' });
    return id;
  }
  /** Asks for a new password, and waits for what goes on after the answer. Gives the number of e-mails. */
  async function forget(email: string): Promise<number> {
    const before = mails.length;
    expect(data(await askForPassword(email, 'sv'))).toBe('received');
    await Promise.all(afterwards.splice(0));
    return mails.length - before;
  }
  /** Accepts the terms that the signed-in person has to accept. */
  async function acceptNewest() {
    const me = data(await whoAmI());
    if (me.role !== 'contributor' || !me.terms) throw new Error('There is nothing to accept.');
    const accepting = acceptTerms(me.contributorId, me.terms.version);
    expect(data(await timed('accept the terms', 1_000, accepting))).toBe('accepted');
  }
  async function resend(contributor: string) {
    data(await signIn(editor.email, editor.password));
    const sent = data(await resendInvitation(contributor));
    await signOut();
    expect(sent).toEqual({ outcome: 'sent' });
  }

  beforeAll(async () => {
    vi.stubEnv('VITE_SUPABASE_URL', local.url);
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', local.publicKey);
    // The tool's own calls of the function are answered here. Everything else goes to Supabase.
    vi.stubGlobal('fetch', ((input, init) =>
      String(input instanceof Request ? input.url : input) === accessAddress
        ? handleAccessRequest(new Request(input, init), around)
        : network(input, init)) satisfies typeof fetch);
    const { error } = await admin.auth.admin.createUser({ ...editor, email_confirm: true });
    if (error) throw error;
    sql(`select editorial.add_editor('${editor.email}', 'Test Editor')`);
  });
  afterAll(() => {
    console.info(['Times in the whole chain:', ...times].join('\n  '));
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('invites, chooses a password, writes, submits, and is read by an editor (W1 to W7)', async () => {
    const { email, password } = person();
    const invitation = { id: randomUUID(), name: 'Åsa Prov', email, language: 'sv' } as const;

    data(await signIn(editor.email, editor.password));
    expect(data(await whoAmI())).toEqual({ role: 'editor', name: 'Test Editor' });
    const before = data(await listWaiting()).count;
    expect(data(await timed('invite', 3_000, inviteContributor(invitation)))).toEqual({
      outcome: 'sent',
    });
    // The same call again, as after an answer that never arrived, invites nobody twice (NFR7.9).
    const sent = mails.length;
    expect(data(await inviteContributor(invitation))).toEqual({ outcome: 'sent' });
    expect(mails).toHaveLength(sent);
    expect(data(await listAccess())).toContainEqual(
      expect.objectContaining({ contributorId: invitation.id, state: 'invited', wasSent: true }),
    );
    await signOut();

    const code = codeSentTo(email);
    expect(data(await openLink(code))).toBe('invitation');
    expect(data(await choosePassword(code, 'kort'))).toEqual({
      outcome: 'password_refused',
      reason: 'too_short',
    });
    expect(data(await timed('choose a password', 3_000, choosePassword(code, password)))).toEqual({
      outcome: 'done',
      email,
    });
    expect(data(await openLink(code))).toBe('invalid');

    data(await signIn(email, password));
    const me = data(await whoAmI());
    const terms = { version: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) as string, first: true };
    const asa = {
      role: 'contributor',
      name: 'Åsa Prov',
      contributorId: invitation.id,
      byline: { name: 'Åsa Prov' },
    };
    expect(me).toEqual({ ...asa, language: 'sv', terms });
    expect(await listEditorialArticles()).toEqual({ ok: false, error: 'no_access' });
    expect(await listWaiting()).toEqual({ ok: false, error: 'no_access' });

    const text = { contributorId: invitation.id, id: randomUUID() };
    const content: TextContent = { ...EMPTY_TEXT, headline: `Rubrik ${run}` };
    const save = (revision: number | null, what: TextContent) =>
      saveOwnText({ ...text, revision, content: what });
    // Nothing can be written before the terms are accepted (entry BR1.6).
    expect(await save(null, content)).toEqual({ ok: false, error: 'no_access' });
    await acceptNewest();
    expect(data(await whoAmI())).toEqual({ ...asa, language: 'sv', terms: null });
    const first = data(await timed('save', 1_000, save(null, content)));
    expect(first).toMatchObject({ outcome: 'saved', text: { revision: 1, state: 'draft' } });
    expect(data(await submitOwnText(text.contributorId, text.id, 1))).toMatchObject({
      outcome: 'problems',
      problems: [{ field: 'language' }, { field: 'standfirst' }, { field: 'body' }],
    });
    const whole: TextContent = {
      ...content,
      language: 'sv',
      standfirst: 'Kort.',
      body: 'Ett **viktigt** ord.',
      suggestedSection: 'eu',
    };
    expect(data(await save(1, whole))).toMatchObject({ outcome: 'saved', text: { revision: 2 } });
    expect(data(await save(1, content))).toMatchObject({ outcome: 'conflict' });
    const submitted = await timed('submit', 1_000, submitOwnText(text.contributorId, text.id, 2));
    expect(data(submitted)).toMatchObject({ outcome: 'submitted', text: { state: 'waiting' } });
    expect(data(await submitOwnText(text.contributorId, text.id, 2))).toMatchObject({
      outcome: 'submitted',
    });
    expect(data(await timed('list of texts', 1_000, listOwnTexts()))).toMatchObject([
      { id: text.id, state: 'waiting' },
    ]);
    await signOut();

    data(await signIn(editor.email, editor.password));
    const waiting = data(await timed('list of what waits', 1_000, listWaiting()));
    expect(waiting.count).toBe(before + 1);
    expect(waiting.texts).toContainEqual(
      expect.objectContaining({ id: text.id, contributorName: 'Åsa Prov' }),
    );
    expect(data(await getEditorialArticle(text.id))).toMatchObject({
      content: { headline: `Rubrik ${run}`, body: 'Ett **viktigt** ord.', sections: ['eu'] },
      submission: { contributorName: 'Åsa Prov', state: 'waiting', profileMissing: true },
    });
    // Not among the editors' articles before it is accepted, and never through the contributor's functions.
    expect(data(await listEditorialArticles()).map(({ id }) => id)).not.toContain(text.id);
    expect(await getOwnText(text.id)).toEqual({ ok: false, error: 'no_access' });
    await signOut();
  });

  /** A call that has made the account, and waits before it goes on. */
  function heldCall(code: string, password: string) {
    let goOn = () => {};
    let reached = () => {};
    const made = new Promise<void>((resolve) => (reached = resolve));
    const held = new Promise<void>((resolve) => (goOn = resolve));
    const call = ask(
      { action: 'use', code, password },
      {
        accounts: {
          ...accounts,
          make: async (...values) => {
            const result = await accounts.make(...values);
            reached();
            await held;
            return result;
          },
        },
      },
    );
    return { call, made, goOn: () => goOn() };
  }

  it.each([
    ['tried while the earlier call is running, and again after it', true],
    ['used after the earlier call has given up', false],
  ])('lets the person in with a new link that is %s (ND R-01)', async (_when, newFirst) => {
    const { email, password } = person();
    const contributor = await invite(email);
    const earlier = heldCall(codeSentTo(email), randomUUID());
    await earlier.made;
    await resend(contributor);
    const useNew = () => ask({ action: 'use', code: codeSentTo(email), password });

    // One call at a time for each person: otherwise the earlier one could put its password on the account
    // after the new one is done.
    if (newFirst) expect(await useNew()).toEqual({ outcome: 'busy' });
    earlier.goOn();
    expect(await earlier.call).toEqual({ outcome: 'invalid' });
    expect(await useNew()).toEqual({ outcome: 'done', email });

    // The earlier call has neither deleted the account nor left its own password on it.
    data(await signIn(email, password));
    expect(data(await whoAmI())).toMatchObject({ role: 'contributor', contributorId: contributor });
    await signOut();
  });

  /** Makes an account like one of another product's. Gives a way to read its whole row. */
  async function accountElsewhere(theirs: { email: string; password: string }) {
    const made = await admin.auth.admin.createUser({
      ...theirs,
      email_confirm: true,
      app_metadata: { from: 'another product' },
    });
    expect(made.error).toBeNull();
    // Without the two times that every sign-in changes, whoever signs in.
    const row = () =>
      sql(`select to_jsonb(u) - 'last_sign_in_at' - 'updated_at'
           from auth.users u where u.id = '${made.data.user?.id}'`);
    expect(row()).toContain('encrypted_password');
    return row;
  }

  it('lets somebody with an account sign in with the password they have (entry BR2.1 to BR2.5)', async () => {
    const theirs = person();
    const row = await accountElsewhere(theirs);
    const before = row();
    // An account alone gives nothing.
    data(await signIn(theirs.email, theirs.password));
    expect(data(await whoAmI())).toEqual({ role: 'none' });
    await signOut();

    const id = await invite(theirs.email);
    expect(mails.at(-1)?.to).toEqual([theirs.email]);
    expect(mails.at(-1)?.text).not.toContain('#kod=');
    data(await signIn(theirs.email, theirs.password));
    expect(data(await whoAmI())).toMatchObject({ contributorId: id, terms: { first: true } });
    await acceptNewest();
    const text = { contributorId: id, id: randomUUID(), revision: null };
    expect(
      data(await saveOwnText({ ...text, content: { ...EMPTY_TEXT, headline: 'En rubrik' } })),
    ).toMatchObject({ outcome: 'saved' });
    await signOut();
    expect(row()).toBe(before);
  });

  it('never touches an account that was made after the invitation (NFR3.2)', async () => {
    const theirs = person();
    await invite(theirs.email);
    const row = await accountElsewhere(theirs);
    const before = row();
    const code = codeSentTo(theirs.email);
    expect(data(await choosePassword(code, randomUUID()))).toEqual({ outcome: 'account_exists' });
    expect(row()).toBe(before);
    // Nothing was used up either.
    expect(data(await openLink(code))).toBe('invitation');
  });

  /** Somebody who can write already, signed in with a connection of their own. */
  async function contributor(name: string) {
    const account = person();
    const made = await admin.auth.admin.createUser({ ...account, email_confirm: true });
    const id = randomUUID();
    sql(`insert into editorial.contributors
           (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
         select '${id}', '${name}', '${account.email}', 'sv', '${made.data.user?.id}', true, user_id, now()
         from editorial.editors limit 1`);
    sql(`insert into editorial.terms_acceptances (contributor_id, version)
         select '${id}', max(version) from editorial.terms_versions`);
    return { id, account, client: await signedInElsewhere(account) };
  }
  /** A sign-in on another device. */
  async function signedInElsewhere(account: { email: string; password: string }) {
    const client = createClient(local.url, local.publicKey, noSession);
    expect((await client.auth.signInWithPassword(account)).error).toBeNull();
    return client;
  }
  async function anotherEditor() {
    const account = person();
    const { error } = await admin.auth.admin.createUser({ ...account, email_confirm: true });
    expect(error).toBeNull();
    sql(`select editorial.add_editor('${account.email}', 'Another Editor')`);
    return account;
  }

  it('gives an editor and a contributor new passwords, and ends their earlier sign-ins (entry W4, W5)', async () => {
    const writer = await contributor('Den som har glömt');
    const colleague = await anotherEditor();
    for (const { account, earlier, role } of [
      { account: writer.account, earlier: writer.client, role: 'contributor' },
      { account: colleague, earlier: await signedInElsewhere(colleague), role: 'editor' },
    ]) {
      expect(await forget(account.email.toUpperCase())).toBe(1);
      const code = codeSentTo(account.email);
      expect(data(await openLink(code))).toBe('password');
      // Nothing is changed until the link is used.
      expect((await earlier.auth.refreshSession()).error).toBeNull();

      const password = randomUUID();
      expect(data(await choosePassword(code, password))).toEqual({
        outcome: 'done',
        email: account.email,
      });
      expect((await earlier.auth.refreshSession()).error).not.toBeNull();
      expect(data(await openLink(code))).toBe('invalid');
      expect(await signIn(account.email, account.password)).toEqual({ ok: false, error: 'wrong' });
      data(await signIn(account.email, password));
      expect(data(await whoAmI())).toMatchObject({ role });
      await signOut();
    }
  });

  it('sends nothing to an address that the account does not have any more (entry BR3.2, BR3.6)', async () => {
    const { account } = await contributor('Den som byter adress');
    expect(await forget(account.email)).toBe(1);
    const code = codeSentTo(account.email);
    const id = sql(`select id from auth.users where email = '${account.email}'`);
    const { email } = person();
    const changed = await admin.auth.admin.updateUserById(id, { email, email_confirm: true });
    expect(changed.error).toBeNull();

    expect(data(await openLink(code))).toBe('invalid');
    expect(data(await choosePassword(code, randomUUID()))).toEqual({ outcome: 'invalid' });
    expect(await forget(account.email)).toBe(0);
    data(await signIn(email, account.password));
    await signOut();
  });

  it('sends 3 e-mails when 10 are asked for at once, and only the last link works (entry NFR9.7)', async () => {
    const { account } = await contributor('Den som får många');
    const before = mails.length;
    const answers = await Promise.all(
      Array.from({ length: 10 }, () => askForPassword(account.email, 'sv')),
    );
    expect(answers.map(data)).toEqual(Array<string>(10).fill('received'));
    await Promise.all(afterwards.splice(0));
    const codes = mails
      .slice(before)
      .map(({ text }) => /#kod=([\w-]{43})\s/.exec(text)?.[1] ?? 'no code');
    expect(codes).toHaveLength(3);
    const states = [];
    for (const code of codes) states.push(data(await openLink(code)));
    expect(states.sort()).toEqual(['invalid', 'invalid', 'password']);
  });

  it('sets one password when two links for an editor are used at once (entry NFR1.19)', async () => {
    const { email } = await anotherEditor();
    const codes: string[] = [];
    // The mail service sends the e-mails and says that it did not, so that both links work.
    const keepBoth: Partial<AccessSurroundings> = {
      fetch: async (address, init) => {
        await around.fetch(address, init);
        return new Response(null, { status: 500 });
      },
    };
    for (let link = 0; link < 2; link += 1) {
      await ask({ action: 'forgot', email, language: 'sv' }, keepBoth);
      await Promise.all(afterwards.splice(0));
      codes.push(codeSentTo(email));
    }
    for (const code of codes) expect(data(await openLink(code))).toBe('password');

    const tries = codes.map((code) => ({ code, password: randomUUID() }));
    const outcomes = await Promise.all(
      tries.map(async (fields) => (await ask({ action: 'use', ...fields })).outcome),
    );
    expect(outcomes.filter((outcome) => outcome === 'done')).toHaveLength(1);
    for (const [index, { code, password }] of tries.entries()) {
      const signedIn = await signIn(email, password);
      expect(signedIn.ok).toBe(outcomes[index] === 'done');
      expect(data(await openLink(code))).toBe('invalid');
    }
    await signOut();
  });

  it('asks for a new version of the terms while somebody writes (entry BR1.2, BR1.3)', async () => {
    const { id, account } = await contributor('Den som skriver');
    data(await signIn(account.email, account.password));
    const save = (revision: number | null, headline: string) =>
      saveOwnText({
        contributorId: id,
        id: textId,
        revision,
        content: { ...EMPTY_TEXT, headline },
      });
    const textId = randomUUID();
    expect(data(await save(null, 'Före'))).toMatchObject({ outcome: 'saved' });
    const earlier = sql('select max(version) from editorial.terms_versions');
    const version = '2999-01-01';
    try {
      sql(
        `insert into editorial.terms_versions (version, must_be_accepted) values ('${version}', true)`,
      );
      expect(data(await save(1, 'Efter'))).toEqual({ outcome: 'terms_required' });
      expect(data(await submitOwnText(id, textId, 1))).toEqual({ outcome: 'terms_required' });
      expect(data(await whoAmI())).toMatchObject({ terms: { version, first: false } });
      expect(data(await acceptTerms(id, earlier))).toBe('newer_version');
      // Pressed twice at the same moment (entry NFR7.20).
      const both = await Promise.all([acceptTerms(id, version), acceptTerms(id, version)]);
      expect(both.map(data)).toEqual(['accepted', 'accepted']);
      expect(
        sql(
          `select count(*) from editorial.terms_acceptances where contributor_id = '${id}' and version = '${version}'`,
        ),
      ).toBe('1');
      expect(data(await save(1, 'Efter'))).toMatchObject({
        outcome: 'saved',
        text: { revision: 2, content: { headline: 'Efter' } },
      });
    } finally {
      sql(`delete from editorial.terms_acceptances where version = '${version}'`);
      sql(`delete from editorial.terms_versions where version = '${version}'`);
      await signOut();
    }
  });
  const textState = (id: string) =>
    sql(`select state from editorial.contributor_texts where id = '${id}'`);
  const wholeText = {
    language: 'sv',
    headline: 'En hel text',
    standfirst: 'Kort.',
    body: 'Ett ord.',
    suggested_format: null,
    suggested_section: null,
  };

  it('answers 10 people who save at once within 15 seconds (NFR7.5)', async () => {
    const people = await Promise.all(
      Array.from({ length: 10 }, (_, index) => contributor(`Person ${index}`)),
    );
    const save = async ({ id, client }: (typeof people)[number]) => {
      const started = Date.now();
      const { data: answer } = await client.rpc('contributor_save', {
        p_contributor: id,
        p_id: randomUUID(),
        p_revision: null,
        p_content: { headline: 'Samtidigt', body: 'ord '.repeat(5_000) },
      });
      expect(answer).toMatchObject({ outcome: 'saved' });
      return Date.now() - started;
    };
    const slowest = Math.max(...(await Promise.all(people.map(save))));
    times.push(`the slowest of 10 saves at once: ${slowest} ms`);
    expect(slowest).toBeLessThan(15_000);
  });

  it('saves a draft while somebody else holds the lock for addresses (NFR7.6)', async () => {
    const { id, client } = await contributor('Den som väntar');
    const lock = "hashtext('editorial.slug')";
    const holder = spawn('psql', [
      local.database,
      '-c',
      `begin; select pg_advisory_xact_lock(${lock}); select pg_sleep(30); commit;`,
    ]);
    const isHeld = () =>
      sql(`select count(*) from pg_locks
           where locktype = 'advisory' and granted and objid = (${lock}::bigint & 4294967295)::oid`) !==
      '0';
    try {
      await vi.waitFor(() => expect(isHeld()).toBe(true), { timeout: 10_000 });
      const args = { p_contributor: id, p_id: randomUUID() };
      const saved = await client.rpc('contributor_save', {
        ...args,
        p_revision: null,
        p_content: wholeText,
      });
      expect(saved.data).toMatchObject({ outcome: 'saved' });
      expect(isHeld()).toBe(true);
      // Submitting does wait for it, which shows that this is the right lock.
      let isDone = false;
      const submitting = client.rpc('contributor_submit', { ...args, p_revision: 1 }).then(() => {
        isDone = true;
      });
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      expect(isDone).toBe(false);
      sql(`select pg_terminate_backend(pid) from pg_locks
           where locktype = 'advisory' and granted and objid = (${lock}::bigint & 4294967295)::oid`);
      await submitting;
      expect(textState(args.p_id)).toBe('waiting');
    } finally {
      holder.kill();
    }
  });

  it('refuses a save that began before the access was removed (BR4.7)', async () => {
    const { id, client } = await contributor('Den som tas bort');
    const holder = spawn('psql', [
      local.database,
      '-c',
      `begin; select editorial.set_contributor_removed('${id}'); select pg_sleep(4); commit;`,
    ]);
    const count = (query: string) => Number(sql(`select count(*) from ${query}`));
    try {
      await vi.waitFor(
        () => expect(count(`pg_stat_activity where wait_event = 'PgSleep'`)).toBe(1),
        { timeout: 10_000 },
      );
      const textId = randomUUID();
      const args = { p_contributor: id, p_id: textId, p_revision: null, p_content: wholeText };
      const saving = client.rpc('contributor_save', args).then((answer) => answer);
      // It passed the first check, and waits for the removal. Otherwise this would prove nothing.
      await vi.waitFor(() => expect(count('pg_locks where not granted')).toBeGreaterThan(0), {
        timeout: 3_000,
      });
      expect((await saving).error?.code).toBe('42501');
      expect(textState(textId)).toBe('');
    } finally {
      holder.kill();
    }
  });

  /** Makes every write of one kind fail while `work` is done, as the last step of something larger. */
  async function whileFailing<T>(
    when: 'insert' | 'update',
    table: string,
    work: () => PromiseLike<T>,
  ): Promise<T> {
    sql(`create function editorial.fails_in_test() returns trigger language plpgsql
           as $$ begin raise exception 'made to fail'; end; $$;
         create trigger fails_in_test before ${when} on editorial.${table}
           for each row execute function editorial.fails_in_test();`);
    try {
      return await work();
    } finally {
      sql('drop function editorial.fails_in_test() cascade');
    }
  }

  it('does nothing at all when the last step fails: submitting (NFR7.8, BR5.4)', async () => {
    const { id, client } = await contributor('Den som skickar in');
    const args = { p_contributor: id, p_id: randomUUID() };
    await client.rpc('contributor_save', { ...args, p_revision: null, p_content: wholeText });
    const submit = () => client.rpc('contributor_submit', { ...args, p_revision: 1 });
    expect((await whileFailing('insert', 'review_records', submit)).error).not.toBeNull();
    expect(textState(args.p_id)).toBe('draft');
    expect(sql(`select count(*) from editorial.articles where id = '${args.p_id}'`)).toBe('0');
    expect((await submit()).data).toMatchObject({ outcome: 'submitted' });
  });

  it('does nothing at all when the last step fails: inviting and coming in (NFR7.8, BR2.8)', async () => {
    const { email, password } = person();
    const sent = mails.length;
    data(await signIn(editor.email, editor.password));
    const invitation = { id: randomUUID(), name: 'X', email, language: 'sv' } as const;
    const refused = await whileFailing('insert', 'access_links', () =>
      inviteContributor(invitation),
    );
    expect(refused.ok).toBe(false);
    expect(mails).toHaveLength(sent);
    expect(sql(`select count(*) from editorial.contributors where email = '${email}'`)).toBe('0');
    expect(data(await inviteContributor(invitation))).toEqual({ outcome: 'sent' });
    await signOut();

    const code = codeSentTo(email);
    const failed = await whileFailing('update', 'contributors', () =>
      choosePassword(code, password),
    );
    expect(failed.ok).toBe(false);
    expect(data(await openLink(code))).toBe('invitation');
    // The same link finishes what was interrupted (BR2.7).
    expect(data(await choosePassword(code, password))).toEqual({ outcome: 'done', email });
  });

  /** Does something in the tool as one person, who is signed in only meanwhile. */
  async function as<T>(
    account: { email: string; password: string },
    work: () => Promise<T>,
  ): Promise<T> {
    data(await signIn(account.email, account.password));
    try {
      return await work();
    } finally {
      await signOut();
    }
  }
  const articleOf = async (id: string) => {
    const article = data(await getEditorialArticle(id));
    if (!article?.submission) throw new Error('The editors do not have the text.');
    return { ...article, submission: article.submission };
  };
  /** What readers can find out about a profile, in the function for readers and from the database itself. */
  const isPublic = async (name: string) => {
    const slug = name.toLowerCase().replaceAll(' ', '-');
    const visitor = createClient(local.url, local.publicKey, noSession);
    const { data: rows, error } = await visitor.from('contributors').select('id').eq('slug', slug);
    expect(error).toBeNull();
    const answers = [
      (await getContributor(slug)).ok,
      data(await searchContributors(name)).length === 1,
      rows?.length === 1,
    ];
    expect(new Set(answers).size).toBe(1);
    return answers[0];
  };
  const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

  it('returns, submits again and publishes a text, and shows the profile with it (US4.2, US4.3, US5.1, US5.2)', async () => {
    const name = `Nora ${run}`;
    const writer = await contributor(name);
    const id = randomUUID();
    const content: TextContent = {
      ...EMPTY_TEXT,
      language: 'sv',
      headline: `Skolan ${run}`,
      standfirst: 'Kort.',
      body: 'Ett ord.',
      suggestedSection: 'eu',
    };
    const saveAndSubmit = async (revision: number | null) => {
      const saved = data(await saveOwnText({ contributorId: writer.id, id, revision, content }));
      if (saved.outcome !== 'saved') throw new Error(saved.outcome);
      const sent = data(await submitOwnText(writer.id, id, saved.text.revision));
      expect(sent).toMatchObject({ outcome: 'submitted', text: { state: 'waiting' } });
    };
    await as(writer.account, () => saveAndSubmit(null));

    const address = await as(editor, async () => {
      const opened = await articleOf(id);
      const changed = { ...opened.content, headline: `Skolan i dag ${run}` };
      const request = { id, revision: opened.revision, content: changed, slugProposed: false };
      const saved = data(await saveArticle(request));
      if (saved.outcome !== 'saved') throw new Error(saved.outcome);
      const { revision } = saved.article;
      const give = () => decideOnText('return', id, revision, 'Skriv om början.');
      expect(data(await timed('return', 1_000, give()))).toEqual({ outcome: 'done' });
      // The same call again, as after an answer that never arrived (BR1.4).
      expect(data(await give())).toEqual({ outcome: 'done' });
      expect(data(await saveArticle(request))).toMatchObject({
        outcome: 'state_changed',
        record: { kind: 'returned', own: true, comment: 'Skriv om början.' },
      });
      expect(data(await getEditorialArticle(id))).toBeNull();
      const past = data(await timed('list of what has left', 1_000, listPastSubmissions()));
      expect(past.texts[0]).toMatchObject({ id, kind: 'returned', contributorName: name });
      return opened.content.slug;
    });

    await as(writer.account, async () => {
      const own = data(await getOwnText(id));
      expect(own).toMatchObject({
        state: 'returned',
        changedByEditor: true,
        content: { headline: `Skolan i dag ${run}` },
        record: { kind: 'returned', comment: 'Skriv om början.' },
      });
      expect(JSON.stringify(own)).not.toContain('Test Editor');
      await saveAndSubmit(own?.revision ?? null);
    });

    await as(editor, async () => {
      const again = await articleOf(id);
      expect(again.content.slug).toBe(address);
      expect(again.submission.records.map(({ kind }) => kind)).toEqual([
        'submitted',
        'returned',
        'submitted',
      ]);
      const profile = {
        id: randomUUID(),
        updatedAt: null,
        slug: name.toLowerCase().replaceAll(' ', '-'),
        content: { ...EMPTY_PROFILE, name, role: 'Lärare', bio: 'Skriver om skolan.' },
      };
      expect(
        data(await timed('save a profile', 1_000, saveProfile(writer.id, profile))),
      ).toMatchObject({ outcome: 'saved', contributor: { hidden: true } });
      expect(await isPublic(name)).toBe(false);
      // Connecting the profile is no new version, so the editor can go on (NFR7.41).
      const publishing = publishArticle(id, again.revision, 'publish');
      expect(data(await timed('publish', 1_000, publishing))).toMatchObject({
        outcome: 'done',
        article: { state: 'published', submission: { state: 'accepted' } },
      });
    });
    expect(await isPublic(name)).toBe(true);
    expect(data(await getArticleBySlug(address))).toMatchObject({ contributor: { name } });
    await as(writer.account, async () =>
      expect(data(await listOwnTexts())).toMatchObject([{ id, state: 'published' }]),
    );
  });

  it('lets a contributor take back a text, with what an editor has saved in it (US3.2)', async () => {
    const writer = await contributor('Den som ångrar sig');
    const [id = ''] = waitingTexts(writer.id, 1);
    await as(editor, async () => {
      const { revision, content } = await articleOf(id);
      const changed = { ...content, standfirst: 'Ändrad ingress.' };
      const request = { id, revision, content: changed, slugProposed: false };
      expect(data(await saveArticle(request))).toMatchObject({ outcome: 'saved' });
    });
    await as(writer.account, async () => {
      const takingBack = timed('take back', 1_000, takeBackText(writer.id, id));
      expect(data(await takingBack)).toMatchObject({
        outcome: 'taken_back',
        text: { state: 'draft', changedByEditor: true, content: { standfirst: 'Ändrad ingress.' } },
      });
    });
    await as(editor, async () => {
      const declining = timed('decline', 1_000, decideOnText('decline', id, 2, 'Nej.'));
      expect(data(await declining)).toMatchObject({
        outcome: 'state_changed',
        record: { kind: 'taken_back', own: false },
      });
      const records = data(await getRecords(id));
      expect(records?.records.map(({ kind }) => kind)).toEqual(['submitted', 'taken_back']);
    });
  });

  /** A profile as an editor would write it. Hidden, unless it is one from before. */
  function profileOf(name: string, visible = false): string {
    const id = randomUUID();
    sql(`insert into public.contributors (id, slug, name, role, bio, language, visible_from)
         values ('${id}', '${id}', '${name}', 'Lärare', 'Skriver.', 'sv', ${visible ? 'now()' : 'null'})`);
    return id;
  }
  /** Texts that wait, as contributor_submit leaves them. Gives their ids. */
  function waitingTexts(contributorId: string, count: number): string[] {
    const ids = Array.from({ length: count }, () => randomUUID());
    const list = `unnest('{${ids.join(',')}}'::uuid[]) as id`;
    sql(`insert into editorial.contributor_texts (id, contributor_id, language, headline, standfirst, body, state)
           select id, '${contributorId}', 'sv', 'Väntar', 'Kort.', 'Ett ord.', 'waiting' from ${list};
         insert into editorial.articles (id, slug, language, headline, standfirst, body, format, sections, origin,
             contributor_id, from_contributor)
           select id, 'vantar-' || id, 'sv', 'Väntar', 'Kort.', 'Ett ord.', 'column', '{eu}', 'contributor',
             (select profile_id from editorial.contributors where id = '${contributorId}'), '${contributorId}'
           from ${list};
         insert into editorial.review_records (text_id, kind, actor, revision, headline)
           select id, 'submitted', '${contributorId}', 1, 'Väntar' from ${list}`);
    return ids;
  }
  /** Contributors without an account, each with a hidden profile. */
  function writersWithProfiles(count: number): { id: string; profile: string }[] {
    return Array.from({ length: count }, (_, index) => {
      const writer = { id: randomUUID(), profile: profileOf(`Skribent ${index}`) };
      sql(`insert into editorial.contributors (id, name, email, message_language, invited_by, accepted_at, profile_id)
           select '${writer.id}', 'Skribent ${index}', '${person().email}', 'sv', user_id, now(), '${writer.profile}'
           from editorial.editors limit 1`);
      return writer;
    });
  }
  async function writerWithProfile(name: string) {
    const writer = await contributor(name);
    const profile = profileOf(name);
    sql(`update editorial.contributors set profile_id = '${profile}' where id = '${writer.id}'`);
    return writer;
  }
  type Writer = Awaited<ReturnType<typeof contributor>>;
  /** The tables that hold a word somewhere. */
  const tablesWith = (word: string) => {
    const queries = sql(`select string_agg(format(
        'select %L where exists (select 1 from %I.%I t where t::text ilike %L)',
        schemaname || '.' || tablename, schemaname, tablename, '%${word}%'), ' union all ')
      from pg_tables where schemaname in ('editorial', 'public')`);
    return sql(queries).split('\n').filter(Boolean);
  };
  /** The function's own code, with the real database and storage behind it. */
  const askPictures = async (path: string, init?: RequestInit) => {
    const { response, work } = await handlePicturesRequest(
      new Request(`${local.url}/functions/v1/pictures/${path}`, init),
      {
        repository: createPicturesRepository(admin),
        log: { info: () => undefined, error: (message) => console.error(message) },
      },
    );
    await work?.();
    return response;
  };

  describe('two people at the same moment (ID R-02)', () => {
    const calls = {
      return: (client: SupabaseClient, id: string) =>
        client.rpc('editorial_return', { p_id: id, p_revision: 1, p_comment: 'Skäl' }),
      decline: (client: SupabaseClient, id: string) =>
        client.rpc('editorial_decline', { p_id: id, p_revision: 1, p_comment: 'Skäl' }),
      publish: (client: SupabaseClient, id: string) =>
        client.rpc('editorial_publish', { p_id: id, p_revision: 1, p_action: 'publish' }),
      schedule: (client: SupabaseClient, id: string, at = tomorrow()) =>
        client.rpc('editorial_publish', {
          p_id: id,
          p_revision: 1,
          p_action: 'schedule',
          p_publish_at: at,
        }),
    };
    const kinds = {
      return: 'returned',
      decline: 'declined',
      publish: 'accepted',
      schedule: 'accepted',
      take_back: 'taken_back',
    };
    let editors: SupabaseClient[];
    let writer: Awaited<ReturnType<typeof contributor>>;
    beforeAll(async () => {
      editors = [
        await signedInElsewhere(await anotherEditor()),
        await signedInElsewhere(await anotherEditor()),
      ];
      writer = await contributor('Den som väntar på beslut');
      const profile = profileOf('Den som väntar på beslut');
      sql(`update editorial.contributors set profile_id = '${profile}' where id = '${writer.id}'`);
    });
    const [one, other] = [() => editors[0]!, () => editors[1]!];

    /** Holds the article until every call waits for it, each after the one before. Then they go on in that order. */
    async function queued<T>(id: string, steps: (() => Promise<T>)[]): Promise<T[]> {
      const holder = spawn('psql', [
        local.database,
        '-c',
        `begin; select 1 from editorial.articles where id = '${id}' for update; select pg_sleep(30); commit;`,
      ]);
      const count = (query: string) => Number(sql(`select count(*) from ${query}`));
      const until = (query: string, number: number) =>
        vi.waitFor(() => expect(count(query)).toBe(number), { timeout: 10_000 });
      try {
        await until(`pg_stat_activity where wait_event = 'PgSleep'`, 1);
        const going: Promise<T>[] = [];
        for (const step of steps) {
          going.push(step());
          await until('pg_locks where not granted', going.length);
        }
        sql(`select pg_terminate_backend(pid) from pg_stat_activity where wait_event = 'PgSleep'`);
        return await Promise.all(going);
      } finally {
        holder.kill();
      }
    }

    it.each([
      ['return', 'publish'],
      ['return', 'decline'],
      ['decline', 'publish'],
      ['publish', 'publish'],
      ['publish', 'schedule'],
      ['take_back', 'publish'],
      ['take_back', 'return'],
    ] as const)(
      'lets one of them decide, and tells the other: %s and %s',
      async (first, second) => {
        const start = {
          first: async (id: string) =>
            first === 'take_back'
              ? await writer.client.rpc('contributor_take_back', {
                  p_contributor: writer.id,
                  p_id: id,
                })
              : await calls[first](one(), id),
          second: async (id: string) => await calls[second](other(), id),
        };
        const won: string[] = [];
        // Twice in a known order, where both have to wait. The rest at the same moment, in whatever order.
        for (const [round, id] of waitingTexts(writer.id, 6).entries()) {
          const isTurned = round % 2 === 1;
          const steps = [() => start.first(id), () => start.second(id)];
          const inOrder = isTurned ? steps.reverse() : steps;
          const results =
            round < 2
              ? await queued(id, inOrder)
              : await Promise.all(inOrder.map((step) => step()));
          if (isTurned) results.reverse();
          expect(results.map(({ error }) => error)).toEqual([null, null]);
          const answers = [
            { kind: kinds[first], answer: results[0]?.data },
            { kind: kinds[second], answer: results[1]?.data },
          ];
          const isDone = ({ answer }: (typeof answers)[number]) =>
            ['done', 'taken_back'].includes(answer.outcome);
          expect(answers.filter(isDone)).toHaveLength(1);
          const place = answers.findIndex(isDone);
          if (round < 2) expect(place).toBe(isTurned ? 1 : 0);
          const winner = answers[place];
          const loser = answers[1 - place]?.answer;
          expect(['state_changed', 'conflict']).toContain(loser.outcome);
          // An editor gets the record of what was done, and the contributor the text (ID R-01).
          if (loser.text) expect(loser.text.state).not.toBe('waiting');
          else expect(loser.record).toMatchObject({ kind: winner?.kind });
          expect(
            sql(`select string_agg(kind, ',' order by id) from editorial.review_records
               where text_id = '${id}'`),
          ).toBe(`submitted,${winner?.kind}`);
          won.push(place === 0 ? 'the first' : 'the second');
        }
        times.push(`${first} and ${second} at once, who was first: ${won.join(', ')}`);
      },
    );

    it('shows a profile from the earlier of two times that are set at once (NFR7.35)', async () => {
      const [early, late] = [tomorrow(), new Date(Date.now() + 2 * 86_400_000).toISOString()];
      for (const { id, profile } of writersWithProfiles(8)) {
        const [first = '', second = ''] = waitingTexts(id, 2);
        const answers = await Promise.all([
          calls.schedule(one(), first, late),
          calls.schedule(other(), second, early),
        ]);
        expect(answers.map(({ data: answer }) => answer?.outcome)).toEqual(['done', 'done']);
        expect(
          sql(`select visible_from = '${early}'::timestamptz from public.contributors
               where id = '${profile}'`),
        ).toBe('t');
      }
    });

    it('publishes under the profile that the person has, also while it is exchanged (NFR7.36)', async () => {
      let exchanged = 0;
      for (const [round, { id }] of writersWithProfiles(20).entries()) {
        const [text = ''] = waitingTexts(id, 1);
        const next = profileOf('En från förr', true);
        const connect = async () =>
          await one().rpc('editorial_connect_profile', { p_contributor: id, p_profile: next });
        const publish = async () => await calls.publish(other(), text);
        // Twice in a known order, where both have to wait. The rest at the same moment.
        let results = await (round === 0
          ? queued(text, [connect, publish])
          : round === 1
            ? queued(text, [publish, connect])
            : Promise.all([connect(), publish()]));
        if (round === 1) results = results.reverse();
        const [connecting, publishing] = results;
        if (!connecting || !publishing) throw new Error('A call is missing.');
        expect([connecting.error, publishing.error]).toEqual([null, null]);
        expect(publishing.data).toMatchObject({ outcome: 'done' });
        expect(['done', 'has_texts']).toContain(connecting.data.outcome);
        if (round < 2) expect(connecting.data.outcome).toBe(round === 0 ? 'done' : 'has_texts');
        if (connecting.data.outcome === 'done') exchanged += 1;
        expect(
          sql(`select p.contributor_id = c.profile_id and w.contributor_id = c.profile_id
                 and profile.visible_from <= now() and (c.profile_id = '${next}') = ${connecting.data.outcome === 'done'}
               from editorial.contributors c
               join editorial.articles w on w.from_contributor = c.id
               join public.articles p on p.id = w.id
               join public.contributors profile on profile.id = c.profile_id
               where c.id = '${id}'`),
        ).toBe('t');
      }
      times.push(`exchanged before publishing in ${exchanged} of 20`);
    });
  });

  it('shows the profile when the time of the first text has come (BR4.3)', async () => {
    const name = `Tora ${run}`;
    const slug = name.toLowerCase().replaceAll(' ', '-');
    const [writer] = writersWithProfiles(1);
    if (!writer) throw new Error('There is no writer.');
    sql(
      `update public.contributors set name = '${name}', slug = '${slug}' where id = '${writer.profile}'`,
    );
    const [id = ''] = waitingTexts(writer.id, 1);
    await as(editor, async () => {
      const setting = publishArticle(id, 1, 'schedule', tomorrow());
      expect(data(await timed('set a time', 1_000, setting))).toMatchObject({
        outcome: 'done',
        article: { state: 'scheduled' },
      });
    });
    expect(await isPublic(name)).toBe(false);
    expect((await getArticleBySlug(`vantar-${id}`)).ok).toBe(false);
    // As if the day had passed.
    sql(`update public.articles set published_at = now() - interval '1 second' where id = '${id}'`);
    expect(await isPublic(name)).toBe(true);
    expect(data(await getArticleBySlug(`vantar-${id}`))).toMatchObject({ contributor: { name } });
  });

  it('does nothing at all when the last step fails: returning and publishing (US4.2, US4.3)', async () => {
    const [writer] = writersWithProfiles(1);
    const [id = ''] = waitingTexts(writer?.id ?? '', 1);
    await as(editor, async () => {
      const give = () => decideOnText('return', id, 1, 'Skäl');
      const publish = () => publishArticle(id, 1, 'publish');
      for (const step of [give, publish]) {
        expect((await whileFailing<{ ok: boolean }>('insert', 'review_records', step)).ok).toBe(
          false,
        );
        expect(textState(id)).toBe('waiting');
        expect(sql(`select count(*) from public.articles where id = '${id}'`)).toBe('0');
      }
      expect((await articleOf(id)).revision).toBe(1);
      expect(data(await publish())).toMatchObject({ outcome: 'done' });
    });
  });

  describe("a contributor's own pictures (US3.1, US4.1, US5.4)", () => {
    const BUCKET = 'contributor-pictures';
    const picture = () => new Blob([`picture ${randomUUID()}`], { type: 'image/webp' });
    /** The name in the storage, from the address in a text. */
    const nameOf = (address: string) => address.slice('/bilder/'.length);
    const visitor = createClient(local.url, local.publicKey, noSession);

    const readersSee = async (address: string) => {
      const { status, headers } = await askPictures(nameOf(address));
      expect(headers.get('x-torgny-pictures')).toBe(status === 200 ? 'shown' : 'none');
      return status === 200;
    };
    const opens = async (client: SupabaseClient, address: string) =>
      (await client.storage.from(BUCKET).download(nameOf(address))).error === null;
    /** Whether whoever is signed in to the tool can open it there. */
    const toolOpens = async (address: string) => (await getPicture(address)).ok;
    const everyFile = () =>
      sql(`select name from storage.objects where bucket_id = '${BUCKET}'`)
        .split('\n')
        .filter(Boolean);
    let before: string[] = [];
    beforeAll(() => {
      before = everyFile();
    });
    afterAll(async () => {
      const added = everyFile().filter((name) => !before.includes(name));
      if (added.length === 0) return;
      expect((await admin.storage.from(BUCKET).remove(added)).error).toBeNull();
      expect(everyFile()).toEqual(before);
    });
    const files = (id: string) =>
      Number(
        sql(`select count(*) from storage.objects
             where bucket_id = '${BUCKET}' and name like '${id}/%'`),
      );

    /** A saved draft, with as many pictures as asked for. The signed-in person is its writer. */
    async function draftWithPictures(writer: Writer, count: number, words = 'Ett ord.') {
      const text = { contributorId: writer.id, id: randomUUID() };
      const content: TextContent = {
        ...EMPTY_TEXT,
        language: 'sv',
        headline: `Bilder ${run}`,
        standfirst: 'Kort.',
        body: words,
        suggestedSection: 'eu',
      };
      const save = async (revision: number | null, what: TextContent) => {
        const saved = data(await saveOwnText({ ...text, revision, content: what }));
        if (saved.outcome !== 'saved') throw new Error(saved.outcome);
        return saved.text.revision;
      };
      await save(null, content);
      const addresses: string[] = [];
      for (let nr = 0; nr < count; nr += 1) {
        const added = await timed(
          'add a picture',
          3_000,
          addPicture(writer.id, text.id, picture()),
        );
        const outcome = data(added);
        if (outcome.outcome !== 'stored') throw new Error(outcome.outcome);
        addresses.push(outcome.address);
      }
      const inText = (used: string[]) =>
        [words, ...used.map((address) => `![En bild](${address})`)].join('\n\n');
      return { id: text.id, content, addresses, inText, save };
    }
    const submit = async (writer: Writer, id: string, revision: number) =>
      expect(data(await submitOwnText(writer.id, id, revision))).toMatchObject({
        outcome: 'submitted',
      });
    /** Tries to replace, move, copy and delete a file, and to make a link to it. It must stay as it is. */
    async function cannotChange(client: SupabaseClient, address: string) {
      const name = nameOf(address);
      const bucket = client.storage.from(BUCKET);
      const fileNow = async () => (await admin.storage.from(BUCKET).download(name)).data?.text();
      const before = await fileNow();
      expect(before).toMatch(/^picture /);
      const other = `${name.split('/')[0]}/${randomUUID()}.webp`;
      expect((await bucket.upload(name, picture(), { upsert: true })).error).not.toBeNull();
      expect((await bucket.update(name, picture())).error).not.toBeNull();
      expect((await bucket.move(name, other)).error).not.toBeNull();
      // Deleting what one may not delete is no error, but nothing is deleted.
      expect((await bucket.remove([name])).data ?? []).toEqual([]);
      expect(await fileNow()).toBe(before);
    }

    it('are closed until the text is public, and then only those that it shows (pictures BR2.1 to BR2.5)', async () => {
      const writer = await writerWithProfile(`Bella ${run}`);
      const stranger = await contributor('Någon annan');
      const former = await anotherEditor();
      const formerEditor = await signedInElsewhere(former);
      sql(`select editorial.remove_editor('${former.email}')`);
      const others = [visitor, stranger.client, formerEditor];
      const nobodyElseOpens = async (address: string) => {
        for (const client of others) expect(await opens(client, address)).toBe(false);
        expect(await readersSee(address)).toBe(false);
      };

      const draft = await as(writer.account, async () => {
        const made = await draftWithPictures(writer, 3);
        const [lead = '', inBody = '', unused = ''] = made.addresses;
        const revision = await made.save(1, {
          ...made.content,
          body: made.inText([inBody]),
          leadImageUrl: lead,
          leadImageAlt: 'En skola',
        });
        for (const address of made.addresses) expect(await toolOpens(address)).toBe(true);
        return { ...made, lead, inBody, unused, revision };
      });
      const { id, lead, inBody, unused } = draft;
      await as(editor, async () => {
        for (const address of draft.addresses) expect(await toolOpens(address)).toBe(false);
      });
      for (const address of draft.addresses) await nobodyElseOpens(address);
      await cannotChange(writer.client, lead);

      await as(writer.account, () => submit(writer, id, draft.revision));
      await cannotChange(writer.client, lead);
      const changed = await as(editor, async () => {
        expect(await toolOpens(lead)).toBe(true);
        expect(await toolOpens(inBody)).toBe(true);
        // Added, but not in the text when it was submitted.
        expect(await toolOpens(unused)).toBe(false);
        const opened = await articleOf(id);
        expect(opened.content).toMatchObject({ leadImageUrl: lead, leadImageAlt: 'En skola' });
        const saved = data(
          await saveArticle({
            id,
            revision: opened.revision,
            content: { ...opened.content, body: 'Ett ord.' },
            slugProposed: false,
          }),
        );
        if (saved.outcome !== 'saved') throw new Error(saved.outcome);
        // Taken away by the editor, who can still see what the contributor sent.
        expect(await toolOpens(inBody)).toBe(true);
        return saved.article.revision;
      });
      for (const address of draft.addresses) await nobodyElseOpens(address);

      await as(editor, async () => {
        const setting = publishArticle(id, changed, 'schedule', tomorrow());
        expect(data(await setting)).toMatchObject({ outcome: 'done' });
      });
      for (const address of draft.addresses) await nobodyElseOpens(address);
      // As if the day had passed.
      sql(
        `update public.articles set published_at = now() - interval '1 second' where id = '${id}'`,
      );
      const shown = await timed('show a picture', 1_000, askPictures(nameOf(lead)));
      expect(shown.status).toBe(200);
      expect(shown.headers.get('content-type')).toBe('image/webp');
      expect(await shown.text()).toMatch(/^picture /);
      expect(await readersSee(inBody)).toBe(false);
      expect(await readersSee(unused)).toBe(false);
      // The storage itself stays closed, also for a picture that is public on the site.
      for (const client of others) expect(await opens(client, lead)).toBe(false);
      await cannotChange(writer.client, lead);
      expect(await visitor.storage.from(BUCKET).createSignedUrl(nameOf(lead), 60)).toMatchObject({
        data: null,
      });
      await as(writer.account, async () =>
        expect(data(await deleteOwnText(writer.id, id, draft.revision))).toEqual({
          outcome: 'once_public',
        }),
      );
    });

    it('stay closed when somebody adds a wide rule to the shared storage (pictures NFR3.6)', async () => {
      const writer = await contributor('Den som har en bild');
      const stranger = await contributor('Den som är nyfiken');
      const { id, addresses } = await as(writer.account, () => draftWithPictures(writer, 1));
      const [address = ''] = addresses;
      sql(`create policy wide_in_test on storage.objects for all to anon, authenticated
             using (true) with check (true)`);
      try {
        // Otherwise this would prove nothing: the rule does open the other storage.
        const other = `${randomUUID()}.webp`;
        const added = await visitor.storage.from('images').upload(other, picture());
        expect(added.error).toBeNull();
        for (const client of [visitor, stranger.client]) {
          expect(await opens(client, address)).toBe(false);
          expect((await client.storage.from(BUCKET).list(id)).data ?? []).toEqual([]);
          await cannotChange(client, address);
          const mine = `${id}/${randomUUID()}.webp`;
          const adding = await client.storage.from(BUCKET).upload(mine, picture());
          expect(adding.error).not.toBeNull();
        }
        await cannotChange(writer.client, address);
      } finally {
        sql('drop policy wide_in_test on storage.objects');
      }
      expect(files(id)).toBe(1);
    });

    it('are deleted with a returned text, and nothing is left of it (pictures BR6.1 to BR6.5)', async () => {
      const word = `ovanligt${run}`;
      const writer = await writerWithProfile('Den som raderar');
      const kept = await as(writer.account, async () => {
        const made = await draftWithPictures(writer, 2);
        const [used = ''] = made.addresses;
        await made.save(1, { ...made.content, body: made.inText([used]) });
        return made;
      });
      const doomed = await as(writer.account, async () => {
        const made = await draftWithPictures(writer, 2, `Ett ${word} ord.`);
        const content = { ...made.content, headline: `En ${word} rubrik` };
        const body = made.inText(made.addresses);
        await submit(writer, made.id, await made.save(1, { ...content, body }));
        return made;
      });
      await as(editor, async () => {
        const { revision } = await articleOf(doomed.id);
        const comment = `Vad betyder ${word}?`;
        expect(data(await decideOnText('return', doomed.id, revision, comment))).toEqual({
          outcome: 'done',
        });
      });
      expect(tablesWith(word)).toEqual(
        expect.arrayContaining([
          'editorial.articles',
          'editorial.contributor_texts',
          'editorial.review_records',
        ]),
      );
      await as(writer.account, async () => {
        const own = data(await getOwnText(doomed.id));
        const revision = own?.revision ?? 0;
        const remove = (which: number) => deleteOwnText(writer.id, doomed.id, which);
        expect(data(await remove(revision - 1))).toMatchObject({ outcome: 'conflict' });
        const deleting = timed('delete a text', 1_000, remove(revision));
        expect(data(await deleting)).toEqual({ outcome: 'deleted' });
        expect(data(await remove(revision))).toEqual({ outcome: 'not_found' });
        expect(await toolOpens(doomed.addresses[0] ?? '')).toBe(false);
      });
      expect(tablesWith(word)).toEqual([]);

      // The files go the next time that nothing uses them. Those that are used, or new, are left.
      expect([files(doomed.id), files(kept.id)]).toEqual([2, 2]);
      const long = "now() - interval '2 days'";
      sql(`update editorial.picture_cleanings set began = ${long}, succeeded = null`);
      const clean = () =>
        askPictures('', { method: 'POST', body: JSON.stringify({ action: 'clean' }) });
      expect((await clean()).status).toBe(202);
      expect([files(doomed.id), files(kept.id)]).toEqual([0, 2]);
      const [used = '', unused = ''] = kept.addresses;
      sql(`update storage.objects set created_at = ${long} where name like '${kept.id}/%'`);
      // Not again on the same day, whoever asks.
      await clean();
      expect(files(kept.id)).toBe(2);
      sql(`update editorial.picture_cleanings set began = ${long}, succeeded = ${long}`);
      await clean();
      expect(await opens(writer.client, used)).toBe(true);
      expect(await opens(writer.client, unused)).toBe(false);
      const late = await askPictures('', {
        method: 'POST',
        body: JSON.stringify({ action: 'late' }),
      });
      expect(await late.json()).toEqual({ late: false });
    });

    it('go with a text that is deleted and submitted at the same moment, or stay with it (pictures NFR7)', async () => {
      const writer = await contributor('Den som ångrar sig snabbt');
      const outcomes: string[] = [];
      for (let round = 0; round < 10; round += 1) {
        const id = randomUUID();
        const own = { p_contributor: writer.id, p_id: id };
        const save = { ...own, p_revision: null, p_content: wholeText };
        expect((await writer.client.rpc('contributor_save', save)).error).toBeNull();
        const calls = [
          async () => await writer.client.rpc('contributor_delete', { ...own, p_revision: 1 }),
          async () => await writer.client.rpc('contributor_submit', { ...own, p_revision: 1 }),
        ];
        const inOrder = round % 2 === 1 ? calls.reverse() : calls;
        const answers = await Promise.all(inOrder.map((call) => call()));
        expect(answers.map(({ error }) => error)).toEqual([null, null]);
        const said = answers.map(({ data: answer }) => String(answer.outcome)).sort();
        expect([
          ['deleted', 'not_found'],
          ['state_changed', 'submitted'],
        ]).toContainEqual(said);
        const isDeleted = said.includes('deleted');
        expect(textState(id)).toBe(isDeleted ? '' : 'waiting');
        const articles = sql(`select count(*) from editorial.articles where id = '${id}'`);
        expect(articles).toBe(isDeleted ? '0' : '1');
        outcomes.push(isDeleted ? 'deleted' : 'submitted');
      }
      times.push(`deleted and submitted at once: ${outcomes.join(', ')}`);
    });

    it('a text is deleted while its writer gets another profile, 20 times (pictures NFR7)', async () => {
      const writer = await writerWithProfile('Den som får en ny profil');
      const colleague = await signedInElsewhere(await anotherEditor());
      const profiles = [profileOf('Den ena profilen'), profileOf('Den andra profilen')];
      for (let round = 0; round < 20; round += 1) {
        const [id = ''] = waitingTexts(writer.id, 1);
        const values = { p_id: id, p_revision: 1, p_comment: 'Skäl' };
        expect((await colleague.rpc('editorial_return', values)).data).toMatchObject({
          outcome: 'done',
        });
        const revision = Number(
          sql(`select revision from editorial.contributor_texts where id = '${id}'`),
        );
        const profile = profiles[round % 2];
        const calls = [
          async () =>
            await writer.client.rpc('contributor_delete', {
              p_contributor: writer.id,
              p_id: id,
              p_revision: revision,
            }),
          async () =>
            await colleague.rpc('editorial_connect_profile', {
              p_contributor: writer.id,
              p_profile: profile,
            }),
        ];
        const inOrder = round % 4 < 2 ? calls : calls.reverse();
        const answers = await Promise.all(inOrder.map((call) => call()));
        expect(answers.map(({ error }) => error)).toEqual([null, null]);
        expect(answers.map(({ data: answer }) => String(answer.outcome)).sort()).toEqual([
          'deleted',
          'done',
        ]);
        expect(textState(id)).toBe('');
        expect(sql(`select profile_id from editorial.contributors where id = '${writer.id}'`)).toBe(
          profile,
        );
      }
    });

    it('are at most 50 in a text and 100 in a day, also after a draft is deleted (pictures BR1.3)', async () => {
      const writer = await contributor('Den som har många bilder');
      const account = sql(
        `select account_id from editorial.contributors where id = '${writer.id}'`,
      );
      /** Files as the storage notes them, but without anything in them. */
      const fill = (id: string, count: number) =>
        sql(`insert into storage.objects (bucket_id, name, owner_id)
             select '${BUCKET}', '${id}/' || gen_random_uuid() || '.jpg', '${account}'
             from generate_series(1, ${count})`);
      const direct = (id: string) =>
        writer.client.storage.from(BUCKET).upload(`${id}/${randomUUID()}.webp`, picture());
      await as(writer.account, async () => {
        const first = await draftWithPictures(writer, 0);
        fill(first.id, 49);
        const add = async (id: string) => data(await addPicture(writer.id, id, picture())).outcome;
        expect(await add(first.id)).toBe('stored');
        expect(await add(first.id)).toBe('text_full');
        // The storage counts for itself, whatever the page asked first.
        expect((await direct(first.id)).error).not.toBeNull();

        const second = await draftWithPictures(writer, 0);
        fill(second.id, 49);
        expect(await add(second.id)).toBe('stored');
        const third = await draftWithPictures(writer, 0);
        expect(await add(third.id)).toBe('day_full');
        expect(data(await deleteOwnText(writer.id, first.id, 1))).toEqual({ outcome: 'deleted' });
        expect(await add(third.id)).toBe('day_full');
        expect((await direct(third.id)).error).not.toBeNull();
      });
    });

    it('are shown by the real function, which says nothing about one that does not exist', async () => {
      const made = await network(
        `${local.url}/functions/v1/pictures/${randomUUID()}/${randomUUID()}.jpg`,
      );
      expect(made.status).toBe(404);
      expect(made.headers.get('x-torgny-pictures')).toBe('none');
      expect(made.headers.get('cache-control')).toBe('no-store');
    });
  });

  describe('after the decision (US4.5, US5.3, US5.4)', () => {
    const OUR_MAILBOX = 'torgny-magasin@auctum.se';
    interface SentMail {
      to: string;
      subject: string;
      text: string;
      /** What the mail service refuses a second copy by. */
      mark: string;
    }
    /** One run of the function `mail`, where a stand-in answers for the mail service. Gives what it was given. */
    async function runMail(
      reply: (mail: SentMail) => Response | Promise<Response> = () => new Response('{}'),
    ): Promise<SentMail[]> {
      const given: SentMail[] = [];
      const { response, work } = await handleMailRequest(
        new Request(`${local.url}/functions/v1/mail`, {
          method: 'POST',
          body: JSON.stringify({ action: 'send' }),
        }),
        {
          repository: createMailRepository(admin),
          key: () => 'a stand-in for the key',
          fetch: async (_address, init) => {
            const { to, subject, text } = JSON.parse(String(init?.body));
            const mark = new Headers(init?.headers).get('Idempotency-Key') ?? '';
            const mail = { to: to[0], subject, text, mark };
            given.push(mail);
            return await reply(mail);
          },
          log: { info: () => undefined, error: () => undefined },
        },
      );
      expect(response.status).toBe(202);
      await work?.();
      return given;
    }
    // Other tests put e-mails in the queue too, and nothing sends them here.
    const emptyQueue = () => void sql('delete from editorial.outgoing_mail');
    beforeEach(emptyQueue);
    afterAll(emptyQueue);

    /** A call that must answer within a second (after NFR7.84). */
    async function quick<T>(what: string, work: Promise<T>): Promise<T> {
      const result = await timed(what, 1_000, work);
      expect(times.at(-1)).not.toContain('SLOWER');
      return result;
    }
    const rpc = async (client: SupabaseClient, name: string, args: Record<string, unknown>) => {
      const { data: answer, error } = await client.rpc(name, args);
      expect(error).toBeNull();
      return answer as { outcome: string };
    };
    const count = (query: string) => Number(sql(`select count(*) from ${query}`));
    const articleRevision = (id: string) =>
      Number(sql(`select revision from editorial.articles where id = '${id}'`));
    const textRevision = (id: string) =>
      Number(sql(`select revision from editorial.contributor_texts where id = '${id}'`));
    const kindsOf = (id: string) =>
      sql(`select string_agg(kind, ',' order by id) from editorial.review_records
           where text_id = '${id}'`);

    /** Saves a text in the tool and submits it. The signed-in person is its writer. */
    async function sendIn(writer: Writer, id: string, headline: string) {
      const own = data(await getOwnText(id));
      const content: TextContent = {
        ...EMPTY_TEXT,
        language: 'sv',
        headline,
        standfirst: 'Kort.',
        body: 'Ett ord.',
        suggestedSection: 'eu',
      };
      const revision = own?.revision ?? null;
      const saved = data(await saveOwnText({ contributorId: writer.id, id, revision, content }));
      if (saved.outcome !== 'saved') throw new Error(saved.outcome);
      expect(data(await submitOwnText(writer.id, id, saved.text.revision))).toMatchObject({
        outcome: 'submitted',
      });
    }
    /** The signed-in editor publishes, or sets a time. Gives the address. */
    async function accept(id: string, publishAt?: string): Promise<string> {
      const action = publishAt ? 'schedule' : 'publish';
      const revision = (await articleOf(id)).revision;
      const answer = data(
        await quick('publish or set a time', publishArticle(id, revision, action, publishAt)),
      );
      if (answer.outcome !== 'done') throw new Error(answer.outcome);
      return answer.article.content.slug;
    }
    const takeDown = async (id: string) =>
      data(await quick('take down', unpublishArticle(id, articleRevision(id))));
    async function publishedText(writer: Writer, headline: string) {
      const id = randomUUID();
      await as(writer.account, () => sendIn(writer, id, headline));
      return { id, slug: await as(editor, () => accept(id)) };
    }

    it('sends each e-mail once, in the language of whoever it is for, and keeps nothing personal', async () => {
      const writer = await writerWithProfile(`Mejla ${run}`);
      sql(`update editorial.contributors set message_language = 'en' where id = '${writer.id}'`);
      const id = randomUUID();
      const headline = `Om mejl ${run}`;
      const sent: SentMail[] = [];
      const send = async () => sent.push(...(await runMail()));

      await as(writer.account, () => sendIn(writer, id, headline));
      await send();
      await as(editor, async () => {
        const { revision } = await articleOf(id);
        expect(data(await decideOnText('return', id, revision, 'En hemlig kommentar.'))).toEqual({
          outcome: 'done',
        });
      });
      await send();
      await as(writer.account, () => sendIn(writer, id, headline));
      await send();
      const slug = await as(editor, () => accept(id));
      await send();
      expect(await runMail()).toEqual([]);

      const theirs = writer.account.email;
      expect(sent.map(({ to, subject }) => [to, subject])).toEqual([
        [OUR_MAILBOX, 'En text väntar på beslut'],
        [theirs, 'Your text has a comment'],
        [OUR_MAILBOX, 'En text väntar på beslut'],
        [theirs, 'Your text is published'],
      ]);
      for (const { text } of sent) {
        expect(text).toContain(headline);
        expect(text).not.toContain('hemlig');
        expect(text).not.toContain('Test Editor');
      }
      expect(sent[0]?.text).toContain(`/redaktion/inkommet/${id}`);
      expect(sent[1]?.text).toContain(`/redaktion/texter/${id}`);
      expect(sent[3]?.text).toContain(`/articles/${slug}`);
      expect(new Set(sent.map(({ mark }) => mark)).size).toBe(4);
      expect(
        count(`editorial.outgoing_mail where sent_at is not null
               and num_nonnulls(recipient, headline, contributor_name, article_address) = 0`),
      ).toBe(4);
    });

    it('takes a text off every public page, and gives it back as readers saw it (BR3.1, BR3.4, BR3.6)', async () => {
      const writer = await writerWithProfile(`Nere ${run}`);
      const word = `Nedtagen${run}`;
      const { id, slug } = await publishedText(writer, `${word} text`);
      const visitor = createClient(local.url, local.publicKey, noSession);
      const isIn = (articles: { slug: string }[]) =>
        articles.some((article) => article.slug === slug);
      const readersFind = async () => ({
        page: (await getArticleBySlug(slug)).ok,
        list: isIn(data(await listArticles()).articles),
        search: isIn(data(await listArticles({ q: word })).articles),
        saved: data(await getSavedArticles([slug])).length > 0,
        database: (await visitor.from('articles').select('id').eq('id', id)).data?.length === 1,
      });
      expect(await readersFind()).toEqual({
        page: true,
        list: true,
        search: true,
        saved: true,
        database: true,
      });

      await runMail();
      await as(editor, async () => {
        const opened = await articleOf(id);
        const content = { ...opened.content, headline: `${word}, ändrad i efterhand` };
        const request = { id, revision: opened.revision, content, slugProposed: false };
        expect(data(await saveArticle(request))).toMatchObject({ outcome: 'saved' });
        expect(await takeDown(id)).toMatchObject({
          outcome: 'done',
          wasPublic: true,
          article: {
            state: 'draft',
            content: { headline: `${word} text`, slug },
            submission: { state: 'draft', contributorState: 'unchanged', hasAccess: true },
          },
        });
      });
      expect(await readersFind()).toEqual({
        page: false,
        list: false,
        search: false,
        saved: false,
        database: false,
      });
      expect(JSON.stringify(data(await getHome()))).not.toContain(slug);

      expect(await runMail()).toMatchObject([
        { to: writer.account.email, subject: 'Din text är inte publicerad' },
      ]);
      await as(writer.account, async () => {
        const isTold = { state: 'draft', takeDownUnseen: true, oncePublic: true };
        const listed = data(await quick("the contributor's texts", listOwnTexts()));
        expect(listed).toMatchObject([{ id, ...isTold, record: { kind: 'taken_down' } }]);
        expect(listed[0]?.takenDownAt).toBeTruthy();
        const own = data(await getOwnText(id));
        expect(own).toMatchObject({ ...isTold, content: { headline: `${word} text` } });
        const opening = quick('say that a text was opened', markOpened(writer.id, id));
        expect(data(await opening)).toBe('done');
        // No new version, so the page can go on and save.
        expect(data(await getOwnText(id))).toMatchObject({
          takeDownUnseen: false,
          revision: own?.revision,
        });
      });
    });

    it('is published again as it is, or first changed by the contributor, who then has it alone (BR4.1, BR4.3, BR4.8)', async () => {
      const writer = await writerWithProfile(`Åter ${run}`);
      const { id, slug } = await publishedText(writer, `Igen ${run}`);
      await as(editor, async () => {
        await takeDown(id);
        expect((await getArticleBySlug(slug)).ok).toBe(false);
        expect(await accept(id)).toBe(slug);
        expect((await getArticleBySlug(slug)).ok).toBe(true);
        await takeDown(id);
      });
      expect(kindsOf(id)).toBe('submitted,accepted,taken_down,accepted,taken_down');

      const before = articleRevision(id);
      await as(writer.account, async () => {
        const own = data(await getOwnText(id));
        if (!own) throw new Error('The contributor does not have the text.');
        const content = { ...own.content, body: `Bara skribentens ord ${run}.` };
        const request = { contributorId: writer.id, id, revision: own.revision, content };
        expect(data(await quick('go on with a text', saveOwnText(request)))).toMatchObject({
          outcome: 'saved',
        });
      });
      await as(editor, async () => {
        expect(data(await publishArticle(id, before, 'publish'))).toMatchObject({
          outcome: 'state_changed',
          contributorState: 'working',
        });
        expect(data(await getEditorialArticle(id))).toBeNull();
        const records = data(await quick('earlier decisions', getRecords(id)));
        expect(records).toMatchObject({ headline: `Igen ${run}`, contributorState: 'working' });
        expect(JSON.stringify(records)).not.toContain('Bara skribentens ord');
        const listed = data(await listEditorialArticles()).find((article) => article.id === id);
        expect(listed).toMatchObject({ headline: `Igen ${run}`, contributorState: 'working' });
      });
      await as(writer.account, async () => {
        const revision = textRevision(id);
        expect(data(await submitOwnText(writer.id, id, revision))).toMatchObject({
          outcome: 'submitted',
        });
      });
      await as(editor, async () =>
        expect(await articleOf(id)).toMatchObject({
          content: { slug, body: `Bara skribentens ord ${run}.` },
          submission: { state: 'waiting', oncePublic: true },
        }),
      );
    });

    it('loses its time, or is taken down when the time passes meanwhile (BR3.2, BR3.3)', async () => {
      const writer = await writerWithProfile(`Tid ${run}`);
      const [early, late] = [randomUUID(), randomUUID()];
      await as(writer.account, async () => {
        await sendIn(writer, early, `Före ${run}`);
        await sendIn(writer, late, `Precis ${run}`);
      });
      await as(editor, async () => {
        await accept(early, tomorrow());
        expect(await takeDown(early)).toMatchObject({ outcome: 'done', wasPublic: false });
        await accept(late, tomorrow());
      });
      expect(kindsOf(early)).toBe('submitted,accepted,time_cancelled');

      // The call begins before the time, and waits for somebody else until it has passed.
      const holder = spawn('psql', [
        local.database,
        '-c',
        `begin; select 1 from editorial.articles where id = '${late}' for update; select pg_sleep(30); commit;`,
      ]);
      const hasPassed = () =>
        sql(`select published_at <= now() from public.articles where id = '${late}'`) === 't';
      try {
        const holds = "pg_stat_activity where wait_event = 'PgSleep'";
        await vi.waitFor(() => expect(count(holds)).toBe(1), { timeout: 10_000 });
        const revision = articleRevision(late);
        await as(editor, async () => {
          sql(`update public.articles set published_at = now() + interval '2 seconds'
               where id = '${late}'`);
          const answering = unpublishArticle(late, revision);
          await vi.waitFor(() => expect(count('pg_locks where not granted')).toBe(1));
          expect(hasPassed()).toBe(false);
          await vi.waitFor(() => expect(hasPassed()).toBe(true), { timeout: 5_000 });
          sql(
            `select pg_terminate_backend(pid) from pg_stat_activity where wait_event = 'PgSleep'`,
          );
          expect(data(await answering)).toMatchObject({ outcome: 'done', wasPublic: true });
        });
      } finally {
        holder.kill();
      }
      expect(kindsOf(late)).toBe('submitted,accepted,taken_down');
      expect(
        sql(`select first_published_at is not null from editorial.articles where id = '${late}'`),
      ).toBe('t');
      expect((await runMail()).map(({ subject }) => subject)).toEqual([
        'Din text är inte publicerad',
        'Din text är inte publicerad',
      ]);
    });

    it('is archived and restored, and leaves the archive when the contributor goes on (BR3.5, BR4.4)', async () => {
      const writer = await writerWithProfile(`Arkiv ${run}`);
      const { id, slug } = await publishedText(writer, `Arkiverad ${run}`);
      await runMail();
      await as(editor, async () => {
        const archive = async () =>
          data(await quick('archive', archiveArticle(id, articleRevision(id))));
        expect(await archive()).toMatchObject({ outcome: 'done', article: { archived: true } });
        expect((await getArticleBySlug(slug)).ok).toBe(false);
        const restoring = quick('restore', restoreArticle(id, articleRevision(id)));
        expect(data(await restoring)).toMatchObject({
          outcome: 'done',
          article: { archived: false, state: 'draft' },
        });
        expect(await archive()).toMatchObject({ outcome: 'done' });
      });
      expect(kindsOf(id)).toBe('submitted,accepted,taken_down');
      expect(await runMail()).toMatchObject([{ subject: 'Din text är inte publicerad' }]);

      await as(writer.account, () => sendIn(writer, id, `Tillbaka ${run}`));
      expect(
        sql(`select string_agg(action || ' ' || (actor is null), ',' order by at, id)
             from editorial.article_removals where article_id = '${id}'`),
      ).toBe('archived false,restored false,archived false,restored true');
      await as(editor, async () =>
        expect(await articleOf(id)).toMatchObject({
          archived: false,
          content: { headline: `Tillbaka ${run}` },
          submission: { state: 'waiting' },
        }),
      );
    });

    it('is deleted for good by an administrator, unless the contributor has gone on (BR5.1)', async () => {
      const administrator = await anotherEditor();
      sql(`select editorial.allow_admin('${administrator.email}', true)`);
      const word = `rarord${run}`;
      const writer = await writerWithProfile('Den vars text raderas');
      const { id } = await publishedText(writer, `Ett ${word}`);
      const archive = () =>
        as(editor, async () =>
          expect(data(await archiveArticle(id, articleRevision(id)))).toMatchObject({
            outcome: 'done',
          }),
        );
      const remove = async () =>
        data(await quick('delete for good', deleteArticle(id, articleRevision(id))));

      await archive();
      expect(await as(editor, remove)).toEqual({ outcome: 'not_allowed' });
      await as(writer.account, async () => {
        const own = data(await getOwnText(id));
        if (!own) throw new Error('The contributor does not have the text.');
        const content = { ...own.content, body: `Mer om ${word}.` };
        const request = { contributorId: writer.id, id, revision: own.revision, content };
        expect(data(await saveOwnText(request))).toMatchObject({ outcome: 'saved' });
      });
      expect(await as(administrator, remove)).toMatchObject({
        outcome: 'state_changed',
        contributorState: 'working',
      });
      await as(writer.account, () => sendIn(writer, id, `Ett ${word}`));
      await as(editor, () => accept(id));
      await archive();

      expect(tablesWith(word)).toEqual(
        expect.arrayContaining([
          'editorial.contributor_texts',
          'editorial.outgoing_mail',
          'editorial.review_records',
          'public.articles',
        ]),
      );
      expect(await as(administrator, remove)).toEqual({ outcome: 'done', imagesLeft: false });
      expect(tablesWith(word).sort()).toEqual([
        'editorial.article_removals',
        'editorial.deleted_slugs',
      ]);
      await as(writer.account, async () => {
        expect(data(await getOwnText(id))).toBeNull();
        const text = { contributorId: writer.id, id, revision: 3 };
        expect(data(await saveOwnText({ ...text, content: EMPTY_TEXT }))).toEqual({
          outcome: 'not_found',
        });
      });
    });

    it('does not send an e-mail that a newer decision replaces during the run (BR2.5)', async () => {
      const colleague = await signedInElsewhere(await anotherEditor());
      const writer = await writerWithProfile('Den som får två besked');
      const [first = ''] = waitingTexts(writer.id, 1);
      const [second = ''] = waitingTexts(writer.id, 1);
      const decided: string[] = [];
      const sent = await runMail(async () => {
        if (decided.length === 0) {
          const values = { p_id: second, p_revision: 1, p_comment: 'Skäl' };
          decided.push((await rpc(colleague, 'editorial_return', values)).outcome);
        }
        return new Response('{}');
      });
      expect(decided).toEqual(['done']);
      expect(sent.map(({ subject }) => subject)).toEqual([
        'En text väntar på beslut',
        'Din text har fått en kommentar',
      ]);
      expect(sent[0]?.text).toContain(first);
      expect(sent[1]?.text).toContain(second);
      expect(
        count(`editorial.outgoing_mail where given_up_at is not null and sent_at is null`),
      ).toBe(1);
    });

    it('never sends an e-mail twice or more than 20 when two runs go at once, 20 times (BR2.4, BR2.6)', async () => {
      const people = writersWithProfiles(9).map(({ id }) => id);
      const eager = people[0];
      for (let round = 0; round < 20; round += 1) {
        // 12 decisions, one submitted text from each of the nine people, and five more from the first of them.
        sql(`delete from editorial.outgoing_mail;
             insert into editorial.outgoing_mail (kind, contributor_id, language, recipient, headline, contributor_name)
               select 'returned', '${eager}'::uuid, 'sv', 'x@example.org', 'x', null from generate_series(1, 12)
               union all select 'submitted', id, 'sv', 'x@example.org', 'x', 'x'
                 from unnest('{${people.join(',')}}'::uuid[]) as id
               union all select 'submitted', '${eager}', 'sv', 'x@example.org', 'x', 'x' from generate_series(1, 5)`);
        const marks = (await Promise.all([runMail(), runMail()])).flat().map(({ mark }) => mark);
        expect(marks).toHaveLength(20);
        expect(new Set(marks).size).toBe(20);
        const submitted =
          "editorial.outgoing_mail where sent_at is not null and kind = 'submitted'";
        expect(count(submitted)).toBeLessThanOrEqual(10);
        expect(count(`${submitted} and contributor_id = '${eager}'`)).toBeLessThanOrEqual(3);
      }
    });

    /** Submits a new text, lets something happen, and then takes the text back and deletes it. */
    async function submitAndRegret(writer: Writer, meanwhile: () => Promise<unknown>) {
      const own = { p_contributor: writer.id, p_id: randomUUID() };
      const step = async (name: string, args: Record<string, unknown> = {}) =>
        (await rpc(writer.client, name, { ...own, ...args })).outcome;
      const saving = step('contributor_save', { p_revision: null, p_content: wholeText });
      expect(await saving).toBe('saved');
      expect(await step('contributor_submit', { p_revision: 1 })).toBe('submitted');
      await meanwhile();
      expect(await step('contributor_take_back')).toBe('taken_back');
      const revision = textRevision(own.p_id);
      expect(await step('contributor_delete', { p_revision: revision })).toBe('deleted');
    }

    it('gives one person at most 3 e-mails however often they submit, and others still get theirs (ND R-01)', async () => {
      const writer = await contributor('Den som skickar in om och om igen');
      const sent: SentMail[] = [];
      for (let round = 0; round < 10; round += 1) {
        await submitAndRegret(writer, async () => sent.push(...(await runMail())));
      }
      expect(sent).toHaveLength(3);
      expect(sent.every(({ to }) => to === OUR_MAILBOX)).toBe(true);
      expect(count(`editorial.outgoing_mail where failure = 'person_limit'`)).toBe(7);

      const [other] = writersWithProfiles(1);
      const [text = ''] = waitingTexts(other?.id ?? '', 1);
      const theirs = await runMail();
      expect(theirs).toHaveLength(1);
      expect(theirs[0]?.text).toContain(text);
    });

    it('sends what an editor decides, while several people submit and regret over and over', async () => {
      const people = [];
      for (let nr = 1; nr <= 4; nr += 1) people.push(await contributor(`Ivrig ${nr}`));
      const patient = await writerWithProfile('Den som väntar på besked');
      const [text = ''] = waitingTexts(patient.id, 1);
      const sent: SentMail[] = await runMail();
      expect(sent).toHaveLength(1);

      const colleague = await signedInElsewhere(await anotherEditor());
      const deciding = { p_id: text, p_revision: 1, p_comment: 'Skäl' };
      let decided = '';
      for (let round = 0; round < 4; round += 1) {
        await Promise.all(
          people.map((writer) =>
            submitAndRegret(writer, async () => sent.push(...(await runMail()))),
          ),
        );
        // When the ten for submitted texts have been used up.
        if (round === 3) decided = (await rpc(colleague, 'editorial_return', deciding)).outcome;
      }
      expect(decided).toBe('done');
      expect(sent.filter(({ to }) => to === OUR_MAILBOX)).toHaveLength(10);
      expect(await runMail()).toMatchObject([
        { to: patient.account.email, subject: 'Din text har fått en kommentar' },
      ]);
    });

    it('tries again when the mail service has failed, and gives up after three days (BR2.3)', async () => {
      const [writer] = writersWithProfiles(1);
      waitingTexts(writer?.id ?? '', 1);
      const later = () =>
        sql(`update editorial.outgoing_mail set tried_at = tried_at - interval '1 hour'`);
      const failure = () => sql('select failure from editorial.outgoing_mail');
      const tried = [...(await runMail(() => new Response(null, { status: 500 })))];
      expect(failure()).toBe('http_500');
      // Not again until an hour has passed.
      expect(await runMail()).toEqual([]);
      later();
      tried.push(...(await runMail(() => Promise.reject(new Error('no answer')))));
      expect(failure()).toBe('unreachable');
      later();
      tried.push(...(await runMail()));
      expect(tried).toHaveLength(3);
      // The same request each time, so that the mail service can refuse a second copy.
      expect(new Set(tried.map((mail) => JSON.stringify(mail))).size).toBe(1);
      expect(count('editorial.outgoing_mail where sent_at is not null and failure is null')).toBe(
        1,
      );

      // The function `mail` is never called for this one. The database gives it up by itself.
      waitingTexts(writer?.id ?? '', 1);
      sql(`update editorial.outgoing_mail set created_at = now() - interval '3 days 1 minute'
           where sent_at is null`);
      const repository = createMailRepository(admin);
      expect(await repository.waiting()).toBe(true);
      sql('select editorial.retry_mail()');
      expect(await repository.waiting()).toBe(false);
      expect(
        count(`editorial.outgoing_mail where given_up_at is not null
               and num_nonnulls(recipient, headline, contributor_name) = 0`),
      ).toBe(1);
    });

    it('lets one of two people act when they act at the same moment, 20 times (NFR7.77)', async () => {
      const [one, other] = [
        await signedInElsewhere(await anotherEditor()),
        await signedInElsewhere(await anotherEditor()),
      ];
      const writer = await writerWithProfile('Den som skriver samtidigt');
      const saveOwn = (id: string, headline: string) =>
        rpc(writer.client, 'contributor_save', {
          p_contributor: writer.id,
          p_id: id,
          p_revision: textRevision(id),
          p_content: { ...wholeText, headline },
        });
      const saveAsEditor = (id: string, headline: string) => {
        const row = sql(`select to_jsonb(w) from editorial.articles w where id = '${id}'`);
        return rpc(one, 'editorial_save', {
          p_id: id,
          p_revision: articleRevision(id),
          p_article: { ...(JSON.parse(row) as Record<string, unknown>), headline },
        });
      };
      const takeAway = (id: string) =>
        rpc(other, 'editorial_unpublish', { p_id: id, p_revision: articleRevision(id) });
      const publish = (id: string) => {
        const args = { p_id: id, p_revision: articleRevision(id), p_action: 'publish' };
        return rpc(other, 'editorial_publish', args);
      };
      const inTheText = (id: string) =>
        sql(`select headline from editorial.contributor_texts where id = '${id}'`);
      const inTheArticle = (id: string) =>
        sql(`select headline from editorial.articles where id = '${id}'`);
      const firsts: string[] = [];

      for (const [round, id] of waitingTexts(writer.id, 20).entries()) {
        const isTurned = round % 2 === 1;
        const atOnce = async (...steps: (() => Promise<{ outcome: string }>)[]) => {
          const answers = await Promise.all((isTurned ? steps.reverse() : steps).map((go) => go()));
          return (isTurned ? answers.reverse() : answers).map(({ outcome }) => outcome);
        };
        expect((await publish(id)).outcome).toBe('done');

        // A save and a taking down. The contributor cannot save what is public, and has an old version afterwards.
        const isEditors = round % 4 < 2;
        const save = isEditors ? saveAsEditor : saveOwn;
        const [saved, taken] = await atOnce(
          () => save(id, 'Ändrad'),
          () => takeAway(id),
        );
        if (saved === 'saved') {
          expect([isEditors, taken]).toEqual([true, 'conflict']);
          expect([inTheArticle(id), inTheText(id)]).toEqual(['Ändrad', 'Väntar']);
          expect((await takeAway(id)).outcome).toBe('done');
        } else {
          expect(taken).toBe('done');
          expect(['conflict', 'state_changed']).toContain(saved);
        }
        expect([textState(id), inTheArticle(id), inTheText(id)]).toEqual([
          'draft',
          'Väntar',
          'Väntar',
        ]);

        // Two saves of the draft that both can change.
        const [editors, theirs] = await atOnce(
          () => saveAsEditor(id, 'Redaktörens'),
          () => saveOwn(id, 'Skribentens'),
        );
        if (editors === 'saved') {
          expect(theirs).toBe('conflict');
          expect([inTheArticle(id), inTheText(id)]).toEqual(['Redaktörens', 'Redaktörens']);
        } else {
          expect([editors, theirs]).toEqual(['state_changed', 'saved']);
          expect([inTheArticle(id), inTheText(id)]).toEqual(['Väntar', 'Skribentens']);
        }
        firsts.push(editors === 'saved' ? 'the editor' : 'the contributor');
      }
      times.push(`two saves of a text that was taken down, who was first: ${firsts.join(', ')}`);
    });

    it("cleans an editor's picture away with the text, unless it is used in one of six places (BR5.3)", async () => {
      const writer = await writerWithProfile('Den vars text har en bild');
      const id = randomUUID();
      const headline = `Med bild ${run}`;
      await as(writer.account, () => sendIn(writer, id, headline));
      const addresses = await as(editor, async () => {
        const added: string[] = [];
        for (let nr = 0; nr < 7; nr += 1) {
          const file = new Blob([`picture ${randomUUID()}`], { type: 'image/webp' });
          added.push(data(await uploadImage(file)));
        }
        const { revision, content } = await articleOf(id);
        const body = ['Ett ord.', ...added.map((address) => `![En bild](${address})`)].join('\n\n');
        const request = { id, revision, content: { ...content, body }, slugProposed: false };
        expect(data(await saveArticle(request))).toMatchObject({ outcome: 'saved' });
        expect(data(await decideOnText('return', id, revision + 1, 'Skäl'))).toEqual({
          outcome: 'done',
        });
        return added;
      });
      const names = addresses.map((address) => address.slice(address.lastIndexOf('/') + 1));
      const inStorage = () =>
        sql(`select name from storage.objects
             where bucket_id = 'images' and name in ('${names.join("','")}')`)
          .split('\n')
          .filter(Boolean);
      const onTheList = () =>
        count(`editorial.image_deletions where name in ('${names.join("','")}')`);
      try {
        await as(writer.account, async () => {
          const removing = quick('delete a text', deleteOwnText(writer.id, id, textRevision(id)));
          expect(data(await removing)).toEqual({ outcome: 'deleted' });
        });
        expect(inStorage()).toHaveLength(7);
        expect(
          count(`editorial.image_deletions
                 where name in ('${names.join("','")}') and requested_by is null`),
        ).toBe(7);

        // Somebody has used the first six since then, each in its own place.
        const [working, published, kept, theirs, portrait, ad, unused = ''] = addresses;
        const [ownId, publicId, textId] = [randomUUID(), randomUUID(), randomUUID()];
        const profile = `(select profile_id from editorial.contributors where id = '${writer.id}')`;
        sql(`insert into editorial.articles (id, slug, language, headline, body)
               values ('${ownId}', 'bild-${ownId}', 'sv', 'x', '${working}');
             insert into public.articles (id, slug, language, headline, body, status, contributor_id)
               values ('${publicId}', 'bild-${publicId}', 'sv', 'x', '${published}', 'draft', ${profile});
             insert into editorial.article_events (article_id, action, actor, content)
               select '${ownId}', 'published', user_id, jsonb_build_object('body', '${kept}')
               from editorial.editors limit 1;
             insert into editorial.contributor_texts (id, contributor_id, headline, body)
               values ('${textId}', '${writer.id}', 'x', '${theirs}');
             update public.contributors set portrait_url = '${portrait}', portrait_alt = 'x'
               where id = ${profile};
             insert into public.ads (sponsor_name, headline, link_url, image_url)
               values ('x', '${run}', 'https://example.org', '${ad}')`);
        const clean = async () => {
          sql(`update editorial.image_deletions set requested_at = now() - interval '2 hours';
               update editorial.picture_cleanings
                 set began = now() - interval '2 days', succeeded = null`);
          const init = { method: 'POST', body: JSON.stringify({ action: 'clean' }) };
          expect((await askPictures('', init)).status).toBe(202);
        };
        await clean();
        const unusedName = names[addresses.indexOf(unused)] ?? '';
        expect(inStorage().sort()).toEqual(names.filter((name) => name !== unusedName).sort());
        // It leaves the list when it has been seen that the file is gone.
        expect(onTheList()).toBe(1);
        await clean();
        expect(onTheList()).toBe(0);
        expect(inStorage()).toHaveLength(6);
        sql(`delete from editorial.article_events where article_id = '${ownId}';
             delete from editorial.articles where id = '${ownId}';
             delete from public.articles where id = '${publicId}';
             delete from editorial.contributor_texts where id = '${textId}';
             update public.contributors set portrait_url = null, portrait_alt = null
               where id = ${profile};
             delete from public.ads where headline = '${run}'`);
      } finally {
        await admin.storage.from('images').remove(names);
      }
    });

    it('lists 1,000 articles within a second (NFR7.84)', async () => {
      const [writer] = writersWithProfiles(1);
      const texts = `editorial.contributor_texts where contributor_id = '${writer?.id}'`;
      sql(`insert into editorial.contributor_texts (id, contributor_id, language, headline, state)
             select gen_random_uuid(), '${writer?.id}', 'sv', 'Text ' || n, 'draft' from generate_series(1, 500) as n;
           insert into editorial.articles (id, slug, language, headline, origin, from_contributor, held_by, accepted_at)
             select id, 'manga-' || id, 'sv', headline, 'contributor', contributor_id, 'contributor', now() from ${texts};
           insert into editorial.articles (slug, language, headline)
             select 'egna-${run}-' || n, 'sv', 'Egen ' || n from generate_series(1, 500) as n`);
      try {
        await as(editor, async () => {
          const listed = data(await quick('a list of 1,000 articles', listEditorialArticles()));
          expect(listed.length).toBeGreaterThanOrEqual(1_000);
        });
      } finally {
        sql(`delete from editorial.articles where slug like 'egna-${run}-%';
             select count(editorial.delete_text(id)) from ${texts}`);
      }
    });

    it('is asked for by the real function, which has nothing that has waited for long (BR2.9)', async () => {
      const response = await network(`${local.url}/functions/v1/mail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status' }),
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ waiting: false });
    });
  });

  /** Calls the real function over the network. */
  const askFunction = async (body: Record<string, string>, token = local.publicKey) => {
    const response = await network(accessAddress, {
      method: 'POST',
      headers: { apikey: local.publicKey, Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as unknown };
  };

  it('the real function answers about an unknown link, and refuses a visitor who invites', async () => {
    expect(await askFunction({ action: 'open', code: 'A'.repeat(43) })).toEqual({
      status: 200,
      body: { outcome: 'invalid' },
    });
    const invitation = { action: 'invite', id: randomUUID(), name: 'X', email: person().email };
    expect(await askFunction({ ...invitation, language: 'sv' })).toEqual({
      status: 401,
      body: { error: 'refused' },
    });
  });

  it('the real function says received about an address that nobody has (entry BR3.1)', async () => {
    const links = () =>
      sql(`select count(*) from editorial.access_links where purpose = 'password'`);
    const before = links();
    const unknown = { action: 'forgot', email: person().email, language: 'sv' };
    expect(await askFunction(unknown)).toEqual({ status: 200, body: { outcome: 'received' } });
    expect(links()).toBe(before);
  });

  it('the real function saves an invitation from an editor, and says that it was not sent (ID R-02)', async () => {
    const visitor = createClient(local.url, local.publicKey, noSession);
    const { data: signedIn } = await visitor.auth.signInWithPassword(editor);
    const id = randomUUID();
    const invitation = { action: 'invite', id, name: 'X', email: person().email, language: 'en' };
    expect(await askFunction(invitation, signedIn.session?.access_token)).toEqual({
      status: 200,
      body: { outcome: 'not_sent' },
    });
    expect(sql(`select failure from editorial.access_links where contributor_id = '${id}'`)).toBe(
      'no_key',
    );
  });

  // Last, since it uses up what is left of the day's invitations.
  it('sends 20 e-mails and no more when 21 are asked for at once (NFR9.1, NFR9.3)', async () => {
    const editorId = sql(`select id from auth.users where email = '${editor.email}'`);
    const count = () =>
      Number(sql(`select count(*) from editorial.code_mails where purpose = 'invitation'`));
    const used = count();
    expect(used).toBeLessThan(20);
    const answers = await Promise.all(
      Array.from({ length: 21 }, () =>
        around.repository.invite(
          editorId,
          { id: randomUUID(), name: 'X', email: person().email, language: 'sv' },
          `${randomUUID()}${randomUUID()}`.replaceAll('-', ''),
        ),
      ),
    );
    const outcomes = answers.map(({ outcome }) => outcome);
    expect(outcomes.sort()).toEqual([
      ...Array<string>(1 + used).fill('limit'),
      ...Array<string>(20 - used).fill('send'),
    ]);
    expect(count()).toBe(20);
  });
});
