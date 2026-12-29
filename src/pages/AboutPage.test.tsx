import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { EDITORIAL_LINE } from '../domain/editorialLine';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { AboutPage } from './AboutPage';

// The approved texts, written out again so that a change to them is noticed (FR3.2).
const APPROVED = {
  sv: {
    title: 'Om Torgny',
    texts: [
      'Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Vi tror på individens frihet, en stark demokrati och ett öppet Europa. Våra ledare har en hållning, och vi ger plats åt dem som tycker annorlunda.',
      'Vi publicerar på svenska och engelska. Varje artikel visar vilket språk den är skriven på.',
    ],
    labels: [
      'Redaktionellt är skrivet eller beställt av Torgnys redaktion.',
      'Skribent är texter av fristående skribenter. Åsikterna är deras egna.',
      'Extern analys är politisk analys som tagits fram med AI utanför redaktionen.',
      'Sponsrat är innehåll som någon har betalat för. Annonser märks med ordet Annons.',
    ],
    invitation: 'Skriv för Torgny',
    contact: 'Kontakt',
    contactText: 'Har du en fråga, ett tips eller en rättelse? Skriv till oss.',
    notPromised: /nyhetsbrev|prenumer|konto|kommer snart|anonym|källskydd/i,
  },
  en: {
    title: 'About Torgny',
    texts: [
      'Torgny is a social-liberal online magazine about politics, ideas and Europe. We believe in individual freedom, a strong democracy and an open Europe. Our editorials take a stand, and we make room for those who disagree.',
      'We publish in Swedish and English. Every article shows which language it is written in.',
    ],
    labels: [
      "Editorial pieces are written or commissioned by Torgny's editors.",
      'Contributor pieces are by independent writers. The opinions are their own.',
      'External analysis is political analysis produced with AI outside our editorial team.',
      'Sponsored content has been paid for. Advertisements are marked with the word Advertisement.',
    ],
    invitation: 'Write for Torgny',
    contact: 'Contact',
    contactText: 'Do you have a question, a tip or a correction? Write to us.',
    notPromised: /newsletter|subscri|account|coming soon|anonym|source protection/i,
  },
};

describe('the link to the editorial line (drafts FR1)', () => {
  it('is shown only when the line is approved (drafts FR1.1, FR1.4)', () => {
    const name = 'Läs Torgnys redaktionella linje';
    const { unmount } = renderWithProviders(
      <AboutPage line={{ ...EDITORIAL_LINE, approvedOn: null }} />,
    );
    expect(screen.queryByRole('link', { name })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<AboutPage line={{ ...EDITORIAL_LINE, approvedOn: '2026-12-16' }} />);
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/redaktionell-linje');
  });
});

describe.each(['sv', 'en'] as const)('AboutPage in %s (FR3, FR4)', (language) => {
  const approved = APPROVED[language];

  beforeEach(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<AboutPage />, { path: '/om-torgny' });
  });

  it('has the approved texts, its own title and a link to the invitation to write (FR3.1, FR3.2, FR3.4, US-0213)', () => {
    expect(screen.getByRole('heading', { level: 1, name: approved.title })).toBeInTheDocument();
    for (const text of approved.texts) expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      approved.labels,
    );
    expect(screen.getByRole('link', { name: approved.invitation })).toHaveAttribute(
      'href',
      '/skribenter',
    );
    expect(document.title).toBe(`${approved.title} – Torgny`);
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${window.location.origin}/om-torgny`,
    );
  });

  it('has a contact section with an e-mail link, and promises nothing that does not exist (FR3.5, FR4.1, FR4.2)', () => {
    const contact = screen.getByRole('region', { name: approved.contact });
    expect(contact).toHaveAttribute('id', 'kontakt');
    expect(contact).toHaveTextContent(approved.contactText);
    expect(screen.getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute(
      'href',
      `mailto:${CONTACT_EMAIL}`,
    );
    expect(screen.getByTestId('about-page')).not.toHaveTextContent(approved.notPromised);
  });
});
