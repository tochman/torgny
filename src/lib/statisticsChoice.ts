// The visitor's answer to the question about statistics, remembered only in this browser (US-1014 FR2.1):
// yes or no, when, and to which version of the question. When the browser does not allow storage, it is
// remembered for as long as the page is open (FR2.5).
import { useSyncExternalStore } from 'react';

export const STATISTICS_STORAGE_KEY = 'torgny.statistics';
/** Raise it when what is measured changes: everybody is then asked again (FR2.4). */
export const QUESTION_VERSION = 1;
/** A yes and a no are valid for 12 months (FR2.4). */
const VALID_MS = 365 * 24 * 60 * 60 * 1000;

export type StatisticsAnswer = 'yes' | 'no';

export interface StatisticsChoice {
  answer: StatisticsAnswer;
  /** When it was given, as ISO. */
  date: string;
  version: number;
}

/** Anybody can change what is stored. What is broken, or an answer to another question, is no answer. */
function parse(stored: string | null): StatisticsChoice | undefined {
  if (stored === null) return undefined;
  let item: unknown;
  try {
    item = JSON.parse(stored);
  } catch {
    console.warn('[statisticsChoice] the stored choice cannot be read');
    return undefined;
  }
  const { answer, date, version } = (item ?? {}) as Record<string, unknown>;
  if (answer !== 'yes' && answer !== 'no') return undefined;
  if (typeof date !== 'string' || Number.isNaN(Date.parse(date))) return undefined;
  return version === QUESTION_VERSION ? { answer, date, version } : undefined;
}

/** When the choice stops being valid, in milliseconds. */
export const validUntil = (choice: StatisticsChoice): number => Date.parse(choice.date) + VALID_MS;

// React asks at every render and needs the same object while nothing has changed.
let lastStored: string | null = null;
let lastChoice: StatisticsChoice | undefined;
/** What the browser did not want to store. */
let unstored: StatisticsChoice | undefined;

function load(): StatisticsChoice | undefined {
  if (unstored) return unstored;
  let stored: string | null;
  try {
    stored = window.localStorage.getItem(STATISTICS_STORAGE_KEY);
  } catch {
    return undefined;
  }
  if (stored !== lastStored) {
    lastStored = stored;
    lastChoice = parse(stored);
  }
  return lastChoice;
}

/** The choice that is valid now, if there is one. */
export function readStatisticsChoice(): StatisticsChoice | undefined {
  const choice = load();
  if (!choice) return undefined;
  const now = Date.now();
  return Date.parse(choice.date) <= now && now < validUntil(choice) ? choice : undefined;
}

const listeners = new Set<() => void>();

export function saveStatisticsChoice(answer: StatisticsAnswer): void {
  const choice = { answer, date: new Date().toISOString(), version: QUESTION_VERSION };
  try {
    window.localStorage.setItem(STATISTICS_STORAGE_KEY, JSON.stringify(choice));
    unstored = undefined;
  } catch {
    unstored = choice;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // The browser tells about changes by the other tabs only.
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** The valid choice, followed live, also when another tab changes it (FR2.3). */
export function useStatisticsChoice(): StatisticsChoice | undefined {
  return useSyncExternalStore(subscribe, readStatisticsChoice, () => undefined);
}
