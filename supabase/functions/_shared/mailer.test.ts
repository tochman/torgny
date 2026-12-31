import { describe, expect, it, vi } from 'vitest';
import { type Mail, sendMail } from './mailer';

const MAIL: Mail = { from: 'a@example.org', to: ['b@example.org'], subject: 'Hej', text: 'Text' };

function answering(answer: () => Promise<Response>, key: string | undefined = 'NYCKELN') {
  const fetch = vi.fn<typeof globalThis.fetch>(answer);
  return { fetch, around: { key: () => key, fetch } };
}

// What the contact form sends with it is tested in contactHandler.test.ts.
describe('sending an e-mail (US-0201)', () => {
  it('gives it to the mail service once, with its mark and the key', async () => {
    const { fetch, around } = answering(async () => Response.json({ id: 'mail-1' }));
    expect(await sendMail(MAIL, 'mark-1', around)).toBeNull();
    const [address, options] = fetch.mock.calls[0] ?? [];
    expect(address).toBe('https://api.resend.com/emails');
    expect(options).toMatchObject({
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: 'Bearer NYCKELN', 'Idempotency-Key': 'mark-1' },
      body: JSON.stringify(MAIL),
    });
  });

  it.each([
    ['http_429', async () => new Response('b@example.org', { status: 429 })],
    ['http_302', async () => new Response(null, { status: 302 })],
    ['unreachable', () => Promise.reject(new Error('b@example.org'))],
  ])('answers with a code when it is not taken: %s', async (failure, answer) => {
    expect(await sendMail(MAIL, 'mark-1', answering(answer).around)).toBe(failure);
  });

  it.each([undefined, ' '])('asks nobody without a key', async (key) => {
    const { fetch, around } = answering(async () => new Response(), key ?? '');
    expect(await sendMail(MAIL, 'mark-1', around)).toBe('no_key');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('waits no longer than it may', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_address, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => reject(new Error('timeout')));
        }),
    );
    expect(await sendMail(MAIL, 'mark-1', { key: () => 'x', fetch }, 5)).toBe('unreachable');
  });
});
