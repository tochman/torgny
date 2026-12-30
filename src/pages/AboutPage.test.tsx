import { screen, within } from '@testing-library/react';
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
    labelsTitle: 'Så märker vi innehållet',
    invitation: 'Skriv för Torgny',
    contact: 'Kontakt',
    company:
      'Torgny ges ut av Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered.',
    address:
      'Alla mejl går till torgny-magasin@auctum.se. Välj vad det gäller, så fylls ämnesraden i.',
    // Each route: its link, the whole of its text, and the subject line or the page it opens.
    routes: [
      ['Allmän fråga', 'Allmän fråga', 'Fråga till Torgny'],
      [
        'Nyhetstips',
        'Nyhetstips Vi kan inte lova källskydd eller anonymitet. Skicka inte känsliga uppgifter.',
        'Nyhetstips',
      ],
      [
        'Skriv en artikel',
        'Skriv en artikel Så gör du om du vill skriva för Torgny.',
        '/skribenter',
      ],
      [
        'Fel i en artikel',
        'Fel i en artikel Det enklaste är länken under artikeln. Skriv annars vilken artikel det gäller.',
        'Fel i en artikel',
      ],
      [
        'Dina personuppgifter',
        'Dina personuppgifter Läs mer i vår integritetspolicy.',
        'Mina personuppgifter',
      ],
      ['Klagomål', 'Klagomål Om du är missnöjd med något vi har gjort eller beslutat.', 'Klagomål'],
      [
        'Olagligt innehåll',
        'Olagligt innehåll Skriv sidans adress och varför du anser att innehållet är olagligt.',
        'Olagligt innehåll',
      ],
    ],
    policy: 'integritetspolicy',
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
    address:
      'All e-mails go to torgny-magasin@auctum.se. Choose what it is about, and the subject line is filled in.',
    routes: [
      ['General question', 'General question', 'Question for Torgny'],
      [
        'News tip',
        'News tip We cannot promise source protection or anonymity. Please do not send sensitive details.',
        'News tip',
      ],
      ['Write an article', 'Write an article How to write for Torgny.', '/skribenter'],
      [
        'Error in an article',
        'Error in an article The easiest way is the link below the article. Otherwise, tell us which article it is.',
        'Error in an article',
      ],
      [
        'Your personal data',
        'Your personal data Read more in our privacy policy.',
        'My personal data',
      ],
      [
        'Complaint',
        'Complaint If you are unhappy with something we have done or decided.',
        'Complaint',
      ],
      [
        'Illegal content',
        "Illegal content Tell us the page's address and why you believe the content is illegal.",
        'Illegal content',
      ],
    ],
    policy: 'privacy policy',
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

  it('says which company runs Torgny, and shows the address as text (US-1007 FR1.1, FR2.5)', () => {
    const contact = screen.getByRole('region', { name: approved.contact });
    expect(contact).toHaveAttribute('id', 'kontakt');
    const texts = [...contact.querySelectorAll('p')].map((text) => text.textContent);
    expect(texts).toEqual([approved.company, approved.address]);
    expect(within(contact).getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute(
      'href',
      `mailto:${CONTACT_EMAIL}`,
    );
  });

  it('lists the seven routes, each with its subject line or page (US-1007 FR2.1 to FR2.4)', () => {
    const contact = screen.getByRole('region', { name: approved.contact });
    const items = within(contact).getAllByRole('listitem');
    const routes = items.map((item) => {
      const link = within(item).getAllByRole('link')[0]!;
      const href = link.getAttribute('href') ?? '';
      const [address, subject] = href.split('?subject=');
      if (subject !== undefined) expect(address).toBe('mailto:torgny-magasin@auctum.se');
      return [link.textContent, item.textContent, decodeURIComponent(subject ?? href)];
    });
    expect(routes).toEqual(approved.routes);
    expect(within(contact).getByRole('link', { name: approved.policy })).toHaveAttribute(
      'href',
      '/integritetspolicy',
    );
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
