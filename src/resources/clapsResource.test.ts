import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
const getLastingClient = vi.fn(() => ({ functions: { invoke } }));
vi.mock('./supabaseClient', () => ({ getLastingClient }));

const { getClaps, saveClaps, takeBackClaps } = await import('./clapsResource');

const answers = (data: unknown) => invoke.mockResolvedValue({ data, error: null });

describe('clapsResource (US-0311)', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    invoke.mockReset();
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => consoleError.mockRestore());

  it('asks for the total, saves and takes back, and waits at most 15 seconds (FR2.1, FR1.1, FR1.4)', async () => {
    answers({ outcome: 'open', total: 12 });
    expect(await getClaps('a-1')).toBe(12);
    answers({ outcome: 'saved', claps: 3, total: 15 });
    expect(await saveClaps('a-1', 'kod', 3)).toEqual({ claps: 3, total: 15 });
    answers({ outcome: 'taken_back', total: 12 });
    expect(await takeBackClaps('a-1', 'kod')).toEqual({ total: 12 });
    const timeout = 15_000;
    expect(invoke.mock.calls).toEqual([
      ['claps', { body: { action: 'get', article: 'a-1' }, timeout }],
      ['claps', { body: { action: 'save', article: 'a-1', code: 'kod', claps: 3 }, timeout }],
      ['claps', { body: { action: 'take_back', article: 'a-1', code: 'kod' }, timeout }],
    ]);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('says what readers meet when claps are off, and at the limit (FR4.3, FR5.5)', async () => {
    answers({ outcome: 'closed' });
    expect(await getClaps('a-1')).toBeUndefined();
    expect(await saveClaps('a-1', 'kod', 3)).toBe('failed');
    answers({ outcome: 'limit' });
    expect(await saveClaps('a-1', 'kod', 3)).toBe('limit');
    answers({ outcome: 'taken_back', total: null });
    expect(await takeBackClaps('a-1', 'kod')).toEqual({});
  });

  it.each<[string, () => void]>([
    [
      'the function fails',
      () => invoke.mockResolvedValue({ data: null, error: new Error('non-2xx status code') }),
    ],
    ['there is no connection', () => invoke.mockRejectedValue(new Error('Failed to fetch'))],
    ['the answer is not understood', () => answers('')],
    [
      'the site has no address to the service',
      () =>
        getLastingClient.mockImplementation(() => {
          throw new Error('Missing Supabase configuration');
        }),
    ],
  ])('never throws, and never logs the code, when %s (FR3.3, FR3.4)', async (_name, fail) => {
    fail();
    expect(await getClaps('a-1')).toBeUndefined();
    expect(await saveClaps('a-1', 'hemlig-kod', 3)).toBe('failed');
    expect(await takeBackClaps('a-1', 'hemlig-kod')).toBe('failed');
    expect(consoleError).toHaveBeenCalledTimes(3);
    expect(consoleError.mock.calls.flat().map(String).join(' ')).not.toContain('hemlig-kod');
  });
});
