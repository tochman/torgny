// Interface language: context, translation and date formatting (FR5).
import { createContext, useContext } from 'react';
import type { Language } from '../domain/article';
import { DICTIONARIES, type MessageKey } from './dictionaries';

/**
 * One of the four things Torgny stores on a reader's device (NFR8). The others are the reading list, once
 * the reader has saved an article (src/lib/readingList.ts), the reader's own claps, once they have
 * clapped (src/lib/clapMemory.ts), and the answer to the question about statistics, once it is given
 * (src/lib/statisticsChoice.ts). After a yes, Google Analytics also sets its cookies (src/lib/analytics.ts).
 * The editor tool also keeps the session of a signed-in editor (src/resources/editorialClient.ts) and which
 * sections an editor left open (src/editorial/ui.tsx). The privacy policy lists them all.
 */
export const LANGUAGE_STORAGE_KEY = 'torgny.interfaceLanguage';
export const DEFAULT_LANGUAGE: Language = 'sv';

const LOCALES: Record<Language, string> = { sv: 'sv-SE', en: 'en-GB' };
const TIME_ZONE = 'Europe/Stockholm';

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;
export type DateStyle = 'long' | 'short' | 'time';

export interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
  formatDate: (iso: string, style?: DateStyle) => string;
}

export function translate(
  language: Language,
  key: MessageKey,
  values: Record<string, string | number> = {},
): string {
  const template = DICTIONARIES[language][key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

const DATE_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  long: { year: 'numeric', month: 'long', day: 'numeric' },
  short: { month: 'short', day: 'numeric' },
  time: { hour: '2-digit', minute: '2-digit' },
};

/** Formats a date in the interface language, in Swedish time. */
export function formatDate(iso: string, language: Language, style: DateStyle = 'long'): string {
  return new Intl.DateTimeFormat(LOCALES[language], { ...DATE_OPTIONS[style], timeZone: TIME_ZONE }).format(
    new Date(iso),
  );
}

/** Search engines, also those that do not say "bot". They ask for English, whatever they index. */
const ROBOT = /bot|crawl|spider|slurp|google-|-google|googleother|bingpreview/i;

/** English when the browser asks for it and not for Swedish, in any regional form (US-0104 FR1.2). */
function guessLanguage(): Language {
  const asksFor = (language: Language) =>
    navigator.languages.some((tag) => tag.toLowerCase().split('-')[0] === language);
  // Robots index the site in Swedish, so its titles stay Swedish in search results (US-0104 FR1.5).
  return asksFor('en') && !asksFor('sv') && !ROBOT.test(navigator.userAgent) ? 'en' : DEFAULT_LANGUAGE;
}

/**
 * The reader's own choice, or a guess when there is none (or no storage). A guess is not stored, so
 * that it never looks like a choice (US-0104 FR1.3, FR1.4).
 */
export function initialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'sv') return stored;
  } catch (error) {
    console.warn('[language] could not read the stored interface language', error);
  }
  return guessLanguage();
}

export function storeLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch (error) {
    // The switch still works for this visit; only remembering it failed.
    console.warn('[language] could not store the interface language', error);
  }
}

function fallbackValue(): LanguageContextValue {
  return {
    language: DEFAULT_LANGUAGE,
    setLanguage: () => undefined,
    t: (key, values) => translate(DEFAULT_LANGUAGE, key, values),
    formatDate: (iso, style) => formatDate(iso, DEFAULT_LANGUAGE, style),
  };
}

export const LanguageContext = createContext<LanguageContextValue>(fallbackValue());

/** The interface language and its helpers. Outside a provider it is Swedish. */
export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export function useT(): Translate {
  return useLanguage().t;
}
