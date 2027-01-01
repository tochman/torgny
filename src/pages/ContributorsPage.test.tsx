import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { GUIDE_MB } from '../components/guideFiles';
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
    subheadings: ['Så går det till', 'Se hur du gör'],
    texts: [
      'Det gör vi också. Därför söker vi fler som vill skriva för Torgny, om politik, idéer och Europa.',
      'Skriv en krönika, en analys, en intervju eller en förklaring av något som händer just nu, på svenska eller engelska. Du behöver inte ha skrivit för en tidning förut. Det viktiga är att du har något att säga och goda argument för det.',
      'Mejla oss din idé eller en färdig text. Redaktionen läser allt som kommer in och bestämmer vad som publiceras. Åsikterna i texten är dina egna.',
      'Vill vi att du skriver för oss får du en inbjudan med en länk. Du väljer ett lösenord, godkänner villkoren och skriver sedan i Torgnys eget verktyg. Där skickar du också in texten och ser vad redaktionen svarar.',
      'Torgny kan i dag inte betala för texter.',
      `Länken öppnar ett mejl. Du kan också skriva till ${CONTACT_EMAIL}.`,
      'Fyra korta filmer visar hela vägen, från första mejlet till publicerad text. Guiden har alla detaljer och går att skriva ut.',
      'Filmerna har svenska och engelska undertexter. Rösten är gjord med AI. Filmerna och guiden visar hur det såg ut den 1 januari 2027.',
    ],
    link: 'Skriv till redaktionen',
    subject: 'Jag vill skriva för Torgny',
    terms: 'villkoren',
    guide: `Öppna guiden (PDF, ${GUIDE_MB} MB)`,
    privacyLink: 'Så hanterar vi dina uppgifter',
  },
  en: {
    title: 'Write for Torgny',
    description:
      'Torgny is looking for more people to write about politics, ideas and Europe. Here is how.',
    heading: 'Missing social-liberal voices in the debate?',
    subheadings: ['How it works', 'See how it works'],
    texts: [
      'So are we. That is why we are looking for more people to write for Torgny, about politics, ideas and Europe.',
      'Write a column, an analysis, an interview or an explainer about something happening right now, in Swedish or English. You do not need to have written for a publication before. What matters is that you have something to say and good arguments for it.',
      'E-mail us your idea or a finished text. The editors read everything that comes in and decide what is published. The opinions in the text are your own.',
      "If we would like you to write for us, you get an invitation with a link. You choose a password, accept the terms and then write in Torgny's own tool. That is also where you submit the text and see the editors' answer.",
      'Torgny cannot pay for texts today.',
      `The link opens an e-mail. You can also write to ${CONTACT_EMAIL}.`,
      'Four short films show the whole way, from the first e-mail to a published text. The guide has all the details and can be printed.',
      'The films are in Swedish with English subtitles, and the guide is in Swedish. The voice is made with AI. The films and the guide show how it looked on 1 January 2027.',
    ],
    link: 'Write to the editors',
    subject: 'I would like to write for Torgny',
    terms: 'the terms',
    guide: `Open the guide in Swedish (PDF, ${GUIDE_MB} MB)`,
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
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(approved.subheadings);
    const paragraphs = [...screen.getByTestId('contributors-page').querySelectorAll('p')];
    expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual(approved.texts);
    // The only links are the terms, the e-mail, the privacy policy and the guide, so nobody is listed.
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      approved.terms,
      approved.link,
      approved.privacyLink,
      approved.guide,
    ]);
    expect(getSupabaseClient).not.toHaveBeenCalled();
  });

  it('links to the terms in what happens after the e-mail (US-0214 FR4.1)', () => {
    expect(screen.getByRole('link', { name: approved.terms })).toHaveAttribute(
      'href',
      '/skribentvillkor',
    );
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
