import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTACT_EMAIL } from '../../../src/app/contact';
import {
  type ContactRepository,
  type ContactSurroundings,
  type SavedMessage,
  handleContactRequest,
} from './contactHandler';

const KEY = 'NYCKELN';
const ID = 'c1000000-0000-4000-8000-000000000001';
const WRITTEN = {
  reason: 'tip',
  message: 'Hemligt tips\nom något',
  name: 'Anna Ek',
  email: 'anna@example.se',
  language: 'sv',
} as const;
const SAVED: SavedMessage = { ...WRITTEN, id: ID, receivedAt: '2026-12-30T10:05:00.123456+00:00' };
const SENDING = { action: 'send', ...WRITTEN, website: '', elapsed: 3_000 };

let around: ContactSurroundings;
let repository: { [K in keyof ContactRepository]: ReturnType<typeof vi.fn<ContactRepository[K]>> };
let mailService: ReturnType<typeof vi.fn<typeof fetch>>;
let logged: string[];

async function ask(body: unknown, method = 'POST') {
  const request = new Request('https://torgny.example.org/contact', {
    method,
    ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
  const { response, work } = await handleContactRequest(request, around);
  return { status: response.status, body: (await response.json()) as unknown, work };
}
const sentMail = (call = 0) => {
  const [address, options] = mailService.mock.calls[call] ?? [];
  return {
    address,
    headers: options?.headers as Record<string, string>,
    mail: JSON.parse(String(options?.body)) as Record<string, unknown>,
  };
};

beforeEach(() => {
  logged = [];
  repository = {
    save: vi.fn<ContactRepository['save']>(async () => ({ outcome: 'saved', message: SAVED })),
    due: vi.fn<ContactRepository['due']>(async () => []),
    result: vi.fn<ContactRepository['result']>(async () => undefined),
    waiting: vi.fn<ContactRepository['waiting']>(async () => false),
  };
  mailService = vi.fn<typeof fetch>(async () => Response.json({ id: 'mail-1' }));
  around = {
    repository,
    key: () => KEY,
    fetch: mailService,
    log: { info: (message) => logged.push(message), error: (message) => logged.push(message) },
  };
});

describe('a message from the form (US-1013)', () => {
  it('FR3.2: is saved, confirmed, and then sent to the mailbox', async () => {
    const { status, body, work } = await ask(SENDING);
    expect([status, body]).toEqual([200, { outcome: 'received' }]);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(WRITTEN);
    expect(mailService).not.toHaveBeenCalled();

    await work?.();
    const { address, headers, mail } = sentMail();
    expect(address).toBe('https://api.resend.com/emails');
    expect(headers).toMatchObject({
      Authorization: `Bearer ${KEY}`,
      'Idempotency-Key': `contact-${ID}`,
    });
    expect(mail).toEqual({
      from: 'Torgny <torgny-magasin@inbox.auctum.se>',
      to: ['torgny-magasin@auctum.se'],
      reply_to: 'anna@example.se',
      subject: 'Kontaktformulär: Nyhetstips',
      text: [
        'Vad det gäller: Nyhetstips',
        'Namn: Anna Ek',
        'E-postadress: anna@example.se',
        'Språk: svenska',
        'Tid: 2026-12-30 11:05',
        '',
        'Hemligt tips',
        'om något',
      ].join('\n'),
    });
    expect(repository.result).toHaveBeenCalledExactlyOnceWith(ID, null);
    // The site and the function name the same mailbox.
    expect(mail.to).toEqual([CONTACT_EMAIL]);
  });

  it('FR3.3: has no reply address when none was given, and says so', async () => {
    repository.save.mockResolvedValue({
      outcome: 'saved',
      message: { ...SAVED, name: null, email: null, language: 'en' },
    });
    await (await ask({ ...SENDING, name: '', email: '', language: 'en' })).work?.();
    const { mail } = sentMail();
    expect(mail).not.toHaveProperty('reply_to');
    expect(mail.text).toContain(
      'Namn: inget angivet\nE-postadress: ingen angiven, så det går inte att svara\nSpråk: engelska\n',
    );
  });

  it('FR3.3: arrives also with an address that the mail service might not take', async () => {
    repository.save.mockResolvedValue({
      outcome: 'saved',
      message: { ...SAVED, email: 'åsa@example.se' },
    });
    await (await ask(SENDING)).work?.();
    expect(sentMail().mail).not.toHaveProperty('reply_to');
    expect(sentMail().mail.text).toContain('E-postadress: åsa@example.se');
  });

  it('FR2.4: is confirmed but not sent again when it is repeated', async () => {
    repository.save.mockResolvedValue({ outcome: 'repeated' });
    expect(await ask(SENDING)).toEqual({
      status: 200,
      body: { outcome: 'received' },
      work: undefined,
    });
  });

  it('FR4.2: is not saved when the limit is reached, which is said', async () => {
    repository.save.mockResolvedValue({ outcome: 'limit' });
    expect(await ask(SENDING)).toEqual({
      status: 200,
      body: { outcome: 'limit' },
      work: undefined,
    });
  });

  it.each([
    ['a filled in hidden field', { website: 'https://example.com' }],
    ['less than three seconds', { elapsed: 2_999 }],
  ])('FR4.1: is refused, not silently, with %s', async (_name, changes) => {
    expect(await ask({ ...SENDING, ...changes })).toEqual({
      status: 400,
      body: { error: 'refused' },
      work: undefined,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it.each([
    ['a field that is not valid', { ...SENDING, email: 'anna' }],
    ['no time', { ...SENDING, elapsed: undefined }],
    ['a hidden field that is not text', { ...SENDING, website: 1 }],
    ['an unknown action', { ...SENDING, action: 'read' }],
    ['no action', {}],
    ['nothing', 'null'],
    ['something else than JSON', 'x'],
    ['too much', { ...SENDING, more: 'x'.repeat(40_000) }],
  ])('FR3.1: is refused with %s, without asking the database', async (_name, body) => {
    expect(await ask(body)).toEqual({ status: 400, body: { error: 'invalid' }, work: undefined });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('takes the longest message that the form does', async () => {
    expect((await ask({ ...SENDING, message: '👋'.repeat(5_000) })).status).toBe(200);
    expect((await ask({ ...SENDING, message: '"'.repeat(5_000) })).status).toBe(200);
  });

  it('refuses other methods', async () => {
    expect((await ask(null, 'GET')).status).toBe(405);
  });
});

describe('when the e-mail cannot be sent (US-1013 FR3.4)', () => {
  it.each<[string, () => void]>([
    [
      'http_500',
      () => mailService.mockResolvedValue(new Response(WRITTEN.message, { status: 500 })),
    ],
    ['http_302', () => mailService.mockResolvedValue(new Response(null, { status: 302 }))],
    ['unreachable', () => mailService.mockRejectedValue(new Error(WRITTEN.message))],
    ['no_key', () => (around.key = () => ' ')],
  ])('records %s, and the visitor gets the same answer', async (failure, breakIt) => {
    breakIt();
    const { body, work } = await ask(SENDING);
    expect(body).toEqual({ outcome: 'received' });
    await work?.();
    expect(repository.result).toHaveBeenCalledExactlyOnceWith(ID, failure);
  });

  it('sends what is due again, as the same request, one failure not stopping the next', async () => {
    // Sent, but the database did not get to know.
    repository.result.mockRejectedValueOnce(new Error('database error 57014'));
    await (await ask(SENDING)).work?.();
    const other = { ...SAVED, id: 'c1000000-0000-4000-8000-000000000002' };
    repository.due.mockResolvedValue([SAVED, other]);
    mailService.mockResolvedValueOnce(new Response(null, { status: 429 }));

    const { status, body, work } = await ask({ action: 'retry' });
    expect([status, body]).toEqual([200, { outcome: 'started' }]);
    expect(mailService).toHaveBeenCalledTimes(1);
    await work?.();
    expect(sentMail(1)).toEqual(sentMail(0));
    expect(repository.result.mock.calls.slice(1)).toEqual([
      [ID, 'http_429'],
      [other.id, null],
    ]);
  });

  it('FR3.5: says only whether a message has waited too long', async () => {
    expect((await ask({ action: 'status' })).body).toEqual({ waiting: false });
    repository.waiting.mockResolvedValue(true);
    expect((await ask({ action: 'status' })).body).toEqual({ waiting: true });
  });

  it.each(['send', 'retry', 'status'])(
    'answers 500 when the database fails: %s',
    async (action) => {
      const down = new Error('database error 53300');
      repository.save.mockRejectedValue(down);
      repository.due.mockRejectedValue(down);
      repository.waiting.mockRejectedValue(down);
      expect(await ask({ ...SENDING, action })).toEqual({
        status: 500,
        body: { error: 'internal' },
        work: undefined,
      });
    },
  );
});

it('NFR2: never logs a message, a name, an address, the key or what the mail service says', async () => {
  await (await ask(SENDING)).work?.();
  mailService.mockResolvedValue(new Response(JSON.stringify(WRITTEN), { status: 422 }));
  await (await ask(SENDING)).work?.();
  mailService.mockRejectedValue(new Error(JSON.stringify(WRITTEN)));
  repository.result.mockRejectedValue(new Error('database error 57014'));
  await (await ask(SENDING)).work?.();
  await ask({ ...SENDING, website: WRITTEN.message });
  await ask({ ...SENDING, email: 'anna' });
  repository.save.mockResolvedValue({ outcome: 'limit' });
  await ask(SENDING);

  expect(logged).toEqual([
    `${ID} was sent`,
    `${ID} was not sent: http_422`,
    `${ID} was not sent: unreachable`,
    `${ID}: the result was not recorded: database error 57014`,
    'refused as a robot: hidden field',
    'refused: the limit is reached',
  ]);
});
