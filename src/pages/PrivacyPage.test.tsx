import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import workflow from '../../.github/workflows/ci.yml?raw';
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
      'Besöksstatistik, om du säger ja',
      'Kakor och annat som sparas i din webbläsare',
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
      // Visitor statistics, cookies and everything else in the browser, as a whole (US-1014 FR6.1, FR6.2).
      'Vi använder Google Analytics för att se hur många som läser Torgny, hur de hittar hit och vad de läser. Inget mäts och inget skickas till Google innan du har sagt ja. Säger du nej, eller svarar du inte, fungerar allt lika bra.',
      'Säger du ja får Google veta vilka sidor du öppnar, när och ungefär hur länge, om du läser en artikel till slutet, vilka andra webbplatser du går vidare till och vilken webbplats du kom från. Av andra webbplatser skickas bara domännamnet.',
      'Google får också din IP-adress och uppgifter om din webbläsare, som språk och skärmstorlek. Med dem räknar Google ut ungefär vilket land du är i och vilken typ av enhet du har. Enligt Google sparas IP-adressen inte i Google Analytics.',
      'En kaka med ett slumpmässigt nummer gör att flera besök från samma webbläsare kan kopplas ihop. Vi skickar inte ditt namn, din mejladress, det du söker efter, det du skriver i formulär, dina applåder eller din läslista. Verktyget där skribenter och redaktörer arbetar mäts inte.',
      'Uppgifterna används inte för annonser. Googles annonsfunktioner är avstängda.',
      'Google sparar uppgifterna i 14 månader, och ett nytt besök förlänger inte tiden. Sammanställda siffror, som hur många gånger en sida har öppnats, kan finnas kvar längre.',
      'Ditt svar gäller i 12 månader och sparas bara i din webbläsare. Sedan frågar vi igen. Det gör vi också om vi ändrar vad som mäts.',
      'Du kan ändra dig när som helst med ”Kakor och statistik” längst ned på Torgnys sidor. Ändrar du till nej slutar vi räkna och tar bort kakorna. Det som redan har skickats finns kvar hos Google tills tiden där har gått ut.',
      'Rättslig grund: ditt samtycke.',
      'Här är allt som kan sparas i din webbläsare när du använder Torgny. Bara kakorna från Google Analytics kräver att du har sagt ja. Det andra behövs för något som du själv har valt, för att minnas ditt svar eller för att skydda webbplatsen. Du kan ta bort allt genom att rensa webbläsarens data för webbplatsen.',
      'Ditt val av språk (torgny.interfaceLanguage), om du byter språk. Sparas av Torgny tills du rensar. Kräver inget ja.',
      'Din läslista (torgny.readingList), om du sparar en artikel. När du öppnar listan skickas artiklarnas adresser till vår server för att visa dem. Vi sparar dem inte där. Listan sparas av Torgny tills du rensar. Kräver inget ja.',
      'Dina applåder (torgny.claps), om du applåderar en artikel: en slumpmässig kod för artikeln och hur många applåder du har gett den. De försvinner härifrån när du ångrar dem. Sparas annars av Torgny tills du rensar. Kräver inget ja.',
      'Ditt svar om besöksstatistik (torgny.statistics), om du svarar: ja eller nej, när du svarade och på vilken version av frågan. Sparas av Torgny, gäller i 12 månader och ersätts när du svarar igen. Kräver inget ja.',
      'Din inloggning (torgny.editorial), om du skriver för Torgny eller arbetar i redaktionen. Sparas av Torgny tills du loggar ut. Kräver inget ja.',
      'Vilka delar av verktyget som är öppna (torgny.editor.section och delens namn), om du arbetar i redaktionen och öppnar eller stänger en del. Sparas av Torgny tills du rensar. Kräver inget ja.',
      'En säkerhetskaka från Cloudflare (__cf_bm), som servern som levererar bilder och artiklar kan skicka. Den skiljer människor från robotar och gäller i ungefär 30 minuter. Kräver inget ja.',
      'Kakor från Google Analytics (_ga och _ga_DNQFCLXFF2), bara om du har sagt ja. De innehåller ett slumpmässigt nummer för din webbläsare och uppgifter som håller ihop ett besök. De tas bort om du ändrar till nej, och finns annars kvar i högst 12 månader från ditt ja.',
      // Claps, as a whole (US-0311 FR6.1).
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
      'Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, kontona och bilderna, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret, inbjudningar, länkar för lösenord och besked om texter), one.com (mejlen), Anthropic (AI-hjälp till redaktionen) och, bara om du har sagt ja, Google Ireland Limited (besöksstatistiken). Vi säljer inga uppgifter. Netlify, Supabase, Resend, Anthropic och Google kan behandla uppgifter utanför EU, bland annat i USA, där Google LLC kan få dem. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify, Resend och Google och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.',
      'Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Har du sagt ja till besöksstatistik kan du när som helst ta tillbaka det med ”Kakor och statistik” längst ned på Torgnys sidor. Skriver du för Torgny kan du också få ut det du har lämnat till oss i en fil. Mejla torgny-magasin@auctum.se, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.',
    ],
    version: 'Version 5, gäller från 2 januari 2027.',
  },
  en: {
    title: 'Privacy policy',
    description: 'Which personal data Torgny handles, why and for how long.',
    headings: [
      'Who is responsible?',
      'When you read Torgny',
      'Visitor statistics, if you say yes',
      'Cookies and other things stored in your browser',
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
      // Visitor statistics, cookies and everything else in the browser, as a whole (US-1014 FR6.1, FR6.2).
      'We use Google Analytics to see how many people read Torgny, how they find it and what they read. Nothing is measured and nothing is sent to Google before you have said yes. If you say no, or do not answer, everything works just as well.',
      'If you say yes, Google learns which pages you open, when and roughly for how long, whether you read an article to the end, which other websites you go on to and which website you came from. For other websites, only the domain name is sent.',
      'Google also receives your IP address and details about your browser, such as its language and the size of your screen. From these, Google works out roughly which country you are in and what type of device you have. According to Google, the IP address is not stored in Google Analytics.',
      'A cookie with a random number makes it possible to connect several visits from the same browser. We do not send your name, your e-mail address, what you search for, what you write in forms, your claps or your reading list. The tool where contributors and editors work is not measured.',
      "The data is not used for advertising. Google's advertising functions are turned off.",
      'Google keeps the data for 14 months, and a new visit does not extend the time. Summarised figures, such as how many times a page has been opened, may remain longer.',
      'Your answer is valid for 12 months and is stored only in your browser. After that we ask again. We also do so if we change what is measured.',
      "You can change your mind at any time with “Cookies and statistics” at the bottom of Torgny's pages. If you change to no, we stop counting and remove the cookies. What has already been sent stays with Google until the time there has run out.",
      'Legal basis: your consent.',
      "This is everything that can be stored in your browser when you use Torgny. Only the cookies from Google Analytics require that you have said yes. The rest is needed for something you have chosen yourself, to remember your answer or to protect the website. You can remove all of it by clearing your browser's data for the site.",
      'Your choice of language (torgny.interfaceLanguage), if you change it. Stored by Torgny until you clear it. Does not require a yes.',
      "Your reading list (torgny.readingList), if you save an article. When you open the list, the articles' addresses are sent to our server to show them. We do not store them there. The list is stored by Torgny until you clear it. Does not require a yes.",
      'Your claps (torgny.claps), if you clap for an article: a random code for the article and how many claps you have given it. They are removed from here when you undo them. Otherwise stored by Torgny until you clear them. Does not require a yes.',
      'Your answer about visitor statistics (torgny.statistics), if you answer: yes or no, when you answered and which version of the question. Stored by Torgny, valid for 12 months and replaced when you answer again. Does not require a yes.',
      'Your sign-in (torgny.editorial), if you write for Torgny or work as an editor. Stored by Torgny until you sign out. Does not require a yes.',
      "Which parts of the tool are open (torgny.editor.section and the part's name), if you work as an editor and open or close a part. Stored by Torgny until you clear it. Does not require a yes.",
      'A security cookie from Cloudflare (__cf_bm), which the server that delivers images and articles may send. It tells people from robots and lasts about 30 minutes. Does not require a yes.',
      'Cookies from Google Analytics (_ga and _ga_DNQFCLXFF2), only if you have said yes. They contain a random number for your browser and details that hold a visit together. They are removed if you change to no, and otherwise remain for at most 12 months from your yes.',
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
      "Our providers: Netlify (the website), Supabase (the database, the accounts and the pictures, which are in Stockholm), Resend (sends messages from the contact form, invitations, links for passwords and decisions about texts), one.com (e-mail), Anthropic (AI help for the editors) and, only if you have said yes, Google Ireland Limited (visitor statistics). We do not sell any data. Netlify, Supabase, Resend, Anthropic and Google may process data outside the EU, including in the USA, where Google LLC may receive it. This is based on the EU-U.S. Data Privacy Framework for Netlify, Resend and Google and the EU's standard contractual clauses for Supabase, Resend and Anthropic.",
      "You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. If you have said yes to visitor statistics, you can withdraw it at any time with “Cookies and statistics” at the bottom of Torgny's pages. If you write for Torgny, you can also receive what you have given us in a file. E-mail torgny-magasin@auctum.se and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.",
    ],
    version: 'Version 5, applies from 2 January 2027.',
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

it('names everything that the code saves in the browser, and the cookies of the live ID (US-1014 FR6.2)', () => {
  const sources = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '!../**/*.test.*'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  const keys = Object.values(sources).flatMap((source) =>
    [...source.matchAll(/(?:=|=>) ['`](torgny\.[A-Za-z.]*[A-Za-z])/g)].map(([, key]) => key ?? ''),
  );
  expect(keys.length).toBeGreaterThanOrEqual(6);
  const id = /VITE_GA_MEASUREMENT_ID: G-(\w{10})\n/.exec(workflow)?.[1];
  for (const language of ['sv', 'en'] as const) {
    const text = JSON.stringify(PRIVACY_POLICY.texts[language]);
    for (const name of [...keys, '__cf_bm', `_ga_${id}`]) expect(text).toContain(name);
  }
});

it('no longer says that nothing is measured, or that no cookies are set (US-1014 FR6.1)', () => {
  expect(JSON.stringify(PRIVACY_POLICY)).not.toMatch(
    /ingen besöksstatistik|ingen spårning|inga egna kakor|no visitor statistics|no tracking|no cookies/,
  );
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
