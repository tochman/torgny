import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../index.html?raw';
import { LANGUAGE_STORAGE_KEY } from './i18n/language';
import { stubReducedMotion } from './test/render';

const invoke = vi.fn();
vi.mock('./resources/supabaseClient', () => ({
  getSupabaseClient: () => ({ functions: { invoke } }),
}));

const { App } = await import('./app/App');
const { SECTION_PAGES } = await import('./app/navigation');

const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? '';
const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

/** Opens an address as a browser does: first the script in index.html, then the app. */
function open(address: string) {
  window.history.replaceState(null, '', address);
  new Function(script)();
  const sent = window.torgnyEarly?.body;
  render(<App />);
  return sent;
}

const askedByApp = () =>
  invoke.mock.calls.map(([, options]) => JSON.stringify((options as { body: unknown }).body));

describe('the first request, sent by index.html (NFR3)', () => {
  beforeEach(() => {
    stubReducedMotion(true);
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fetchMock.mockReset().mockImplementation(() => Promise.resolve(Response.json({})));
    invoke.mockReset().mockResolvedValue({ data: {}, error: null });
  });
  afterEach(() => {
    cleanup();
    window.torgnyEarly = undefined;
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const pages = ['/', '/articles/en-artikel', ...SECTION_PAGES.map((section) => `/${section}`)];
  const cases = pages.flatMap((page) => [
    [page, 'sv'],
    [page, 'en'],
  ]);

  it.each(cases)('is used by %s in %s, so nothing is asked twice', async (page, language) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language!);
    const sent = open(page!);
    expect(sent).toBeDefined();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[1].body).toBe(sent);
    await waitFor(() => expect(window.torgnyEarly).toBeUndefined());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(askedByApp()).not.toContain(sent);
  });

  it.each([
    ['a server error', () => Promise.resolve(new Response('{}', { status: 500 }))],
    ['no connection', () => Promise.reject(new Error('offline'))],
    ['an unreadable answer', () => Promise.resolve(new Response('<html>'))],
  ])('is asked again by the app after %s', async (_, answer) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchMock.mockImplementation(answer);
    const sent = open('/eu');
    await waitFor(() => expect(askedByApp()).toContain(sent));
  });

  it('is asked again when the answer is old', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(60_000);
    const sent = open('/eu');
    await waitFor(() => expect(askedByApp()).toContain(sent));
  });

  it.each(['/eu?format=notice', '/sok', '/redaktion'])('is not sent from %s', (address) => {
    window.history.replaceState(null, '', address);
    new Function(script)();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
