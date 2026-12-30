import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { PRIVACY_POLICY } from '../domain/privacyPolicy';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { PrivacyPage } from './PrivacyPage';

// The approved statements that bind the company, written out again so that a change to them is noticed
// (US-1002 NFR1): who is responsible, how long things are
// kept, who receives them, and the reader's rights.
const APPROVED = {
  sv: {
    title: 'Integritetspolicy',
    description: 'Vilka personuppgifter Torgny hanterar, varför och hur länge.',
    headings: [
      'Vem ansvarar?',
      'När du läser Torgny',
      'Det som sparas i din webbläsare',
      'När du skriver till oss',
      'När du skriver för Torgny',
      'Det vi publicerar',
      'Vilka får uppgifterna?',
      'Dina rättigheter',
      'Ändringar',
    ],
    binding: [
      'Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered, ger ut Torgny och är personuppgiftsansvarigt. Frågor om dina uppgifter skickar du till torgny-magasin@auctum.se.',
      'Netlify, som driver webbplatsen, sparar sina loggar i 30 dagar och därefter i arkiv i upp till 13 månader. Supabase, som driver databasen, sparar sina i upp till 7 dagar.',
      // "När du skriver till oss" as a whole (US-1013 FR6.1).
      'Vi får det du skriver och, om du anger dem, ditt namn och din mejladress. Vi använder det för att svara dig, bedöma din idé eller text och rätta fel.',
      'Skriver du i kontaktformuläret sparas meddelandet i vår databas hos Supabase och skickas till vår brevlåda med tjänsten Resend. Kopian i databasen tas bort automatiskt efter 12 månader. Resend sparar mejlet i upp till 30 dagar.',
      'Meddelandena läses av den på Auctum Solutions AB som ansvarar för Torgny. Brevlådan finns hos one.com.',
      'Leder det du skriver inte till en publicerad text tar vi bort mejlet senast 12 månader efter vår sista kontakt. Publicerar vi din text sparar vi mejlen så länge texten finns på webbplatsen.',
      'Rättslig grund: vårt berättigade intresse av att svara dig och ge ut magasinet.',
      'Skicka inte känsliga uppgifter som vi inte behöver. Vi kan inte lova källskydd för det du skickar till oss.',
      'Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen). Vi säljer inga uppgifter. Netlify, Supabase, Resend och Anthropic kan behandla uppgifter utanför EU, bland annat i USA. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify och Resend och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.',
      'Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Mejla torgny-magasin@auctum.se, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.',
    ],
    version: 'Version 2, gäller från 30 december 2026.',
  },
  en: {
    title: 'Privacy policy',
    description: 'Which personal data Torgny handles, why and for how long.',
    headings: [
      'Who is responsible?',
      'When you read Torgny',
      'What is stored in your browser',
      'When you write to us',
      'When you write for Torgny',
      'What we publish',
      'Who receives the data?',
      'Your rights',
      'Changes',
    ],
    binding: [
      'Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden, publishes Torgny and is the data controller. Send questions about your data to torgny-magasin@auctum.se.',
      'Netlify, which runs the website, keeps its logs for 30 days and then in an archive for up to 13 months. Supabase, which runs the database, keeps its logs for up to 7 days.',
      'We receive what you write and, if you give them, your name and e-mail address. We use it to answer you, consider your idea or text and correct errors.',
      'If you use the contact form, your message is saved in our database at Supabase and sent to our mailbox with the service Resend. The copy in the database is deleted automatically after 12 months. Resend keeps the e-mail for up to 30 days.',
      'The messages are read by the person at Auctum Solutions AB who is responsible for Torgny. The mailbox is at one.com.',
      'If what you write does not lead to a published text, we delete the e-mail no later than 12 months after our last contact. If we publish your text, we keep the e-mails for as long as the text is on the site.',
      'Legal basis: our legitimate interest in answering you and publishing the magazine.',
      'Please do not send sensitive details that we do not need. We cannot promise source protection for what you send us.',
      "Our providers: Netlify (the website), Supabase (the database, which is in Stockholm), Resend (sends messages from the contact form), one.com (e-mail) and Anthropic (AI help for the editors). We do not sell any data. Netlify, Supabase, Resend and Anthropic may process data outside the EU, including in the USA. This is based on the EU-U.S. Data Privacy Framework for Netlify and Resend and the EU's standard contractual clauses for Supabase, Resend and Anthropic.",
      'You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. E-mail torgny-magasin@auctum.se and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.',
    ],
    version: 'Version 2, applies from 30 December 2026.',
  },
};

describe.each(['sv', 'en'] as const)('PrivacyPage in %s (US-1002)', (language) => {
  const approved = APPROVED[language];

  beforeEach(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<PrivacyPage />, { path: '/integritetspolicy' });
  });

  it('has the whole policy, with the approved statements, version and date (FR1.1, FR1.2, NFR1)', () => {
    const page = screen.getByTestId('privacy-page');
    expect(screen.getByRole('heading', { level: 1, name: approved.title })).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(approved.headings);
    for (const statement of approved.binding) expect(page).toHaveTextContent(statement);
    expect(page).toHaveTextContent(approved.version);

    // Everything else in the text is there too, and nothing is left to fill in.
    const { introduction, sections } = PRIVACY_POLICY.texts[language];
    expect(page).toHaveTextContent(introduction);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      sections.flatMap((section) => section.points ?? []),
    );
    expect(page).not.toHaveTextContent(/[{}]/);
  });

  it('links the e-mail address and the authority, and nothing else (FR1.3)', () => {
    const links = screen
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(links).toEqual([
      [CONTACT_EMAIL, `mailto:${CONTACT_EMAIL}`],
      [CONTACT_EMAIL, `mailto:${CONTACT_EMAIL}`],
      ['imy.se', 'https://www.imy.se'],
    ]);
  });

  it('has its own title, description and address (FR2.3)', () => {
    expect(document.title).toBe(`${approved.title} – Torgny`);
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      approved.description,
    );
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${window.location.origin}/integritetspolicy`,
    );
  });
});

it('says the same in both languages: as many sections and points (US-1002 FR1.1)', () => {
  const shape = (language: 'sv' | 'en') =>
    PRIVACY_POLICY.texts[language].sections.map(({ text, points }) => [
      text !== undefined,
      points?.length ?? 0,
    ]);
  expect(shape('en')).toEqual(shape('sv'));
});
