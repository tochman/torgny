import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageSwitch } from '../app/LanguageSwitch';
import { en, sv } from './dictionaries';
import { LanguageProvider } from './LanguageProvider';
import { LANGUAGE_STORAGE_KEY, formatDate, initialLanguage, translate, useLanguage } from './language';

function Probe() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="nav-label">{t('section.politik')}</span>
      <span data-testid="current">{language}</span>
      <article lang="sv" data-testid="article">
        Europas energipolitik
      </article>
      <button type="button" onClick={() => setLanguage(language === 'sv' ? 'en' : 'sv')}>
        switch
      </button>
    </div>
  );
}

function renderProbe() {
  return render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>,
  );
}

describe('interface language (FR5)', () => {
  afterEach(() => {
    document.documentElement.setAttribute('lang', 'sv');
    vi.restoreAllMocks();
  });

  it('defaults to Swedish and sets <html lang>', () => {
    renderProbe();
    expect(screen.getByTestId('current')).toHaveTextContent('sv');
    expect(screen.getByTestId('nav-label')).toHaveTextContent('Politik');
    expect(document.documentElement).toHaveAttribute('lang', 'sv');
  });

  it('switches text and <html lang> without touching article language, and announces it', async () => {
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'switch' }));

    expect(screen.getByTestId('nav-label')).toHaveTextContent('Politics');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(screen.getByTestId('article')).toHaveAttribute('lang', 'sv');
    expect(screen.getByTestId('article')).toHaveTextContent('Europas energipolitik');
    expect(screen.getByTestId('language-announcement')).toHaveTextContent('Interface in English');
  });

  it('remembers the choice on the device across a remount (FR5.3, NFR8)', async () => {
    const { unmount } = renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'switch' }));
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    unmount();

    renderProbe();
    expect(screen.getByTestId('current')).toHaveTextContent('en');
    expect(window.localStorage.length).toBe(1);
  });

  it('falls back to Swedish for an unknown stored value or unavailable storage', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'de');
    expect(initialLanguage()).toBe('sv');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(initialLanguage()).toBe('sv');
    expect(warn).toHaveBeenCalled();
  });

  it.each([
    [['en-GB', 'en'], 'en'],
    [['de-DE', 'de', 'en-US'], 'en'],
    [['en-US', 'en', 'sv'], 'sv'],
    [['en-US', 'sv-FI'], 'sv'],
    [['de-DE', 'de'], 'sv'],
    [[], 'sv'],
  ])('guesses from a browser that asks for %j that a first visit is in "%s" (US-0104 FR1.2)', (languages, expected) => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
    expect(initialLanguage()).toBe(expected);
  });

  it('never stores a guess, and always puts a choice before it, also of the guessed language (US-0104 FR1.3, FR1.4)', async () => {
    const languages = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    const { unmount } = render(
      <LanguageProvider>
        <LanguageSwitch />
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByTestId('current')).toHaveTextContent('en');
    expect(window.localStorage.length).toBe(0);

    await userEvent.click(screen.getByTestId('language-switch-en'));
    languages.mockReturnValue(['sv-SE']);
    unmount();
    renderProbe();
    expect(screen.getByTestId('current')).toHaveTextContent('en');
  });

  it.each([
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
    'Mozilla/5.0 (compatible; Yahoo! Slurp; http://help.yahoo.com/help/us/ysearch/slurp)',
  ])('gives the robot %s Swedish, though it asks for English (US-0104 FR1.5)', (userAgent) => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    expect(initialLanguage()).toBe('sv');
  });

  it('still switches when storing the choice fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'switch' }));
    expect(screen.getByTestId('current')).toHaveTextContent('en');
    expect(warn).toHaveBeenCalled();
  });
});

describe('dictionaries', () => {
  it('have the same keys in Swedish and English, all non-empty', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(sv).sort());
    for (const value of [...Object.values(sv), ...Object.values(en)]) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('use the agreed English navigation labels', () => {
    expect(['politik', 'eu', 'analys', 'debatt', 'ideer'].map((s) => translate('en', `section.${s}` as never))).toEqual([
      'Politics',
      'EU',
      'Analysis',
      'Debate',
      'Ideas',
    ]);
    expect(translate('en', 'nav.contributors')).toBe('Contributors');
  });

  it('fill placeholders and leave unknown ones visible', () => {
    expect(translate('sv', 'list.shown', { shown: 9, total: 12 })).toBe('9 av 12 artiklar visas');
    expect(translate('en', 'list.shown', { shown: 9 })).toBe('Showing 9 of {total} articles');
  });

  it('format dates per language in Swedish time', () => {
    expect(formatDate('2026-12-01T07:00:00Z', 'sv')).toBe('1 december 2026');
    expect(formatDate('2026-12-01T07:00:00Z', 'en')).toBe('1 December 2026');
    expect(formatDate('2026-12-04T11:34:00Z', 'sv', 'time')).toMatch(/^12[.:]34$/);
  });
});
