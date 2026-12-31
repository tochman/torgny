// The logic of the function `mail`: sends the e-mails about contributors' texts that wait in the database (US-0201). No
// Deno or Supabase imports: everything outside is given as a parameter, so that it can be tested without a network.
//
// Anybody may call it. It can only be asked to send what already waits, and the database decides what that is and how
// many (public.mail_next), so calling it often sends nothing more.
import { readContent } from './contactHandler.ts';
import { type MailSurroundings, sendMail } from './mailer.ts';
import { type TextMail, toTextMail } from './textMail.ts';

const MAX_REQUEST_BYTES = 1_000;
/** As many as the database gives in a whole day. */
const MAX_IN_A_RUN = 20;
/** The fault is the mail service's and not the e-mail's, so the next one would fail too. */
const SERVICE_FAULT = /^(?:no_key|unreachable|http_429|http_5\d\d)$/;

export interface MailRepository {
  /** Takes the next e-mail to send. Nobody else gets it for 50 minutes. Null when there is none. */
  next(): Promise<TextMail | null>;
  /** Records that an e-mail was sent, or a code for why it was not. */
  result(id: string, failure: string | null): Promise<void>;
  /** Whether an e-mail has waited for more than two hours. */
  waiting(): Promise<boolean>;
}

export interface TextMailSurroundings extends MailSurroundings {
  repository: MailRepository;
  /** Only ever given ids, codes and numbers: never a name, an address or a headline (after NFR4.19). */
  log: { info(message: string): void; error(message: string): void };
}

export interface MailAnswer {
  response: Response;
  /** The sending, once the answer has been given. Never rejects. */
  work?: () => Promise<void>;
}

const answer = (status: number, body: Record<string, unknown>): MailAnswer => ({
  response: Response.json(body, { status }),
});

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

/** One e-mail at a time, each taken just before it is sent, so that one a new decision replaces is not sent. */
async function sendAll(around: TextMailSurroundings): Promise<void> {
  const { repository, log } = around;
  let sent = 0;
  try {
    for (let tried = 0; tried < MAX_IN_A_RUN; tried += 1) {
      const mail = await repository.next();
      if (!mail) break;
      // The kind is in the mark too: an e-mail about a time can become one about a published text.
      const failure = await sendMail(toTextMail(mail), `text-${mail.id}-${mail.kind}`, around);
      if (failure) log.error(`${mail.id} was not sent: ${failure}`);
      else log.info(`${mail.id} was sent`);
      await repository.result(mail.id, failure);
      if (!failure) sent += 1;
      else if (SERVICE_FAULT.test(failure)) break;
    }
  } catch (error) {
    // What was taken is given again in an hour, and the mail service knows it if it was sent.
    log.error(`the run stopped: ${describe(error)}`);
  }
  log.info(`the run is over: ${sent} sent`);
}

async function ask(request: Request, around: TextMailSurroundings): Promise<MailAnswer> {
  if (request.method !== 'POST') return answer(405, { error: 'method' });
  const { action } = await readContent(request, MAX_REQUEST_BYTES);
  switch (action) {
    case 'send':
      return { ...answer(202, { outcome: 'started' }), work: () => sendAll(around) };
    case 'status':
      return answer(200, { waiting: await around.repository.waiting() });
    default:
      return answer(400, { error: 'invalid' });
  }
}

/** Answers one request. The caller runs `work`, if there is any, after the answer. */
export async function handleMailRequest(
  request: Request,
  around: TextMailSurroundings,
): Promise<MailAnswer> {
  try {
    return await ask(request, around);
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return answer(500, { error: 'internal' });
  }
}
