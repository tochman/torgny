import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { ContributorsPage } from './ContributorsPage';

// Every request for content goes through this client, so it shows whether the page asks for any.
const getSupabaseClient = vi.hoisted(() => vi.fn());
vi.mock('../resources/supabaseClient', () => ({ getSupabaseClient }));

// The approved texts, written out again so that a change to them is noticed (FR1.1).
const APPROVED = {
  sv: {
    title: 'Skriv för Torgny',
    description: 'Torgny söker fler som vill skriva om politik, idéer och Europa. Så här gör du.',
    heading: 'Saknar du socialliberala röster i debatten?',
    subheading: 'Så går det till',
    texts: [
      'Det gör vi också. Därför söker vi fler som vill skriva för Torgny, om politik, idéer och Europa.',
      'Skriv en debattartikel, en analys eller en kommentar till något som händer just nu, på svenska eller engelska. Du behöver inte ha skrivit för en tidning förut. Det viktiga är att du har något att säga och goda argument för det.',
      'Mejla oss din idé eller en färdig text. Redaktionen läser allt som kommer in och bestämmer vad som publiceras. Åsikterna i texten är dina egna.',
      'Torgny kan i dag inte betala för texter.',
      `Länken öppnar ett mejl. Du kan också skriva till ${CONTACT_EMAIL}.`,
    ],
    link: 'Skriv till redaktionen',
    subject: 'Jag vill skriva för Torgny',
    privacyLink: 'Så hanterar vi dina uppgifter',
  },
  en: {
    title: 'Write for Torgny',
    description:
      'Torgny is looking for more people to write about politics, ideas and Europe. Here is how.',
    heading: 'Missing social-liberal voices in the debate?',
    subheading: 'How it works',
    texts: [
      'So are we. That is why we are looking for more people to write for Torgny, about politics, ideas and Europe.',
      'Write an opinion piece, an analysis or a comment on something in the news, in Swedish or English. You do not need to have written for a publication before. What matters is that you have something to say and good arguments for it.',
      'E-mail us your idea or a finished text. The editors read everything that comes in and decide what is published. The opinions in the text are your own.',
      'Torgny cannot pay for texts today.',
      `The link opens an e-mail. You can also write to ${CONTACT_EMAIL}.`,
    ],
    link: 'Write to the editors',
    subject: 'I would like to write for Torgny',
    privacyLink: 'How we handle your details',
  },
};

describe.each(['sv', 'en'] as const)('ContributorsPage in %s (US-0213)', (language) => {
  const approved = APPROVED[language];

  beforeEach(() => {
    getSupabaseClient.mockClear();
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<ContributorsPage />, { path: '/skribenter' });
  });

  it('is the approved invitation and nothing else, without asking for contributors (FR1)', () => {
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(approved.heading);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(approved.subheading);
    const paragraphs = [...screen.getByTestId('contributors-page').querySelectorAll('p')];
    expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual(approved.texts);
    // The only links are the e-mail and the privacy policy, so nobody is listed.
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      approved.link,
      approved.privacyLink,
    ]);
    expect(getSupabaseClient).not.toHaveBeenCalled();
  });

  it('links to the privacy policy beside the e-mail address (US-1002 FR2.2)', () => {
    const link = screen.getByRole('link', { name: approved.privacyLink });
    expect(link).toHaveAttribute('href', '/integritetspolicy');
    expect(link.previousElementSibling).toHaveTextContent(CONTACT_EMAIL);
  });

  it('opens an e-mail with a subject, and describes itself as an invitation (FR2.1, FR3.1)', () => {
    const href = screen.getByRole('link', { name: approved.link }).getAttribute('href') ?? '';
    const [address, query = ''] = href.split('?subject=');
    expect(address).toBe(`mailto:${CONTACT_EMAIL}`);
    expect(query).not.toContain(' ');
    expect(decodeURIComponent(query)).toBe(approved.subject);

    expect(document.title).toBe(`${approved.title} – Torgny`);
    const content = (selector: string) => document.head.querySelector(selector)?.getAttribute('content');
    expect(content('meta[name="description"]')).toBe(approved.description);
    expect(content('meta[property="og:description"]')).toBe(approved.description);
  });
});
