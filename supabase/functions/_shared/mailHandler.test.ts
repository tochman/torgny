import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type MailRepository, handleMailRequest } from './mailHandler';
import type { TextMail } from './textMail';

const KEY = 'NYCKELN';
const textMail = (id: string, changes: Partial<TextMail> = {}): TextMail => ({
  id,
  kind: 'returned',
  textId: 'text-1',
  language: 'sv',
  recipient: 'karin@example.org',
  headline: 'Hemlig rubrik',
  contributorName: null,
  publishAt: null,
  articleAddress: null,
  ...changes,
});

let queue: TextMail[];
/** What happens, in the order it happens. */
let steps: string[];
let logged: string[];
let key: string | undefined;
let repository: { [K in keyof MailRepository]: ReturnType<typeof vi.fn<MailRepository[K]>> };
let mailService: ReturnType<typeof vi.fn<typeof fetch>>;

async function ask(body: string, method = 'POST') {
  const { response, work } = await handleMailRequest(
    new Request('https://torgny.example.org/mail', { method, ...(method === 'POST' && { body }) }),
    {
      repository,
      key: () => key,
      fetch: mailService,
      log: { info: (message) => logged.push(message), error: (message) => logged.push(message) },
    },
  );
  return { status: response.status, body: (await response.json()) as unknown, work };
}
const run = async () => (await ask('{"action":"send"}')).work?.();
const marks = () =>
  mailService.mock.calls.map(
    ([, options]) => (options?.headers as Record<string, string>)['Idempotency-Key'],
  );

beforeEach(() => {
  queue = [];
  steps = [];
  logged = [];
  key = KEY;
  repository = {
    next: vi.fn<MailRepository['next']>(async () => {
      const mail = queue.shift() ?? null;
      steps.push(`take ${mail?.id ?? 'nothing'}`);
      return mail;
    }),
    result: vi.fn<MailRepository['result']>(async (id, failure) => {
      steps.push(`record ${id} ${failure ?? 'sent'}`);
    }),
    waiting: vi.fn<MailRepository['waiting']>(async () => false),
  };
  mailService = vi.fn<typeof fetch>(async () => {
    steps.push('send');
    return Response.json({ id: 'mail-1' });
  });
});

describe('mail: sending (US-0201, after BR2.3, BR2.4)', () => {
  it('answers at once, and then takes, sends and records one e-mail at a time', async () => {
    queue = [textMail('one'), textMail('two', { kind: 'declined' })];
    const { status, body, work } = await ask('{"action":"send"}');
    expect([status, body]).toEqual([202, { outcome: 'started' }]);
    expect(steps).toEqual([]);

    await work?.();
    expect(steps).toEqual([
      'take one',
      'send',
      'record one sent',
      'take two',
      'send',
      'record two sent',
      'take nothing',
    ]);
    // The kind is in the mark, so an e-mail that became another one is not taken for the same.
    expect(marks()).toEqual(['text-one-returned', 'text-two-declined']);
    expect(logged.at(-1)).toBe('the run is over: 2 sent');
  });

  it.each([429, 500, 503])('stops when the fault is the mail service: %s', async (status) => {
    queue = [textMail('one'), textMail('two')];
    mailService.mockResolvedValue(new Response(null, { status }));
    await run();
    expect(steps).toEqual(['take one', `record one http_${status}`]);
  });

  it('stops when the mail service does not answer, or there is no key', async () => {
    queue = [textMail('one'), textMail('two')];
    mailService.mockRejectedValueOnce(new Error('karin@example.org'));
    await run();
    expect(steps).toEqual(['take one', 'record one unreachable']);

    steps = [];
    key = undefined;
    await run();
    expect(steps).toEqual(['take two', 'record two no_key']);
    expect(mailService).toHaveBeenCalledTimes(1);
  });

  it('goes on when the fault is about one e-mail', async () => {
    queue = [textMail('one'), textMail('two')];
    mailService.mockResolvedValueOnce(new Response(null, { status: 422 }));
    await run();
    expect(steps).toEqual([
      'take one',
      'record one http_422',
      'take two',
      'send',
      'record two sent',
      'take nothing',
    ]);
    expect(logged.at(-1)).toBe('the run is over: 1 sent');
  });

  it('tries at most 20 in a run, whatever the database gives', async () => {
    repository.next.mockResolvedValue(textMail('again'));
    await run();
    expect(mailService).toHaveBeenCalledTimes(20);
  });

  it.each(['next', 'result'] as const)('survives a database that fails: %s', async (name) => {
    queue = [textMail('one'), textMail('two')];
    repository[name].mockRejectedValue(new Error('database error 57014'));
    await expect(run()).resolves.toBeUndefined();
    expect(logged).toContain('the run stopped: database error 57014');
    expect(repository.next).toHaveBeenCalledTimes(1);
  });

  it('logs nothing personal, whether it is sent or not (NFR4.19)', async () => {
    queue = [
      textMail('one', { kind: 'submitted', contributorName: 'Karin Holm' }),
      textMail('two'),
      textMail('three'),
    ];
    mailService
      .mockResolvedValueOnce(new Response('karin@example.org', { status: 422 }))
      .mockRejectedValueOnce(new Error('Hemlig rubrik'));
    await run();
    expect(logged).toEqual([
      'one was not sent: http_422',
      'two was not sent: unreachable',
      'the run is over: 0 sent',
    ]);
  });
});

describe('mail: other questions (NFR1.54)', () => {
  it.each([true, false])('says only whether something has waited: %s', async (waiting) => {
    repository.waiting.mockResolvedValue(waiting);
    expect(await ask('{"action":"status"}')).toEqual({
      status: 200,
      body: { waiting },
      work: undefined,
    });
    expect(repository.next).not.toHaveBeenCalled();
  });

  it('says that a fault is a fault, without the reason', async () => {
    repository.waiting.mockRejectedValue(new Error('database error 57014'));
    expect(await ask('{"action":"status"}')).toMatchObject({
      status: 500,
      body: { error: 'internal' },
    });
    expect(logged).toEqual(['request failed: database error 57014']);
  });

  it.each(['', '{}', 'null', '{"action":"next"}', `{"action":"send","x":"${'x'.repeat(2_000)}"}`])(
    'refuses anything else',
    async (body) => {
      expect(await ask(body)).toEqual({ status: 400, body: { error: 'invalid' }, work: undefined });
    },
  );

  it('refuses another method', async () => {
    expect(await ask('', 'GET')).toMatchObject({ status: 405, work: undefined });
  });
});
