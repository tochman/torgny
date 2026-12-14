import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import type { Language } from '../domain/article';
import {
  LanguageContext,
  type LanguageContextValue,
  formatDate,
  readStoredLanguage,
  storeLanguage,
  translate,
} from './language';

/**
 * Holds the interface language (FR5.1), remembers it on the device (FR5.3, NFR8),
 * keeps `<html lang>` in step and announces a switch politely.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    storeLanguage(next);
    setAnnouncement(translate(next, 'language.switched'));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key, values) => translate(language, key, values),
      formatDate: (iso, style) => formatDate(iso, language, style),
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true" data-testid="language-announcement">
        {announcement}
      </div>
    </LanguageContext.Provider>
  );
}
