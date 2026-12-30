// Torgny's privacy policy (US-1002 FR1), in the same form as the editorial line.
//
// Approved wording and a legal commitment by the company: change it only with the product owner's
// approval. It describes what the site and the people behind it do today. A change that makes a
// statement here untrue must change the text too (NFR1): a new provider, cookie or key in the browser,
// something new that is stored or logged, or another time for how long it is kept.
//
// To change it: change both languages, raise `version` by one, set `appliesFrom` to the day when the
// new text is published, and update PrivacyPage.test.tsx.
import { COMPANY, CONTACT_EMAIL } from '../app/contact';
import type { Language } from './article';
import type { EditorialLineText } from './editorialLine';

export interface PrivacyPolicy {
  version: number;
  /** The day from which this version applies, as YYYY-MM-DD. */
  appliesFrom: string;
  /** `{version}` and `{date}` in a section's text are filled in by the page (FR1.2). */
  texts: Record<Language, EditorialLineText>;
}

export const PRIVACY_POLICY: PrivacyPolicy = {
  version: 2,
  appliesFrom: '2026-12-30',
  texts: {
    sv: {
      title: 'Integritetspolicy',
      introduction:
        'Torgny samlar in så lite som möjligt om dig som läser. Här står vilka personuppgifter vi hanterar, varför och hur länge.',
      sections: [
        {
          heading: 'Vem ansvarar?',
          text: `${COMPANY.sv}, ger ut Torgny och är personuppgiftsansvarigt. Frågor om dina uppgifter skickar du till ${CONTACT_EMAIL}.`,
        },
        {
          heading: 'När du läser Torgny',
          points: [
            'Du behöver inget konto. Vi har ingen besöksstatistik, ingen spårning och inga annonsnätverk.',
            'När du öppnar en sida får våra leverantörer din IP-adress, sidans adress och uppgifter om din webbläsare. Det behövs för att visa sidan och skydda den mot missbruk. Netlify, som driver webbplatsen, sparar sina loggar i 30 dagar och därefter i arkiv i upp till 13 månader. Supabase, som driver databasen, sparar sina i upp till 7 dagar.',
            'När du söker skickas sökorden till Netlify och Supabase och kan finnas i deras loggar. Vi sparar dem inte själva.',
            'Rättslig grund: vårt berättigade intresse av att driva och skydda webbplatsen.',
          ],
        },
        {
          heading: 'Det som sparas i din webbläsare',
          points: [
            'Ditt val av språk, om du byter språk.',
            'Din läslista, om du sparar en artikel. När du öppnar listan skickas artiklarnas adresser till vår server för att visa dem. Vi sparar dem inte där.',
            'Inget av detta kräver samtycke, eftersom det behövs för en funktion som du själv har valt. Du tar bort det genom att rensa webbläsarens data för webbplatsen.',
            'Torgny använder inga egna kakor. Servern som levererar bilder och artiklar kan skicka en säkerhetskaka från Cloudflare, som skiljer människor från robotar och gäller i ungefär 30 minuter.',
          ],
        },
        {
          heading: 'När du skriver till oss',
          points: [
            'Vi får det du skriver och, om du anger dem, ditt namn och din mejladress. Vi använder det för att svara dig, bedöma din idé eller text och rätta fel.',
            'Skriver du i kontaktformuläret sparas meddelandet i vår databas hos Supabase och skickas till vår brevlåda med tjänsten Resend. Kopian i databasen tas bort automatiskt efter 12 månader. Resend sparar mejlet i upp till 30 dagar.',
            'Meddelandena läses av den på Auctum Solutions AB som ansvarar för Torgny. Brevlådan finns hos one.com.',
            'Leder det du skriver inte till en publicerad text tar vi bort mejlet senast 12 månader efter vår sista kontakt. Publicerar vi din text sparar vi mejlen så länge texten finns på webbplatsen.',
            'Rättslig grund: vårt berättigade intresse av att svara dig och ge ut magasinet.',
            'Skicka inte känsliga uppgifter som vi inte behöver. Vi kan inte lova källskydd för det du skickar till oss.',
          ],
        },
        {
          heading: 'När du skriver för Torgny',
          points: [
            'Vi visar ditt namn, din text och, om du vill, en presentation och en bild. De finns kvar tills vi tar bort dem.',
            'Vi kan använda AI-tjänsten Anthropic för att föreslå bilder, beskriva bilder och skriva utkast till artiklar. Då skickas artikelns rubrik och ingress, bilden med dess titel och beskrivning, eller det underlag som utkastet bygger på. Anthropic tar normalt bort det inom 30 dagar.',
          ],
        },
        {
          heading: 'Det vi publicerar',
          text: 'Våra artiklar kan innehålla personuppgifter. För journalistik gäller särskilda undantag från dataskyddsreglerna, så rättigheterna nedan gäller inte alltid där. Hör av dig om något är fel, så prövar vi det.',
        },
        {
          heading: 'Vilka får uppgifterna?',
          text: 'Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen). Vi säljer inga uppgifter. Netlify, Supabase, Resend och Anthropic kan behandla uppgifter utanför EU, bland annat i USA. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify och Resend och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.',
        },
        {
          heading: 'Dina rättigheter',
          text: `Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Mejla ${CONTACT_EMAIL}, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.`,
        },
        {
          heading: 'Ändringar',
          text: 'Ändrar vi hur vi hanterar uppgifter ändrar vi den här texten. Version {version}, gäller från {date}.',
        },
      ],
    },
    en: {
      title: 'Privacy policy',
      introduction:
        'Torgny collects as little as possible about you as a reader. This page says which personal data we handle, why and for how long.',
      sections: [
        {
          heading: 'Who is responsible?',
          text: `${COMPANY.en}, publishes Torgny and is the data controller. Send questions about your data to ${CONTACT_EMAIL}.`,
        },
        {
          heading: 'When you read Torgny',
          points: [
            'You do not need an account. We have no visitor statistics, no tracking and no advertising networks.',
            "When you open a page, our providers receive your IP address, the page's address and details about your browser. This is needed to show the page and protect it from misuse. Netlify, which runs the website, keeps its logs for 30 days and then in an archive for up to 13 months. Supabase, which runs the database, keeps its logs for up to 7 days.",
            'When you search, the search words are sent to Netlify and Supabase and may be in their logs. We do not store them ourselves.',
            'Legal basis: our legitimate interest in running and protecting the website.',
          ],
        },
        {
          heading: 'What is stored in your browser',
          points: [
            'Your choice of language, if you change it.',
            "Your reading list, if you save an article. When you open the list, the articles' addresses are sent to our server to show them. We do not store them there.",
            "None of this requires consent, because it is needed for a function you have chosen yourself. You remove it by clearing your browser's data for the site.",
            'Torgny sets no cookies of its own. The server that delivers images and articles may send a security cookie from Cloudflare, which tells people from robots and lasts about 30 minutes.',
          ],
        },
        {
          heading: 'When you write to us',
          points: [
            'We receive what you write and, if you give them, your name and e-mail address. We use it to answer you, consider your idea or text and correct errors.',
            'If you use the contact form, your message is saved in our database at Supabase and sent to our mailbox with the service Resend. The copy in the database is deleted automatically after 12 months. Resend keeps the e-mail for up to 30 days.',
            'The messages are read by the person at Auctum Solutions AB who is responsible for Torgny. The mailbox is at one.com.',
            'If what you write does not lead to a published text, we delete the e-mail no later than 12 months after our last contact. If we publish your text, we keep the e-mails for as long as the text is on the site.',
            'Legal basis: our legitimate interest in answering you and publishing the magazine.',
            'Please do not send sensitive details that we do not need. We cannot promise source protection for what you send us.',
          ],
        },
        {
          heading: 'When you write for Torgny',
          points: [
            'We show your name, your text and, if you wish, a presentation and a picture. They remain until we remove them.',
            "We may use the AI service Anthropic to suggest images, describe images and write drafts of articles. We then send it the article's headline and introduction, the image with its title and description, or the material that the draft is based on. Anthropic normally deletes this within 30 days.",
          ],
        },
        {
          heading: 'What we publish',
          text: 'Our articles may contain personal data. Journalism has special exemptions from the data protection rules, so the rights below do not always apply there. Tell us if something is wrong, and we will look into it.',
        },
        {
          heading: 'Who receives the data?',
          text: "Our providers: Netlify (the website), Supabase (the database, which is in Stockholm), Resend (sends messages from the contact form), one.com (e-mail) and Anthropic (AI help for the editors). We do not sell any data. Netlify, Supabase, Resend and Anthropic may process data outside the EU, including in the USA. This is based on the EU-U.S. Data Privacy Framework for Netlify and Resend and the EU's standard contractual clauses for Supabase, Resend and Anthropic.",
        },
        {
          heading: 'Your rights',
          text: `You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. E-mail ${CONTACT_EMAIL} and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.`,
        },
        {
          heading: 'Changes',
          text: 'If we change how we handle data, we change this text. Version {version}, applies from {date}.',
        },
      ],
    },
  },
};
