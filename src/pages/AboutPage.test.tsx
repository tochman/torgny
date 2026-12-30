import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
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
    labelsTitle: 'Så märker vi innehållet',
    invitation: 'Skriv för Torgny',
    contact: 'Kontakt',
    company:
      'Torgny ges ut av Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered.',
    introduction: 'Skriv till oss här, eller mejla torgny-magasin@auctum.se.',
    writers: 'Vill du skriva för Torgny? Så gör du.',
    writersLink: 'Så gör du.',
    noProtection: 'Vi kan inte lova källskydd eller anonymitet.',
    notPromised: /nyhetsbrev|prenumer|konto|kommer snart|anonym|källskydd/i,
    notShown: /moms|SE556486320601|telefon|\+46|ansvarig utgivare|utgivningsbevis/i,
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
    labelsTitle: 'How we label our content',
    invitation: 'Write for Torgny',
    contact: 'Contact',
    company:
      'Torgny is published by Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden.',
    introduction: 'Write to us here, or e-mail torgny-magasin@auctum.se.',
    writers: 'Would you like to write for Torgny? Here is how.',
    writersLink: 'Here is how.',
    noProtection: 'We cannot promise source protection or anonymity.',
    notPromised: /newsletter|subscri|account|coming soon|anonym|source protection/i,
    notShown: /\bVAT\b|SE556486320601|phone|\+46|responsible publisher|publishing certificate/i,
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
    const labels = screen.getByRole('region', { name: approved.labelsTitle });
    expect(
      within(labels)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(approved.labels);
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

  it('says which company runs Torgny, shows the address as text, and has the form in place of the e-mail links (US-1007 FR1.1, US-1013 FR1.1, FR1.4)', () => {
    const contact = screen.getByRole('region', { name: approved.contact });
    expect(contact).toHaveAttribute('id', 'kontakt');
    const texts = [...contact.querySelectorAll(':scope > p')].map((text) => text.textContent);
    expect(texts).toEqual([approved.company, approved.introduction, approved.writers]);
    expect(within(contact).getByRole('link', { name: approved.writersLink })).toHaveAttribute(
      'href',
      '/skribenter',
    );
    expect(within(contact).getByTestId('contact-form')).toBeInTheDocument();
    expect(contact.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it('promises and shows nothing that does not exist, and no source protection (FR3.5, US-1007 FR1.2, FR2.6)', () => {
    const page = screen.getByTestId('about-page').textContent;
    expect(page).not.toMatch(approved.notShown);
    // The approved sentence is there once, and its words are nowhere else.
    const others = page.split(approved.noProtection);
    expect(others).toHaveLength(2);
    expect(others.join(' ')).not.toMatch(approved.notPromised);
  });
});
