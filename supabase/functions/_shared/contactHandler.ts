// The logic of the function `contact`: a visitor writes to Torgny with the form on the About page
// (US-1013). No Deno or Supabase imports: everything outside is given as a parameter, so that it can
// be tested without a network.
//
// Anybody may call it, so it is careful with what it does: it saves a message only after a strict
// check and within the database's limits, and it never gives a message back. The message is saved
// first and sent after the answer, so a mail service that is down loses nothing (FR3.2, FR3.4).
import { type ContactMessage, type ContactReason, checkContact } from './contactMessage.ts';

/** Room for a message of 5,000 characters, however many bytes each of them takes. */
const MAX_REQUEST_BYTES = 40_000;
/** Nobody reads the form and writes a message faster than this (FR4.1). */
const MIN_ELAPSED_MS = 3_000;
const SEND_TIMEOUT_MS = 10_000;

const MAIL_SERVICE = 'https://api.resend.com/emails';
const FROM = 'Torgny <torgny-magasin@inbox.auctum.se>';
/** The mailbox that the site also shows (src/app/contact.ts). */
const TO = 'torgny-magasin@auctum.se';

/** What the e-mail to Torgny says that it is about (FR3.3). */
const REASONS: Record<ContactReason, string> = {
  question: 'Allmän fråga',
  tip: 'Nyhetstips',
  error: 'Fel i en artikel',
  privacy: 'Personuppgifter',
  complaint: 'Klagomål',
  illegal: 'Olagligt innehåll',
};
const LANGUAGES = { sv: 'svenska', en: 'engelska' };

export interface SavedMessage extends ContactMessage {
  id: string;
  receivedAt: string;
}

export interface ContactRepository {
  save(
    message: ContactMessage,
  ): Promise<{ outcome: 'saved'; message: SavedMessage } | { outcome: 'repeated' | 'limit' }>;
  /** Takes the messages whose sending is to be tried again: nobody else gets them for an hour. */
  due(): Promise<SavedMessage[]>;
  /** Records that a message was sent, or a code for why it was not. */
  result(id: string, failure: string | null): Promise<void>;
  /** Whether a message has waited for more than two hours. */
  waiting(): Promise<boolean>;
}

/** Only ever given ids and codes: never a message, a name, an address or a key (NFR2). */
export interface ContactLog {
  info(message: string): void;
  error(message: string): void;
}

export interface ContactSurroundings {
  repository: ContactRepository;
  /** The key to the mail service, when one is set. */
  key: () => string | undefined;
  fetch: typeof fetch;
  log: ContactLog;
}

export interface ContactAnswer {
  response: Response;
  /** The sending, once the answer has been given. Never rejects. */
  work?: () => Promise<void>;
}

const answer = (status: number, body: Record<string, unknown>): ContactAnswer => ({
  response: Response.json(body, { status }),
});

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

/** Reads a request's body, but never more than the limit, whatever its headers say. */
async function readText(body: ReadableStream<Uint8Array> | null): Promise<string | null> {
  if (!body) return null;
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let text = '';
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > MAX_REQUEST_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text;
}

function readContent(body: string | null): Record<string, unknown> {
  try {
    return (JSON.parse(body ?? '') as Record<string, unknown> | null) ?? {};
  } catch {
    return {};
  }
}

/**
 * The e-mail to Torgny (FR3.3), made only from what is saved: a new attempt must be the same request,
 * or the mail service would not see that it already has the message (FR3.4).
 */
function toMail({ reason, message, name, email, language, receivedAt }: SavedMessage) {
  const time = new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Stockholm',
  }).format(new Date(receivedAt));
  return {
    from: FROM,
    to: [TO],
    subject: `Kontaktformulär: ${REASONS[reason]}`,
    text: [
      `Vad det gäller: ${REASONS[reason]}`,
      `Namn: ${name ?? 'inget angivet'}`,
      `E-postadress: ${email ?? 'ingen angiven, så det går inte att svara'}`,
      `Språk: ${LANGUAGES[language]}`,
      `Tid: ${time}`,
      '',
      message,
    ].join('\n'),
    // The mail service may refuse the whole e-mail for an address with letters such as å. Such an
    // address is then only in the text, so that the message arrives.
    ...(email && /^[!-~]+$/.test(email) && { reply_to: email }),
  };
}

/** Gives the message to the mail service: null when it has taken it, and otherwise a code. */
async function post(
  message: SavedMessage,
  key: string,
  { fetch }: ContactSurroundings,
): Promise<string | null> {
  try {
    const response = await fetch(MAIL_SERVICE, {
      method: 'POST',
      // A redirect comes back as its own status, and is then a failure.
      redirect: 'manual',
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        // The same message is sent only once within 24 hours, whatever went wrong afterwards (FR3.4).
        'Idempotency-Key': `contact-${message.id}`,
      },
      body: JSON.stringify(toMail(message)),
    });
    // Never read: the service's own words can quote the message (NFR2).
    await response.body?.cancel().catch(() => undefined);
    return response.ok ? null : `http_${response.status}`;
  } catch {
    return 'unreachable';
  }
}

/** Sends one message. However it goes, that is recorded, or the message is tried again in an hour. */
async function send(message: SavedMessage, around: ContactSurroundings): Promise<void> {
  const { repository, log } = around;
  const key = around.key()?.trim();
  const failure = key ? await post(message, key, around) : 'no_key';
  if (failure) log.error(`${message.id} was not sent: ${failure}`);
  else log.info(`${message.id} was sent`);
  try {
    await repository.result(message.id, failure);
  } catch (error) {
    log.error(`${message.id}: the result was not recorded: ${describe(error)}`);
  }
}

async function receive(
  content: Record<string, unknown>,
  around: ContactSurroundings,
): Promise<ContactAnswer> {
  const { repository, log } = around;
  const { website = '', elapsed } = content;
  const checked = checkContact(content);
  if (!checked.ok || typeof website !== 'string' || typeof elapsed !== 'number') {
    return answer(400, { error: 'invalid' });
  }
  // The field `website` is hidden, so only a robot fills it in (FR4.1).
  if (website !== '' || elapsed < MIN_ELAPSED_MS) {
    log.info(`refused as a robot: ${website !== '' ? 'hidden field' : 'too fast'}`);
    return answer(400, { error: 'refused' });
  }

  const saved = await repository.save(checked.message);
  if (saved.outcome === 'limit') {
    log.error('refused: the limit is reached');
    return answer(200, { outcome: 'limit' });
  }
  // A repeated message is already saved, and is sent as that one (FR2.4).
  const received = answer(200, { outcome: 'received' });
  return saved.outcome === 'saved'
    ? { ...received, work: () => send(saved.message, around) }
    : received;
}

async function ask(request: Request, around: ContactSurroundings): Promise<ContactAnswer> {
  if (request.method !== 'POST') return answer(405, { error: 'method' });
  const content = readContent(await readText(request.body));
  switch (content.action) {
    case 'send':
      return receive(content, around);
    case 'retry': {
      const due = await around.repository.due();
      return {
        ...answer(200, { outcome: 'started' }),
        // One after the other: the mail service only takes a few requests a second.
        work: async () => {
          for (const message of due) await send(message, around);
        },
      };
    }
    case 'status':
      return answer(200, { waiting: await around.repository.waiting() });
    default:
      return answer(400, { error: 'invalid' });
  }
}

/** Answers one request. The caller runs `work`, if there is any, after the answer. */
export async function handleContactRequest(
  request: Request,
  around: ContactSurroundings,
): Promise<ContactAnswer> {
  try {
    return await ask(request, around);
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return answer(500, { error: 'internal' });
  }
}
