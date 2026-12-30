import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
const getSupabaseClient = vi.fn(() => ({ functions: { invoke } }));
vi.mock('./supabaseClient', () => ({ getSupabaseClient }));

const { sendContactMessage } = await import('./contactResource');

const MESSAGE = {
  reason: 'tip',
  message: 'Hemligt tips',
  name: 'Anna Ek',
  email: 'anna@example.se',
  language: 'sv',
} as const;
const CHECK = { website: '', elapsed: 5_000 };

describe('contactResource (US-1013)', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    invoke.mockReset();
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => consoleError.mockRestore());

  it.each(['received', 'limit'] as const)(
    'sends the message, waits at most 15 seconds, and says how it went: %s (NFR4)',
    async (outcome) => {
      invoke.mockResolvedValue({ data: { outcome }, error: null });
      expect(await sendContactMessage(MESSAGE, CHECK)).toBe(outcome);
      expect(invoke).toHaveBeenCalledExactlyOnceWith('contact', {
        body: { action: 'send', ...MESSAGE, website: '', elapsed: 5_000 },
        timeout: 15_000,
      });
      expect(consoleError).not.toHaveBeenCalled();
    },
  );

  it.each<[string, () => void]>([
    [
      'the function refuses or fails',
      () => invoke.mockResolvedValue({ data: null, error: new Error('non-2xx status code') }),
    ],
    ['there is no connection', () => invoke.mockRejectedValue(new Error('Failed to fetch'))],
    ['the answer is not understood', () => invoke.mockResolvedValue({ data: '', error: null })],
    [
      'the site has no address to the service',
      () =>
        getSupabaseClient.mockImplementationOnce(() => {
          throw new Error('Missing Supabase configuration');
        }),
    ],
  ])(
    'says that it failed when %s, without logging the message (FR2.3, NFR2)',
    async (_name, fail) => {
      fail();
      expect(await sendContactMessage(MESSAGE, CHECK)).toBe('failed');
      expect(consoleError).toHaveBeenCalledOnce();
      expect(consoleError.mock.calls.flat().map(String).join(' ')).not.toMatch(
        /Hemligt|Anna|anna@/,
      );
    },
  );
});
