// The reader's own claps, remembered only in this browser (US-0311 FR1.5, FR5.1): for each article that
// the reader has clapped for, a random code that the claps are saved under on the server, and how many
// they are. When the browser does not allow storage, they are remembered for as long as the page is open,
// and nothing is said about it (FR1.6).
import { useCallback, useSyncExternalStore } from 'react';

export const CLAP_STORAGE_KEY = 'torgny.claps';
/** What one reader can give one article (FR1.2). The server has the same limit. */
export const MAX_CLAPS = 50;

export interface OwnClaps {
  /** Random, and new for each article, so that two articles cannot be linked to one reader (FR5.1). */
  code: string;
  /** 0 when the first claps could not be saved. The code is kept, so that they cannot count twice. */
  claps: number;
}

type Memory = Record<string, OwnClaps>;

const NOTHING: Memory = {};
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Anybody can change what is stored, so each entry is checked, and a broken one stops nothing. */
function parse(stored: string | null): Memory {
  if (stored === null) return NOTHING;
  let items: unknown;
  try {
    items = JSON.parse(stored);
  } catch {
    console.warn('[clapMemory] the stored claps cannot be read');
    return NOTHING;
  }
  if (typeof items !== 'object' || items === null) return NOTHING;
  return Object.fromEntries(
    Object.entries(items).flatMap(([article, item]: [string, unknown]) => {
      const { code, claps } = (item ?? {}) as Record<string, unknown>;
      if (typeof code !== 'string' || !UUID.test(code)) return [];
      if (!Number.isInteger(claps)) return [];
      const number = claps as number;
      return number >= 0 && number <= MAX_CLAPS ? [[article, { code, claps: number }]] : [];
    }),
  );
}

// React asks at every render and needs the same object while nothing has changed.
let lastStored: string | null = null;
let lastMemory = NOTHING;
/** What the browser did not want to store. */
let unstored: Memory | undefined;

function load(): Memory {
  if (unstored) return unstored;
  let stored: string | null;
  try {
    stored = window.localStorage.getItem(CLAP_STORAGE_KEY);
  } catch {
    return NOTHING;
  }
  if (stored !== lastStored) {
    lastStored = stored;
    lastMemory = parse(stored);
  }
  return lastMemory;
}

const listeners = new Set<() => void>();

/** Changes what is stored now, also by another tab. */
function change(article: string, own: OwnClaps | undefined): void {
  const next = { ...load() };
  if (own) next[article] = own;
  else delete next[article];
  try {
    window.localStorage.setItem(CLAP_STORAGE_KEY, JSON.stringify(next));
    unstored = undefined;
  } catch {
    unstored = next;
  }
  listeners.forEach((listener) => listener());
}

export const readOwnClaps = (article: string): OwnClaps | undefined => load()[article];

export const rememberClaps = (article: string, own: OwnClaps): void => change(article, own);

/** Forgets the code too, so that the next claps are somebody new's (FR5.6). */
export const forgetClaps = (article: string): void => change(article, undefined);

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // The browser tells about changes by the other tabs only.
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** How many claps the reader has given an article, followed live, also when another tab changes it. */
export function useOwnClaps(article: string): number {
  const read = useCallback(() => readOwnClaps(article)?.claps ?? 0, [article]);
  return useSyncExternalStore(subscribe, read, () => 0);
}
