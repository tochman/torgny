// The logic of the function `access`: an editor invites somebody to write for Torgny, and that person chooses
// a password with the link in the e-mail (US-0201). No Deno or Supabase imports: everything outside is given
// as a parameter, so that it can be tested without a network. Ids such as "writing BR2.4" are those of this
// work's rules.
//
// It never gives out a sign-in, and never says why a link does not work. An account that Torgny did not
// make for this very person is never changed or deleted.
import { invitationMail } from './accessMail.ts';
import type { AccessRepository, AccountService, Invitation, Prepared } from './accessRepository.ts';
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

/** Who is to be invited, or null when a field is not allowed (writing BR1.2). */
function toInvitation({ id, name, email, language }: Record<string, unknown>): Invitation | null {
  if (!isId(id) || typeof name !== 'string' || typeof email !== 'string') return null;
  if (language !== 'sv' && language !== 'en') return null;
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
  try {
    await around.repository.sent(fingerprint, failure);
  } catch (error) {
    around.log.error(`the result was not recorded: ${describe(error)}`);
  }
  return outcome(failure ? 'not_sent' : 'sent', { contributor, detail: failure ?? undefined });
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
 * answer to give, also when the address has an account that is somebody's own (writing BR2.5 to BR2.7).
 */
async function giveAccount(
  password: string,
  reserve: () => ReturnType<AccessRepository['reserve']>,
  accounts: AccountService,
): Promise<{ id: string; email: string; contributor: string } | Answer> {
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

const refusedPassword = (reason: string, contributor?: string): Answer => ({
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
    default:
      return INVALID;
  }
}

/** Answers one request, with one line in the log about how it went (writing NFR7.15). */
export async function handleAccessRequest(
  request: Request,
  around: AccessSurroundings,
): Promise<Response> {
  if (request.method !== 'POST') return Response.json({ error: 'method' }, { status: 405 });
  const started = Date.now();
  // Only our own words: what somebody sent is never logged.
  let action = 'unknown';
  const line = (result: string, contributor?: string | null, detail?: string) =>
    [
      action,
      result,
      contributor && `contributor=${contributor}`,
      detail && `(${detail})`,
      `ms=${Date.now() - started}`,
    ]
      .filter(Boolean)
      .join(' ');

  try {
    const content = await readContent(request, MAX_REQUEST_BYTES);
    action = ['invite', 'resend', 'open', 'use'].find((name) => name === content.action) ?? action;
    const { status, body, contributor, detail } = await ask(request, content, around);
    const result = body.outcome ?? body.error ?? '';
    // A limit that is reached or an e-mail that was not sent is something to look into.
    const level = ['not_sent', 'limit'].includes(result) ? 'error' : 'info';
    around.log[level](line(result, contributor, detail));
    return Response.json(body, { status });
  } catch (error) {
    around.log.error(line('failed', null, describe(error)));
    return Response.json({ error: 'internal' }, { status: 500 });
  }
}
