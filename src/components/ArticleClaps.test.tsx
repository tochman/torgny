import { act, fireEvent, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { CLAP_STORAGE_KEY, readOwnClaps, rememberClaps } from '../lib/clapMemory';
import type { SaveClapsResult } from '../resources/clapsResource';
import { makeArticle } from '../test/factories';
import { renderWithProviders } from '../test/render';

const resource = vi.hoisted(() => ({
  getClaps: vi.fn<(article: string) => Promise<number | undefined>>(),
  saveClaps: vi.fn<(article: string, code: string, claps: number) => Promise<SaveClapsResult>>(),
  takeBackClaps: vi.fn<(article: string, code: string) => Promise<{ total?: number } | 'failed'>>(),
}));
vi.mock('../resources/clapsResource', () => resource);
const { ArticleClaps } = await import('./ArticleClaps');

const article = makeArticle({
  id: 'b7000000-0000-4000-8000-000000000001',
  headline: 'Freedom',
  language: 'en',
});
const CODE = 'd7000000-0000-4000-8000-000000000001';
/** What others have given. The server below adds the reader's own. */
const OTHERS = 128;
let server: Record<string, number>;

const sum = () => OTHERS + Object.values(server).reduce((all, claps) => all + claps, 0);
/** An answer that comes when the test says so. */
function later<T>() {
  let answer!: (value: T) => void;
  const promise = new Promise<T>((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value: T) => act(async () => answer(value)) };
}
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

const icon = () => screen.getByTestId('claps-button');
const total = () => screen.queryByTestId('claps-total')?.textContent ?? '';
const bubble = () => screen.queryByTestId('claps-bubble-text')?.textContent ?? null;
const status = () => screen.getByTestId('claps-status').textContent;
const isFilled = () => screen.queryByTestId('claps-own-mark') !== null;
const clap = (times = 1) => {
  for (let n = 0; n < times; n += 1) fireEvent.click(icon());
};
const undo = () => fireEvent.click(screen.getByTestId('claps-undo'));
async function show() {
  const view = renderWithProviders(<ArticleClaps article={article} />);
  await pass(0);
  return view;
}

describe('ArticleClaps (US-0311)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    server = {};
    resource.getClaps.mockReset().mockImplementation(async () => sum());
    resource.saveClaps.mockReset().mockImplementation(async (_article, code, claps) => {
      server[code] = Math.max(server[code] ?? 0, claps);
      return { claps: server[code], total: sum() };
    });
    resource.takeBackClaps.mockReset().mockImplementation(async (_article, code) => {
      delete server[code];
      return { total: sum() };
    });
  });
  afterEach(() => vi.useRealTimers());

  it('shows only the icon and the total, and remembers nothing before the first clap (FR2.2, FR5.1)', async () => {
    await show();
    expect(icon()).toHaveAccessibleName('Applådera: Freedom');
    expect(screen.getByText(': Freedom')).toHaveAttribute('lang', 'en');
    expect(icon()).not.toHaveAccessibleDescription();
    expect(total()).toBe('128128 applåder');
    expect([isFilled(), bubble(), status()]).toEqual([false, null, '']);
    expect(window.localStorage.getItem(CLAP_STORAGE_KEY)).toBeNull();
  });

  it('shows no zero (FR2.2)', async () => {
    resource.getClaps.mockResolvedValue(0);
    await show();
    expect(total()).toBe('');
    clap();
    expect(total()).toBe('11 applåd');
  });

  it('writes the words and the numbers in English (NFR5)', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    resource.getClaps.mockResolvedValue(1339);
    await show();
    clap();
    expect(icon()).toHaveAccessibleName('Clap: Freedom');
    expect(total()).toBe('1,3401,340 claps');
    expect(screen.getByTestId('claps-undo')).toHaveAccessibleName('Undo. Take back my claps');
  });

  it('shows nothing when the total cannot be fetched or claps are off (FR3.4, FR4.3)', async () => {
    resource.getClaps.mockResolvedValue(undefined);
    await show();
    expect(screen.queryByTestId('claps')).not.toBeInTheDocument();
  });

  it('counts each press at once, and sends them together when the reader pauses (FR1.1, FR3.1)', async () => {
    await show();
    clap();
    await pass(900);
    clap(11);
    expect([total(), bubble(), isFilled()]).toEqual(['140140 applåder', '+12', true]);
    await pass(900);
    // Nothing is read out for each press (NFR4).
    expect(status()).toBe('');
    expect(resource.saveClaps).not.toHaveBeenCalled();
    await pass(100);
    expect(resource.saveClaps).toHaveBeenCalledExactlyOnceWith(
      article.id,
      readOwnClaps(article.id)?.code,
      12,
    );
    expect(status()).toBe('Du har gett 12 av 50 applåder.');
    expect(total()).toBe('140140 applåder');
  });

  it('sends all the reader’s claps the next time, with the same code (FR1.5, FR3.2)', async () => {
    rememberClaps(article.id, { code: CODE, claps: 7 });
    server = { [CODE]: 7 };
    await show();
    expect(total()).toBe('135135 applåder');
    expect(isFilled()).toBe(true);
    expect(icon()).toHaveAccessibleDescription('Du har gett 7 av 50 applåder.');
    clap(2);
    expect(bubble()).toBe('+9');
    await pass(1_000);
    expect(resource.saveClaps).toHaveBeenCalledExactlyOnceWith(article.id, CODE, 9);
    expect(total()).toBe('137137 applåder');
  });

  it('adds nothing after 50, and says so (FR1.2, FR1.3)', async () => {
    await show();
    clap(50);
    expect(bubble()).toBe('+50');
    clap();
    expect([bubble(), status(), total()]).toEqual(['+50 är max', '+50 är max', '178178 applåder']);
    expect(icon()).toBeEnabled();
    await pass(1_000);
    expect(resource.saveClaps.mock.calls.map(([, , claps]) => claps)).toEqual([50]);
    clap();
    await pass(1_000);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
  });

  it('goes back to what is saved when a save fails, says so, and can be tried again (FR3.3)', async () => {
    await show();
    clap(2);
    await pass(1_000);
    resource.saveClaps.mockResolvedValueOnce('failed');
    clap(3);
    expect(total()).toBe('133133 applåder');
    await pass(1_000);
    expect([bubble(), status(), total()]).toEqual([
      'Kunde inte sparas',
      'Kunde inte sparas',
      '130130 applåder',
    ]);
    // It stays until the next press.
    await pass(60_000);
    expect(bubble()).toBe('Kunde inte sparas');
    clap();
    expect(bubble()).toBe('+3');
    await pass(1_000);
    expect(readOwnClaps(article.id)?.claps).toBe(3);
  });

  it('does not count claps twice when the first answer was lost (FR3.2)', async () => {
    await show();
    resource.saveClaps.mockImplementationOnce(async (_article, code, claps) => {
      server[code] = claps;
      return 'failed';
    });
    clap(3);
    await pass(1_000);
    expect([total(), isFilled()]).toEqual(['128128 applåder', false]);
    clap();
    await pass(1_000);
    expect(Object.values(server)).toEqual([3]);
    expect(total()).toBe('131131 applåder');
    expect(status()).toBe('Du har gett 3 av 50 applåder.');
  });

  it('says when too many claps have come from the network (FR5.5)', async () => {
    resource.saveClaps.mockResolvedValue('limit');
    await show();
    clap();
    await pass(1_000);
    expect([bubble(), total()]).toEqual([
      'För många applåder från ditt nätverk i dag',
      '128128 applåder',
    ]);
  });

  it('makes one call at a time (FR3.1)', async () => {
    const first = later<SaveClapsResult>();
    resource.saveClaps.mockReturnValueOnce(first.promise);
    await show();
    clap();
    await pass(1_000);
    clap(2);
    await pass(5_000);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    expect(total()).toBe('131131 applåder');
    await first.answer({ claps: 1, total: 129 });
    await pass(0);
    expect(resource.saveClaps.mock.calls.map(([, , claps]) => claps)).toEqual([1, 3]);
    expect(total()).toBe('131131 applåder');
  });

  it.each([
    ['closes the page', () => window.dispatchEvent(new Event('pagehide'))],
    [
      'goes to another tab or app',
      () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      },
    ],
  ])('sends at once, and remembers, when the reader %s (FR3.1, FR1.5)', async (_name, leave) => {
    resource.saveClaps.mockReturnValue(new Promise(() => undefined));
    await show();
    clap(4);
    act(leave);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    expect(readOwnClaps(article.id)?.claps).toBe(4);
    await pass(5_000);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });

  it('sends at once when the reader goes to another page on the site (FR3.1)', async () => {
    const { unmount } = await show();
    clap(4);
    unmount();
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    await pass(5_000);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    expect(Object.values(server)).toEqual([4]);
  });

  it('works when React starts everything twice, as it does in development', async () => {
    renderWithProviders(
      <StrictMode>
        <ArticleClaps article={article} />
      </StrictMode>,
    );
    await pass(0);
    clap(2);
    await pass(1_000);
    expect(resource.saveClaps).toHaveBeenCalledOnce();
    expect(total()).toBe('130130 applåder');
  });

  describe('taking claps back (FR1.4)', () => {
    it('removes them from the server and the browser, and keeps the keyboard’s place (FR5.6)', async () => {
      await show();
      clap(5);
      await pass(1_000);
      const code = readOwnClaps(article.id)?.code;
      screen.getByTestId('claps-undo').focus();
      undo();
      expect(icon()).toHaveFocus();
      expect([total(), isFilled(), bubble()]).toEqual(['128128 applåder', false, null]);
      await pass(0);
      expect(resource.takeBackClaps).toHaveBeenCalledExactlyOnceWith(article.id, code);
      expect(readOwnClaps(article.id)).toBeUndefined();
      expect(status()).toBe('Dina applåder är borttagna.');
      expect(total()).toBe('128128 applåder');

      clap();
      await pass(1_000);
      expect(readOwnClaps(article.id)?.code).not.toBe(code);
      expect(total()).toBe('129129 applåder');
    });

    it('drops claps that are not sent, without a call', async () => {
      await show();
      clap(5);
      undo();
      expect(status()).toBe('Dina applåder är borttagna.');
      await pass(5_000);
      expect(resource.saveClaps).not.toHaveBeenCalled();
      expect(resource.takeBackClaps).not.toHaveBeenCalled();
      expect(total()).toBe('128128 applåder');
    });

    it('waits for claps on their way, so that they cannot come back', async () => {
      const save = later<SaveClapsResult>();
      resource.saveClaps.mockReturnValueOnce(save.promise);
      await show();
      clap(5);
      await pass(1_000);
      undo();
      await pass(0);
      expect(total()).toBe('128128 applåder');
      expect(resource.takeBackClaps).not.toHaveBeenCalled();
      await save.answer({ claps: 5, total: 133 });
      await pass(0);
      expect(resource.takeBackClaps).toHaveBeenCalledOnce();
      expect([total(), isFilled(), readOwnClaps(article.id)]).toEqual([
        '128128 applåder',
        false,
        undefined,
      ]);
    });

    it('counts new claps afterwards as new ones, also when the reader leaves meanwhile', async () => {
      await show();
      clap(5);
      await pass(1_000);
      const old = readOwnClaps(article.id)?.code ?? '';
      const answer = later<{ total: number }>();
      resource.takeBackClaps.mockReturnValueOnce(answer.promise);
      undo();
      clap(2);
      expect(total()).toBe('130130 applåder');
      act(() => void window.dispatchEvent(new Event('pagehide')));
      const own = readOwnClaps(article.id);
      expect(own?.claps).toBe(2);
      expect(own?.code).not.toBe(old);
      delete server[old];
      await answer.answer({ total: 128 });
      expect(readOwnClaps(article.id)).toEqual(own);
    });

    it('says when it fails, and shows the claps again', async () => {
      resource.takeBackClaps.mockResolvedValue('failed');
      await show();
      clap(5);
      await pass(1_000);
      undo();
      await pass(0);
      expect([bubble(), status(), total()]).toEqual([
        'Kunde inte ångras',
        'Kunde inte ångras',
        '133133 applåder',
      ]);
      expect(readOwnClaps(article.id)?.claps).toBe(5);
      expect(screen.getByTestId('claps-undo')).toBeInTheDocument();
    });

    it('subtracts them also when the editor has turned claps off meanwhile', async () => {
      await show();
      clap(5);
      await pass(1_000);
      resource.takeBackClaps.mockResolvedValue({});
      undo();
      await pass(0);
      expect(total()).toBe('128128 applåder');
    });
  });

  describe('two tabs in the same browser', () => {
    const otherTab = (own?: { code: string; claps: number }) => {
      window.localStorage.setItem(
        CLAP_STORAGE_KEY,
        JSON.stringify(own ? { [article.id]: own } : {}),
      );
      act(() => void window.dispatchEvent(new StorageEvent('storage', { key: CLAP_STORAGE_KEY })));
    };

    it('show the same, and add to the same claps (FR1.5)', async () => {
      await show();
      otherTab({ code: CODE, claps: 10 });
      server = { [CODE]: 10 };
      expect([total(), isFilled()]).toEqual(['138138 applåder', true]);
      clap();
      await pass(1_000);
      expect(resource.saveClaps).toHaveBeenCalledExactlyOnceWith(article.id, CODE, 11);
      expect(total()).toBe('139139 applåder');
    });

    it('take back claps that were on their way when the other tab undid them (FR1.4)', async () => {
      const save = later<SaveClapsResult>();
      resource.saveClaps.mockReturnValueOnce(save.promise);
      await show();
      clap(5);
      await pass(1_000);
      const code = readOwnClaps(article.id)?.code;
      otherTab();
      await save.answer({ claps: 5, total: 133 });
      expect(resource.takeBackClaps).toHaveBeenCalledExactlyOnceWith(article.id, code);
      expect(total()).toBe('128128 applåder');
    });
  });

  describe('the bubble', () => {
    const area = () => icon().parentElement as HTMLElement;
    const pointer = (type: 'pointerOver' | 'pointerOut', pointerType: string) =>
      fireEvent[type](area(), { pointerType });

    it('goes away four seconds after the last press', async () => {
      await show();
      clap();
      await pass(3_000);
      clap();
      await pass(3_900);
      expect(bubble()).toBe('+2');
      await pass(100);
      expect(bubble()).toBeNull();
    });

    it('stays while the pointer is there, and comes back when it points', async () => {
      await show();
      pointer('pointerOver', 'mouse');
      // There is nothing to show before the first clap.
      expect(bubble()).toBeNull();
      clap();
      await pass(60_000);
      expect(bubble()).toBe('+1');
      pointer('pointerOut', 'mouse');
      await pass(300);
      expect(bubble()).toBeNull();
      pointer('pointerOver', 'mouse');
      expect(bubble()).toBe('+1');
    });

    it('does not take a finger for a pointer', async () => {
      await show();
      pointer('pointerOver', 'touch');
      clap();
      await pass(4_000);
      expect(bubble()).toBeNull();
    });

    it('stays while the keyboard is there, and closes with Escape without losing the place', async () => {
      await show();
      act(() => icon().focus());
      fireEvent.keyDown(icon(), { key: 'Enter' });
      clap();
      await pass(60_000);
      expect(bubble()).toBe('+1');
      act(() => screen.getByTestId('claps-undo').focus());
      fireEvent.keyDown(screen.getByTestId('claps-undo'), { key: 'Escape' });
      expect(bubble()).toBeNull();
      expect(icon()).toHaveFocus();
      fireEvent.blur(icon());
      clap();
      await pass(4_000);
      expect(bubble()).toBeNull();
    });
  });
});
