// What a visitor can send with the contact form, and the check of it (US-1013 FR1.2, FR1.3, FR3.1).
// The form uses it to explain what is wrong, and the function `contact` to refuse it, so that both
// always have the same rules. No Deno, Supabase or browser imports here.

/** The reasons to write, in the order the form shows them. */
export const CONTACT_REASONS = [
  'question',
  'tip',
  'error',
  'privacy',
  'complaint',
  'illegal',
] as const;
export type ContactReason = (typeof CONTACT_REASONS)[number];

export interface ContactMessage {
  reason: ContactReason;
  message: string;
  name: string | null;
  email: string | null;
  /** The language that the visitor had the site in. */
  language: 'sv' | 'en';
}

/** The fields that a visitor fills in, in the order the form shows them. */
export const CONTACT_FIELDS = ['reason', 'message', 'name', 'email'] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

export type ContactProblem =
  | 'reason_missing'
  | 'message_missing'
  | 'message_too_long'
  | 'name_too_long'
  | 'email_invalid'
  /** Not text, or with characters that nobody types. */
  | 'not_allowed';
export type ContactProblems = Partial<Record<ContactField | 'language', ContactProblem>>;

const MAX_MESSAGE = 5_000;
const MAX_NAME = 100;
const MAX_EMAIL = 254;

const LINE_BREAK = /\r\n|[\r\v\f\u0085\u2028\u2029]/g;
/** Control characters and halves of characters, which the database cannot store as they are. */
const CONTROL = /[\p{Cc}\p{Cs}]/u;
const CONTROL_IN_TEXT = /[^\P{Cc}\n\t]|\p{Cs}/u;
// One address and nothing around it, because it becomes the e-mail's reply address (FR3.3).
const EMAIL =
  /^[^\s@<>,;:"()[\]\\.]+(?:\.[^\s@<>,;:"()[\]\\.]+)*@(?:[\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]{2,}$/u;

/** Characters as the database counts them: an emoji is one. */
const lengthOf = (text: string) => [...text].length;

/** The text without what surrounds it; empty when it was left out, and null when it is not text. */
function tidy(value: unknown): string | null {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value.replace(LINE_BREAK, '\n').trim() : null;
}

function problemWithMessage(text: string | null): ContactProblem | undefined {
  if (text === '') return 'message_missing';
  if (text === null || CONTROL_IN_TEXT.test(text)) return 'not_allowed';
  return lengthOf(text) > MAX_MESSAGE ? 'message_too_long' : undefined;
}

function problemWithName(text: string | null): ContactProblem | undefined {
  if (text === null || CONTROL.test(text)) return 'not_allowed';
  return lengthOf(text) > MAX_NAME ? 'name_too_long' : undefined;
}

function problemWithEmail(text: string | null): ContactProblem | undefined {
  if (text === '') return undefined;
  const valid =
    text !== null && lengthOf(text) <= MAX_EMAIL && !CONTROL.test(text) && EMAIL.test(text);
  return valid ? undefined : 'email_invalid';
}

/** Also for an address that is invited to write for Torgny (US-0201). */
export const isEmailAddress = (text: string) => text !== '' && !problemWithEmail(text);

/** The message as it is saved, or what is wrong with each field. */
export function checkContact(
  values: Record<string, unknown>,
): { ok: true; message: ContactMessage } | { ok: false; problems: ContactProblems } {
  const reason = CONTACT_REASONS.find((known) => known === values.reason);
  const language = (['sv', 'en'] as const).find((known) => known === values.language);
  const message = tidy(values.message);
  const name = tidy(values.name);
  const email = tidy(values.email);

  const problems: ContactProblems = {
    reason: reason ? undefined : 'reason_missing',
    message: problemWithMessage(message),
    name: problemWithName(name),
    email: problemWithEmail(email),
    language: language ? undefined : 'not_allowed',
  };
  if (!reason || !language || !message || Object.values(problems).some(Boolean)) {
    return { ok: false, problems };
  }
  return {
    ok: true,
    message: { reason, message, name: name || null, email: email || null, language },
  };
}
