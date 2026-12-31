import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { CONTRIBUTOR_TERMS_VERSION, contributorTerms } from '../domain/contributorTerms';
import { LANGUAGE_STORAGE_KEY, formatDate } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import ContributorTermsPage from './ContributorTermsPage';

const NOTES = {
  sv: { title: 'Villkor för skribenter', description: 'Det här gäller när du skriver för Torgny.' },
  en: { title: 'Terms for contributors', description: 'What applies when you write for Torgny.' },
};

/** Every point that FR3.5 lists, the section it is in, and what it must say there in both languages. */
const REQUIRED: [point: string, section: number, sv: string, en: string][] = [
  ['an editor decides', 0, 'bestämmer vilka texter som publiceras', 'decides which texts are'],
  [
    'an editor may change anything',
    0,
    'ändra vad som helst i texten, rubriken och bilderna utan att fråga',
    'change anything in the text, the headline and the pictures without asking',
  ],
  ['the real name', 1, 'under ditt riktiga namn', 'under your real name'],
  ['their own text', 2, 'Du har själv skrivit texten', 'You have written the text yourself'],
  ['the pictures', 2, 'rätt att använda bilderna', 'the right to use the pictures'],
  ['what Torgny may do', 3, 'publicera dem på sin webbplats', 'publish them on its website'],
  ['no payment', 4, 'betalar i dag inte', 'does not pay'],
  ['declined texts', 5, '12 månader', '12 months'],
  ['drafts', 5, 'så länge du har tillgång', 'as long as you have access'],
  ['texts when somebody stops', 6, 'med ditt namn och din profil', 'your name and your profile'],
  ['unpublished texts', 6, '30 dagar', '30 days'],
  ['texts that have been public', 6, 'tills en administratör', 'until an administrator'],
];

describe.each(['sv', 'en'] as const)('ContributorTermsPage in %s (US1.6)', (language) => {
  beforeEach(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<ContributorTermsPage />, { path: '/skribentvillkor' });
  });

  it('has nine sections and the whole text, with version and date (entry BR1.9)', () => {
    const page = screen.getByTestId('terms-page');
    expect(
      screen.getByRole('heading', { level: 1, name: NOTES[language].title }),
    ).toBeInTheDocument();
    const { introduction, sections } = contributorTerms(language, (iso) =>
      formatDate(iso, language),
    );
    expect(sections).toHaveLength(9);
    expect(page).toHaveTextContent(introduction);
    for (const { heading, text, points = [] } of sections) {
      expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument();
      for (const words of text ? [text, ...points] : points) expect(page).toHaveTextContent(words);
    }
    expect(page).toHaveTextContent(`Version ${CONTRIBUTOR_TERMS_VERSION}.`);
    expect(page).toHaveTextContent(formatDate(CONTRIBUTOR_TERMS_VERSION, language));
    expect(page).not.toHaveTextContent(/[{}]/);
    expect(screen.getByRole('link')).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`);
  });

  it('has its own title, description and address, and may be found by search engines (C10)', () => {
    const { title, description } = NOTES[language];
    const inHead = (selector: string) => document.head.querySelector(selector);
    expect(document.title).toBe(`${title} – Torgny`);
    expect(inHead('meta[name="description"]')).toHaveAttribute('content', description);
    expect(inHead('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${window.location.origin}/skribentvillkor`,
    );
    expect(inHead('meta[name="robots"][content*="noindex"]')).toBeNull();
  });
});

describe('the terms for contributors', () => {
  const shown = (language: 'sv' | 'en') =>
    contributorTerms(language, (iso) => formatDate(iso, language)).sections;

  it.each(REQUIRED)(
    'say, in both languages: %s (FR3.5, entry BR1.10)',
    (_point, section, sv, en) => {
      for (const [language, words] of [
        ['sv', sv],
        ['en', en],
      ] as const) {
        const { text = '', points = [] } = shown(language)[section] ?? {};
        expect([text, ...points].join('\n')).toContain(words);
      }
    },
  );

  it('say the same in both languages: as many sections and points (entry NFR6.2)', () => {
    const shape = (language: 'sv' | 'en') =>
      shown(language).map(({ text, points }) => [text !== undefined, points?.length ?? 0]);
    expect(shape('en')).toEqual(shape('sv'));
  });

  it('have the same newest version as the database (entry BR1.1)', () => {
    const migrations = import.meta.glob<string>('../../supabase/migrations/*.sql', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const versions = Object.values(migrations).flatMap((sql) =>
      [...sql.matchAll(/insert into editorial\.terms_versions[^;]*;/g)].flatMap(([statement]) =>
        [...statement.matchAll(/'(\d{4}-\d\d-\d\d)'/g)].map(([, version]) => version ?? ''),
      ),
    );
    expect(versions.sort().at(-1)).toBe(CONTRIBUTOR_TERMS_VERSION);
    expect(new Set(versions).size).toBe(versions.length);
  });
});
