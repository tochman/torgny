import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLAP_STORAGE_KEY,
  forgetClaps,
  readOwnClaps,
  rememberClaps,
  useOwnClaps,
} from './clapMemory';

const ARTICLE = 'b7000000-0000-4000-8000-000000000001';
const OTHER = 'b7000000-0000-4000-8000-000000000002';
const CODE = 'd7000000-0000-4000-8000-000000000001';
const store = (value: unknown) =>
  window.localStorage.setItem(CLAP_STORAGE_KEY, JSON.stringify(value));

describe('clapMemory (US-0311)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('remembers the code and the number for each article, and forgets one (FR1.5, FR5.1, FR5.6)', () => {
    expect(readOwnClaps(ARTICLE)).toBeUndefined();
    rememberClaps(ARTICLE, { code: CODE, claps: 3 });
    rememberClaps(OTHER, { code: OTHER, claps: 50 });
    expect(JSON.parse(window.localStorage.getItem(CLAP_STORAGE_KEY) ?? '')).toEqual({
      [ARTICLE]: { code: CODE, claps: 3 },
      [OTHER]: { code: OTHER, claps: 50 },
    });
    forgetClaps(ARTICLE);
    expect(readOwnClaps(ARTICLE)).toBeUndefined();
    expect(readOwnClaps(OTHER)).toEqual({ code: OTHER, claps: 50 });
    expect(window.localStorage.getItem(CLAP_STORAGE_KEY)).not.toContain(CODE);
  });

  it('uses only entries that are whole, whatever is stored', () => {
    store({
      [ARTICLE]: { code: CODE, claps: 7 },
      [OTHER]: { code: CODE, claps: 51 },
      'b7000000-0000-4000-8000-000000000003': { code: 'anna', claps: 1 },
      'b7000000-0000-4000-8000-000000000004': { code: CODE, claps: 1.5 },
      'b7000000-0000-4000-8000-000000000005': null,
    });
    expect(readOwnClaps(ARTICLE)).toEqual({ code: CODE, claps: 7 });
    for (const article of [OTHER, ...['3', '4', '5'].map((n) => OTHER.replace(/2$/, n))]) {
      expect(readOwnClaps(article)).toBeUndefined();
    }
    for (const broken of ['text', null, 7]) {
      store(broken);
      expect(readOwnClaps(ARTICLE)).toBeUndefined();
    }
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    window.localStorage.setItem(CLAP_STORAGE_KEY, '{');
    expect(readOwnClaps(ARTICLE)).toBeUndefined();
  });

  it('follows what another tab does', () => {
    const { result } = renderHook(() => useOwnClaps(ARTICLE));
    expect(result.current).toBe(0);
    store({ [ARTICLE]: { code: CODE, claps: 9 } });
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: CLAP_STORAGE_KEY })));
    expect(result.current).toBe(9);
  });

  it('remembers while the page is open when the browser does not allow storage (FR1.6)', () => {
    const warn = vi.spyOn(console, 'warn');
    const denied = () => {
      throw new Error('denied');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    const { result } = renderHook(() => useOwnClaps(ARTICLE));
    act(() => rememberClaps(ARTICLE, { code: CODE, claps: 3 }));
    expect(result.current).toBe(3);
    act(() => rememberClaps(ARTICLE, { code: CODE, claps: 4 }));
    expect(readOwnClaps(ARTICLE)).toEqual({ code: CODE, claps: 4 });
    act(() => forgetClaps(ARTICLE));
    expect(result.current).toBe(0);
    expect(warn).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    // It is stored again as soon as the browser allows it.
    rememberClaps(ARTICLE, { code: CODE, claps: 5 });
    expect(window.localStorage.getItem(CLAP_STORAGE_KEY)).toContain('"claps":5');
  });
});
