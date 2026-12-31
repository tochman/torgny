// The logic of the function `access`: an editor invites somebody to write for Torgny, and that person chooses
// a password with the link in the e-mail (US-0201). Anybody who can sign in to the tool can also ask for a new
// password. Every night it deletes the accounts of people whose personal data has been deleted. No Deno or
// Supabase imports: everything outside is given as a parameter, so that it can be tested without a network. Ids
// such as "writing BR2.4", "entry BR3.1" and "leaving BR3.8" are those of the rules of this work's first, second
// and sixth part.
//
// It never gives out a sign-in, and never says why a link does not work, or whether an address has an account.
// An invitation never changes or deletes an account that Torgny did not make for this very person. A link for a
// new password changes the password of the account that it was made for, and nothing else.
import { invitationMail, newPasswordMail } from './accessMail.ts';
import type {
  AccessRepository,
  AccountService,
  Invitation,
  Language,
  Prepared,
} from './accessRepository.ts';
import { readContent } from './contactHandler.ts';
import { isEmailAddress } from './contactMessage.ts';
import { type MailSurroundings, sendMail } from './mailer.ts';
import { passwordProblem } from './passwordRules.ts';

const MAX_REQUEST_BYTES = 4_096;
const MAX_NAME = 200;
/** What the check of the sign-in and the e-mail may take together (writing NFR7.1). */
const INVITING_MS = 10_000;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** 32 random bytes in base64url. */
const CODE = /^[A-Za-z0-9_-]{43}$/;
/** Control characters, such as line breaks, and halves of characters. */
const CONTROL = /[\p{Cc}\p{Cs}]/u;

/** Only ever given ids and codes: never a name, an address, a password or the code of a link. */
export interface AccessLog {
  info(message: string): void;
  error(message: string): void;
}

export interface AccessSurroundings extends MailSurroundings {
  repository: AccessRepository;
  accounts: AccountService;
  /** The id of the person that a sign-in belongs to, or null when it is not valid. */
  signedIn: (token: string) => Promise<string | null>;
  /** Keeps the function going until this is done, after the answer has been given. It never fails. */
  later: (work: Promise<void>) => void;
  log: AccessLog;
}

interface Answer {
  status: number;
  body: { outcome?: string; error?: string; [field: string]: unknown };
  /** For the log: whom it was about, and more about why. */
  contributor?: string | null;
  detail?: string;
}

const outcome = (name: string, more?: Omit<Answer, 'status' | 'body'>): Answer => ({
  status: 200,
  body: { outcome: name },
  ...more,
});
const INVALID: Answer = { status: 400, body: { error: 'invalid' } };

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

/** One line about something that is done. A limit that is reached or an e-mail that was not sent is an error. */
function writeLine(
  log: AccessLog,
  started: number,
  action: string,
  result: string,
  whom?: string | null,
  detail?: string | null,
) {
  const level = ['not_sent', 'limit', 'failed'].includes(result) ? 'error' : 'info';
  const words = [action, result, whom, detail && `(${detail})`, `ms=${Date.now() - started}`];
  log[level](words.filter(Boolean).join(' '));
}

async function fingerprintOf(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace('=', '');
}

const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);
const isLanguage = (value: unknown): value is Language => value === 'sv' || value === 'en';

/** Who is to be invited, or null when a field is not allowed (writing BR1.2). */
function toInvitation({ id, name, email, language }: Record<string, unknown>): Invitation | null {
  if (!isId(id) || typeof name !== 'string' || typeof email !== 'string') return null;
  if (!isLanguage(language)) return null;
  const tidy = { name: name.trim(), email: email.trim().toLowerCase() };
  if (tidy.name === '' || [...tidy.name].length > MAX_NAME || CONTROL.test(tidy.name)) return null;
  return isEmailAddress(tidy.email) ? { id, ...tidy, language } : null;
}

/** Asks the database for a link, and sends it. The person is saved however the sending goes (writing BR1.6). */
async function sendInvitation(
  request: Request,
  around: AccessSurroundings,
  contributor: string,
  prepare: (editor: string, fingerprint: string) => Promise<Prepared>,
): Promise<Answer> {
  const started = Date.now();
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  const editor = token ? await around.signedIn(token) : null;
  if (!editor) return { status: 401, body: { error: 'refused' } };
  const signInMs = Date.now() - started;

  const code = newCode();
  const fingerprint = await fingerprintOf(code);
  const prepared = await prepare(editor, fingerprint);
  if (prepared.outcome === 'refused') return { status: 403, body: { error: 'refused' } };
  if (prepared.outcome === 'invalid') return INVALID;
  if (prepared.outcome !== 'send') return { status: 200, body: { ...prepared }, contributor };

  const failure = await sendMail(
    invitationMail(prepared, code),
    `invitation-${fingerprint}`,
    around,
    Math.max(INVITING_MS - signInMs, 0),
  );
  await record(around, fingerprint, failure);
  return outcome(failure ? 'not_sent' : 'sent', { contributor, detail: failure ?? undefined });
}

/** The e-mail has gone or not, whether that can be recorded or not. */
async function record(
  { repository, log }: AccessSurroundings,
  fingerprint: string,
  failure: string | null,
) {
  try {
    await repository.sent(fingerprint, failure);
  } catch (error) {
    log.error(`the result was not recorded: ${describe(error)}`);
  }
}

/**
 * Sends a link for a new password, if the address has access (entry W4). Whoever asked has had the same answer
 * as everybody before anything is looked up here, and never gets to know how it went (entry BR3.1).
 */
async function sendNewPassword(email: string, language: Language, around: AccessSurroundings) {
  const started = Date.now();
  const line = (result: string, whom?: string, detail?: string | null) =>
    writeLine(around.log, started, 'forgot', result, whom, detail);
  try {
    const code = newCode();
    const fingerprint = await fingerprintOf(code);
    const prepared = await around.repository.forgot(email, language, fingerprint);
    if (prepared.outcome !== 'send') return line(prepared.outcome);
    const failure = await sendMail(
      newPasswordMail(prepared, code),
      `password-${fingerprint}`,
      around,
    );
    await record(around, fingerprint, failure);
    line(failure ? 'not_sent' : 'sent', `id=${prepared.id}`, failure);
  } catch (error) {
    line('failed', undefined, describe(error));
  }
}

function forgot({ email, language }: Record<string, unknown>, around: AccessSurroundings): Answer {
  if (typeof email !== 'string' || !isEmailAddress(email.trim()) || !isLanguage(language)) {
    return INVALID;
  }
  around.later(sendNewPassword(email.trim(), language, around));
  return outcome('received');
}

async function open(code: string, { repository }: AccessSurroundings): Promise<Answer> {
  if (!CODE.test(code)) return outcome('invalid', { detail: 'form' });
  const opened = await repository.open(await fingerprintOf(code));
  return outcome(opened.outcome, {
    contributor: opened.contributor_id,
    detail: opened.outcome === 'invalid' ? opened.reason : undefined,
  });
}

/**
 * Makes the account, or sets the password on one that an earlier try made and did not finish. Otherwise the
 * answer to give, also when the address has an account that is somebody's own (writing BR2.5 to BR2.7). With a
 * link for a new password the account is always the one that the link names (entry BR3.4).
 */
async function giveAccount(
  password: string,
  reserve: () => ReturnType<AccessRepository['reserve']>,
  accounts: AccountService,
): Promise<{ id: string; email: string; contributor: string | null } | Answer> {
  let taken = await reserve();
  if (taken.outcome === 'reserved' && taken.account === 'none') {
    const { contributor_id: contributor, email } = taken;
    const made = await accounts.make(email, password, contributor);
    if (made.outcome === 'made') return { id: made.id, email, contributor };
    if (made.outcome === 'refused') return refusedPassword('too_common', contributor);
    // It was made after we looked, perhaps by an earlier try that went on without us: look again.
    taken = await reserve();
  }
  if (taken.outcome !== 'reserved') {
    return outcome(taken.outcome, {
      contributor: taken.contributor_id,
      detail: taken.outcome === 'invalid' ? taken.reason : undefined,
    });
  }
  const { contributor_id: contributor, email, account, account_id: id } = taken;
  if (account !== 'ours' || !id) return outcome('account_exists', { contributor });
  return (await accounts.setPassword(id, password)) === 'done'
    ? { id, email, contributor }
    : refusedPassword('too_common', contributor);
}

const refusedPassword = (reason: string, contributor?: string | null): Answer => ({
  status: 200,
  body: { outcome: 'password_refused', reason },
  contributor,
  detail: reason,
});

/** Chooses a password with a link, which is used up only when everything has gone well (writing W3). */
async function choosePassword(
  code: string,
  password: string,
  { repository, accounts, log }: AccessSurroundings,
): Promise<Answer> {
  if (!CODE.test(code)) return outcome('invalid', { detail: 'form' });
  const problem = passwordProblem(password);
  if (problem) return refusedPassword(problem);

  const fingerprint = await fingerprintOf(code);
  const mark = crypto.randomUUID();
  let answer: Answer | undefined;
  try {
    const given = await giveAccount(
      password,
      () => repository.reserve(fingerprint, mark),
      accounts,
    );
    if ('status' in given) return (answer = given);

    const { id, email, contributor } = given;
    const finished = await repository.finish(fingerprint, mark, id);
    if (finished.outcome === 'done') {
      return (answer = { ...outcome('done', { contributor }), body: { outcome: 'done', email } });
    }
    // Only when the access has been removed meanwhile. Otherwise a new link finds the account (NFR1.12).
    if (finished.may_delete) await accounts.remove(id);
    return (answer = outcome('invalid', { contributor, detail: finished.reason }));
  } finally {
    // Then the person can try again at once. A link that is used up, or taken by another call, is left as
    // it is by the database.
    if (answer?.body.outcome !== 'done') {
      await repository
        .release(fingerprint, mark)
        .catch((error: unknown) => log.error(`the link was not released: ${describe(error)}`));
    }
  }
}

/**
 * Deletes the accounts of erased people that nobody uses, one at a time (leaving BR3.8). The database says which,
 * and says so again directly before each one. One that fails stops no other, and is on the list the next night.
 */
async function cleanAccounts({ repository, accounts, log }: AccessSurroundings) {
  const started = Date.now();
  try {
    for (const { contributor_id: contributor } of await repository.accountsToDelete()) {
      const line = (result: string, detail?: string) =>
        writeLine(log, started, 'clean', result, `contributor=${contributor}`, detail);
      try {
        const check = await repository.checkAccount(contributor);
        if (check.outcome !== 'delete') {
          line(check.outcome);
          continue;
        }
        await accounts.remove(check.account_id);
        await repository.accountDone(contributor);
        line('deleted');
      } catch (error) {
        line('failed', describe(error));
      }
    }
  } catch (error) {
    writeLine(log, started, 'clean', 'failed', null, describe(error));
  }
}

async function ask(
  request: Request,
  content: Record<string, unknown>,
  around: AccessSurroundings,
): Promise<Answer> {
  const { action, code, password, contributor_id: contributor } = content;
  switch (action) {
    case 'invite': {
      const invitation = toInvitation(content);
      // Somebody who may not invite gets to know that first, and nothing about the fields.
      return sendInvitation(request, around, invitation?.id ?? '', async (editor, fingerprint) =>
        invitation
          ? around.repository.invite(editor, invitation, fingerprint)
          : { outcome: 'invalid' },
      );
    }
    case 'resend':
      return sendInvitation(
        request,
        around,
        isId(contributor) ? contributor : '',
        async (editor, f) =>
          isId(contributor)
            ? around.repository.resend(editor, contributor, f)
            : { outcome: 'invalid' },
      );
    case 'open':
      return typeof code === 'string' ? open(code, around) : INVALID;
    case 'use':
      return typeof code === 'string' && typeof password === 'string'
        ? choosePassword(code, password, around)
        : INVALID;
    case 'forgot':
      return forgot(content, around);
    // Anybody may ask for these two. They give two yes or no, and do only what is due (leaving BR3.8, BR3.11).
    case 'status':
      return { status: 200, body: { ...(await around.repository.status()) } };
    case 'clean':
      around.later(cleanAccounts(around));
      return { status: 202, body: { outcome: 'started' } };
    default:
      return INVALID;
  }
}

/**
 * Answers one request, with one line in the log about how it went (writing NFR7.15). Asking for a new password
 * gives a second one when the work after the answer is done (entry NFR7.27).
 */
export async function handleAccessRequest(
  request: Request,
  around: AccessSurroundings,
): Promise<Response> {
  if (request.method !== 'POST') return Response.json({ error: 'method' }, { status: 405 });
  const started = Date.now();
  // Only our own words: what somebody sent is never logged.
  let action = 'unknown';
  const line = (result: string, contributor?: string | null, detail?: string) =>
    writeLine(
      around.log,
      started,
      action,
      result,
      contributor && `contributor=${contributor}`,
      detail,
    );

  try {
    const content = await readContent(request, MAX_REQUEST_BYTES);
    action =
      ['invite', 'resend', 'open', 'use', 'forgot', 'status', 'clean'].find(
        (name) => name === content.action,
      ) ?? action;
    const { status, body, contributor, detail } = await ask(request, content, around);
    line(body.outcome ?? body.error ?? '', contributor, detail);
    return Response.json(body, { status });
  } catch (error) {
    line('failed', null, describe(error));
    return Response.json({ error: 'internal' }, { status: 500 });
  }
}
