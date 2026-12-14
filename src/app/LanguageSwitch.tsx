import { LANGUAGES, type Language } from '../domain/article';
import { useLanguage } from '../i18n/language';

const SHORT: Record<Language, string> = { sv: 'SV', en: 'EN' };
const LONG: Record<Language, string> = { sv: 'Svenska', en: 'English' };

export interface LanguageSwitchProps {
  /** `short`: SV/EN (header); `long`: Svenska/English (menu); `link`: one link-style toggle (footer). */
  variant?: 'short' | 'long' | 'link';
  testId?: string;
}

/** Switches the interface language without reloading (FR5.1). */
export function LanguageSwitch({ variant = 'short', testId = 'language-switch' }: LanguageSwitchProps) {
  const { language, setLanguage, t } = useLanguage();

  if (variant === 'link') {
    const other: Language = language === 'sv' ? 'en' : 'sv';
    return (
      <button
        type="button"
        lang={other}
        onClick={() => setLanguage(other)}
        className="bg-transparent p-0 text-base font-bold text-paper decoration-accent decoration-3 underline-offset-4 hover:underline"
        data-testid={testId}
      >
        {LONG[other]}
      </button>
    );
  }

  const labels = variant === 'long' ? LONG : SHORT;
  return (
    <div role="group" aria-label={t('language.group')} className="flex border-2 border-paper" data-testid={testId}>
      {LANGUAGES.map((option) => {
        const pressed = option === language;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={pressed}
            onClick={() => setLanguage(option)}
            className={`h-10 min-w-11 px-3 text-meta font-extrabold decoration-accent decoration-3 underline-offset-4 ${
              variant === 'long' ? 'h-11 px-3.5 text-base' : ''
            } ${pressed ? 'bg-paper text-ink' : 'bg-transparent text-paper hover:underline'}`}
            data-testid={`${testId}-${option}`}
          >
            {labels[option]}
          </button>
        );
      })}
    </div>
  );
}
