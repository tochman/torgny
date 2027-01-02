import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import leaving from '../../supabase/migrations/20261231140000_leaving.sql?raw';
import claps from '../../supabase/migrations/20270102090000_article_claps.sql?raw';
import { CONTACT_EMAIL } from '../app/contact';
import { PRIVACY_POLICY } from '../domain/privacyPolicy';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import PrivacyPage from './PrivacyPage';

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
      'När du applåderar en artikel',
      'När du skriver till oss',
      'När du skriver för Torgny',
      'Så länge sparar vi det du skriver',
      'Det vi publicerar',
      'Vilka får uppgifterna?',
      'Dina rättigheter',
      'Ändringar',
    ],
    binding: [
      'Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered, ger ut Torgny och är personuppgiftsansvarigt. Frågor om dina uppgifter skickar du till torgny-magasin@auctum.se.',
      'Netlify, som driver webbplatsen, sparar sina loggar i 30 dagar och därefter i arkiv i upp till 13 månader. Supabase, som driver databasen, sparar sina i upp till 7 dagar.',
      // Claps, as a whole (US-0311 FR6.1).
      'Dina applåder, om du applåderar en artikel: en slumpmässig kod för artikeln och hur många applåder du har gett den. De försvinner härifrån när du ångrar dem.',
      'Du behöver inget konto. I vår databas hos Supabase sparar vi den slumpmässiga koden från din webbläsare, vilken artikel det gäller, hur många applåder du har gett den och när antalet senast ändrades. Koden är ny för varje artikel. Andra läsare ser bara det sammanlagda antalet.',
      'Applåderna finns kvar tills du ångrar dem eller artikeln tas bort för gott. Du kan bara ångra dem i samma webbläsare. Har du rensat webbläsarens data finns applåderna kvar, men varken du eller vi kan längre se att de är dina.',
      'För att stoppa den som försöker lämna väldigt många applåder räknar vi hur många som kommer från samma IP-adress. Vi sparar inte adressen, utan en kod som räknas fram ur den med en hemlig nyckel, tillsammans med timmen och antalet applåder. Det sparas skilt från applåderna, så att det inte visar vad någon har applåderat, och tas bort inom 24 timmar.',
      'Rättslig grund: vårt berättigade intresse av att visa vad läsarna uppskattar och att skydda applåderna mot missbruk.',
      // "När du skriver till oss" as a whole (US-1013 FR6.1).
      'Vi får det du skriver och, om du anger dem, ditt namn och din mejladress. Vi använder det för att svara dig, bedöma din idé eller text och rätta fel.',
      'Skriver du i kontaktformuläret sparas meddelandet i vår databas hos Supabase och skickas till vår brevlåda med tjänsten Resend. Kopian i databasen tas bort automatiskt efter 12 månader. Resend sparar mejlet i upp till 30 dagar.',
      'Meddelandena läses av den på Auctum Solutions AB som ansvarar för Torgny. Brevlådan finns hos one.com.',
      'Leder det du skriver inte till en publicerad text tar vi bort mejlet senast 12 månader efter vår sista kontakt. Publicerar vi din text sparar vi mejlen så länge texten finns på webbplatsen.',
      'Rättslig grund: vårt berättigade intresse av att svara dig och ge ut magasinet.',
      'Skicka inte känsliga uppgifter som vi inte behöver. Vi kan inte lova källskydd för det du skickar till oss.',
      // What a contributor is promised (leaving BR5.2, BR5.3).
      'Din inloggning, om du skriver för Torgny eller arbetar i redaktionen, tills du loggar ut.',
      'Det här gäller mejl och kontaktformuläret.',
      'En redaktör bjuder in dig och skriver in ditt namn, din mejladress, språket för mejlen och din profil. Utan namn och mejladress kan du inte skriva för Torgny.',
      'När din första text publiceras visar vi ditt namn och en profil som presenterar dig. En bild av dig är frivillig.',
      'Rättslig grund: avtalet med dig, alltså villkoren för skribenter. Innan du har godkänt dem, och för att spara besluten om dina texter, är grunden vårt berättigade intresse av att ge ut magasinet.',
      'Utkast och texter som du har fått tillbaka, och som aldrig har godkänts eller varit publicerade: tills du tar bort dem, eller 30 dagar efter att din tillgång har tagits bort. Du kan också ta bort en text som du har fått tillbaka efter att den har godkänts, om den aldrig har varit publicerad.',
      'Texter som vi har tackat nej till och som aldrig har varit publicerade: 12 månader efter beslutet, eller 30 dagar efter att din tillgång har tagits bort om det är tidigare. Hade vi först godkänt texten gäller alltid 12 månader.',
      'Andra texter som har godkänts, och alla som har varit publicerade, tas inte bort av sig själva. De finns kvar tills en administratör tar bort dem. Ändringar som du inte har skickat in tas bort 30 dagar efter att din tillgång har tagits bort.',
      'Bilder: högst två dygn efter att texten har tagits bort eller bilden inte längre används.',
      'Namn, mejladress, beslut och kommentarer: 12 månader efter att din tillgång har tagits bort. Kontot tas bort samtidigt, om det gjordes för Torgny och inte används till något annat.',
      'En inbjudan som inte används: 12 månader efter att den senast skickades. Har du skrivit för Torgny tidigare kan det ta 12 månader till.',
      'Uppgifter om en länk för att logga in: 30 dagar efter att den slutade gälla. Den senaste inbjudan sparas lika länge som ditt namn.',
      'Mejl om dina texter: din mejladress sparas i högst tre dagar i kön för utskick, och Resend sparar mejlet i upp till 30 dagar. Mejlen i Torgnys brevlåda tar vi bort senast efter 12 månader.',
      'Publicerade texter finns kvar med ditt namn och din profil. Uppgiften om vilka villkor du har godkänt finns också kvar, men efter 12 månader utan namn och mejladress.',
      'Det som har tagits bort kan finnas i säkerhetskopior hos Supabase i upp till 7 dagar.',
      'Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, kontona och bilderna, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret, inbjudningar, länkar för lösenord och besked om texter), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen). Vi säljer inga uppgifter. Netlify, Supabase, Resend och Anthropic kan behandla uppgifter utanför EU, bland annat i USA. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify och Resend och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.',
      'Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Skriver du för Torgny kan du också få ut det du har lämnat till oss i en fil. Mejla torgny-magasin@auctum.se, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.',
    ],
    version: 'Version 4, gäller från 2 januari 2027.',
  },
  en: {
    title: 'Privacy policy',
    description: 'Which personal data Torgny handles, why and for how long.',
    headings: [
      'Who is responsible?',
      'When you read Torgny',
      'What is stored in your browser',
      'When you clap for an article',
      'When you write to us',
      'When you write for Torgny',
      'How long we keep what you write',
      'What we publish',
      'Who receives the data?',
      'Your rights',
      'Changes',
    ],
    binding: [
      'Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden, publishes Torgny and is the data controller. Send questions about your data to torgny-magasin@auctum.se.',
      'Netlify, which runs the website, keeps its logs for 30 days and then in an archive for up to 13 months. Supabase, which runs the database, keeps its logs for up to 7 days.',
      'Your claps, if you clap for an article: a random code for the article and how many claps you have given it. They are removed from here when you undo them.',
      'You do not need an account. In our database at Supabase we store the random code from your browser, which article it is for, how many claps you have given it and when the number last changed. The code is new for each article. Other readers see only the total.',
      "The claps remain until you undo them or the article is deleted for good. You can only undo them in the same browser. If you have cleared your browser's data, the claps remain, but neither you nor we can see any longer that they are yours.",
      'To stop anyone who tries to leave a very large number of claps, we count how many come from the same IP address. We do not store the address, but a code that is calculated from it with a secret key, together with the hour and the number of claps. This is stored apart from the claps, so that it does not show what anybody has clapped for, and is deleted within 24 hours.',
      'Legal basis: our legitimate interest in showing what readers appreciate and in protecting the claps from misuse.',
      'We receive what you write and, if you give them, your name and e-mail address. We use it to answer you, consider your idea or text and correct errors.',
      'If you use the contact form, your message is saved in our database at Supabase and sent to our mailbox with the service Resend. The copy in the database is deleted automatically after 12 months. Resend keeps the e-mail for up to 30 days.',
      'The messages are read by the person at Auctum Solutions AB who is responsible for Torgny. The mailbox is at one.com.',
      'If what you write does not lead to a published text, we delete the e-mail no later than 12 months after our last contact. If we publish your text, we keep the e-mails for as long as the text is on the site.',
      'Legal basis: our legitimate interest in answering you and publishing the magazine.',
      'Please do not send sensitive details that we do not need. We cannot promise source protection for what you send us.',
      'Your sign-in, if you write for Torgny or work as an editor, until you sign out.',
      'Legal basis: the agreement with you, that is, the terms for contributors. Before you have accepted them, and for storing the decisions about your texts, the basis is our legitimate interest in publishing the magazine.',
      'Drafts and texts that have been returned to you, and that have never been accepted or published: until you delete them, or 30 days after your access has been removed. You can also delete a text that has been returned to you after it was accepted, if it has never been published.',
      'Texts that we have declined and that have never been published: 12 months after the decision, or 30 days after your access has been removed if that is earlier. If we had first accepted the text, it is always 12 months.',
      'Other texts that have been accepted, and all that have been published, are not deleted automatically. They remain until an administrator deletes them. Changes that you have not submitted are deleted 30 days after your access has been removed.',
      'Pictures: at most two days after the text has been deleted or the picture is no longer used.',
      'Name, e-mail address, decisions and comments: 12 months after your access has been removed. The account is deleted at the same time, if it was made for Torgny and is not used for anything else.',
      'An invitation that is not used: 12 months after it was last sent. If you have written for Torgny before, it may take another 12 months.',
      'Details of a link for signing in: 30 days after it stopped being valid. The latest invitation is kept for as long as your name.',
      "E-mails about your texts: your e-mail address is kept for at most three days in the queue for sending, and Resend keeps the e-mail for up to 30 days. We delete the e-mails in Torgny's mailbox after 12 months at the latest.",
      'Published texts remain with your name and your profile. The record of which terms you have accepted also remains, but after 12 months without your name and e-mail address.',
      'What has been deleted may remain in backups at Supabase for up to 7 days.',
      "Our providers: Netlify (the website), Supabase (the database, the accounts and the pictures, which are in Stockholm), Resend (sends messages from the contact form, invitations, links for passwords and decisions about texts), one.com (e-mail) and Anthropic (AI help for the editors). We do not sell any data. Netlify, Supabase, Resend and Anthropic may process data outside the EU, including in the USA. This is based on the EU-U.S. Data Privacy Framework for Netlify and Resend and the EU's standard contractual clauses for Supabase, Resend and Anthropic.",
      'You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. If you write for Torgny, you can also receive what you have given us in a file. E-mail torgny-magasin@auctum.se and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.',
    ],
    version: 'Version 4, applies from 2 January 2027.',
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

it('promises the times that the database keeps (leaving NFR4.31)', () => {
  /** What the one function in the migration that has the time adds to a day. */
  const added = (name: string) =>
    new RegExp(`function editorial\\.${name}\\([^$]*\\$\\$[^$]*interval '([^']+)'`).exec(
      leaving,
    )?.[1];
  const [days, inDays] = added('texts_end')?.split(' ') ?? [];
  const [months, inMonths] = added('a_year_after')?.split(' ') ?? [];
  expect([inDays, inMonths]).toEqual(['days', 'months']);
  const links =
    /least\(l\.used_at, l\.stopped_at, l\.valid_until\) < now\(\) - interval '(\d+) days'/;
  const linkDays = links.exec(leaving)?.[1];

  const heading = {
    sv: 'Så länge sparar vi det du skriver',
    en: 'How long we keep what you write',
  };
  const points = (['sv', 'en'] as const).map(
    (language) =>
      PRIVACY_POLICY.texts[language].sections.find((one) => one.heading === heading[language])
        ?.points ?? [],
  );
  for (const [drafts, declined, kept, , person, invitation, link] of points) {
    expect(drafts).toMatch(new RegExp(`\\b${days} (?:dagar|days)`));
    // One that has been accepted or published goes back to the editors after a removal, so the point leaves it out.
    expect(drafts).toMatch(
      /^[^:]*(?:som aldrig har godkänts eller varit publicerade|that have never been accepted or published):/,
    );
    expect(declined).toMatch(
      new RegExp(`\\b${months} (?:månader|months).*\\b${days} (?:dagar|days)`),
    );
    // A declined text that has been published is never deleted by itself, so the point leaves it out.
    expect(declined).toMatch(
      /^[^:]*(?:som aldrig har varit publicerade|that have never been published):/,
    );
    // Accepted, never published and then declined: a removal does not make it earlier.
    expect(declined).toMatch(
      new RegExp(
        `(?:godkänt texten gäller alltid ${months} månader|accepted the text, it is always ${months} months)\\.$`,
      ),
    );
    expect(kept).toMatch(new RegExp(`\\b${days} (?:dagar|days)`));
    expect(person).toMatch(new RegExp(`\\b${months} (?:månader|months)`));
    expect(invitation).toMatch(new RegExp(`\\b${months} (?:månader|months).*\\b${months} `));
    expect(link).toMatch(new RegExp(`\\b${linkDays} (?:dagar|days)`));
  }
});

it('promises the 24 hours that the database keeps for the addresses of claps (US-0311 FR5.4)', () => {
  const [, minute, hours] =
    /'clap-addresses-delete',\s*'(\d+) \* \* \* \*',[^;]*interval '(\d+) hours'/.exec(claps) ?? [];
  // It runs every hour, at this minute, and deletes what is this old, so nothing gets older than both together.
  expect(Number(hours) + Number(minute) / 60).toBeLessThan(24);
  for (const language of ['sv', 'en'] as const) {
    expect(JSON.stringify(PRIVACY_POLICY.texts[language])).toMatch(/(?:inom|within) 24 (?:timmar|hours)/);
  }
});

it('no longer says that a presentation is voluntary (leaving BR5.3)', () => {
  expect(JSON.stringify(PRIVACY_POLICY)).not.toMatch(/om du vill, en presentation|if you wish, a/);
});

it('says the same in both languages: as many sections and points (US-1002 FR1.1)', () => {
  const shape = (language: 'sv' | 'en') =>
    PRIVACY_POLICY.texts[language].sections.map(({ text, points }) => [
      text !== undefined,
      points?.length ?? 0,
    ]);
  expect(shape('en')).toEqual(shape('sv'));
});
