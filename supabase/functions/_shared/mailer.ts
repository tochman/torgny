// Gives an e-mail to the mail service, for the functions `contact` (US-1013) and `access` (US-0201). No
// Deno imports: the key and the network are given, so that it can be tested without either.

const MAIL_SERVICE = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 10_000;

export const MAIL_FROM = 'Torgny <torgny-magasin@inbox.auctum.se>';
/** The mailbox that the site also shows (src/app/contact.ts). */
export const MAILBOX = 'torgny-magasin@auctum.se';

export interface Mail {
  from: string;
  to: string[];
  subject: string;
  text: string;
  reply_to?: string;
}

export interface MailSurroundings {
  /** The key to the mail service, when one is set. */
  key: () => string | undefined;
  fetch: typeof fetch;
}

/**
 * Null when the mail service has taken the e-mail, and otherwise a code. Never throws. The same e-mail
 * with the same mark is sent only once within 24 hours, whatever went wrong afterwards.
 */
export async function sendMail(
  mail: Mail,
  mark: string,
  { key: readKey, fetch }: MailSurroundings,
  timeoutMs = SEND_TIMEOUT_MS,
): Promise<string | null> {
  const key = readKey()?.trim();
  if (!key) return 'no_key';
  try {
    const response = await fetch(MAIL_SERVICE, {
      method: 'POST',
      // A redirect comes back as its own status, and is then a failure.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': mark,
      },
      body: JSON.stringify(mail),
    });
    // Never read: the service's own words can quote the e-mail.
    await response.body?.cancel().catch(() => undefined);
    return response.ok ? null : `http_${response.status}`;
  } catch {
    return 'unreachable';
  }
}
