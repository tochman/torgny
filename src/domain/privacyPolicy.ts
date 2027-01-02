// Torgny's privacy policy (US-1002 FR1), in the same form as the editorial line.
//
// Approved wording and a legal commitment by the company: change it only with the product owner's
// approval. It describes what the site and the people behind it do today. A change that makes a
// statement here untrue must change the text too (NFR1): a new provider, cookie or key in the browser,
// something new that is stored or logged, or another time for how long it is kept.
//
// The times for contributors are what the database does: editorial.texts_end and editorial.a_year_after in
// supabase/migrations/20261231140000_leaving.sql. So are the 24 hours for claps: the job
// "clap-addresses-delete" in 20270102090000_article_claps.sql. PrivacyPage.test.tsx compares them.
//
// What is measured after a yes is what src/lib/analytics.ts sends, and the 12 months are in
// src/lib/statisticsChoice.ts. The 14 months, and that Google measures nothing more by itself, are settings in
// Google Analytics, which no test can see (US-1014 FR5).
//
// To change it: change both languages, raise `version` by one, set `appliesFrom` to the day when the
// new text is published, and update PrivacyPage.test.tsx.
import { COMPANY, CONTACT_EMAIL } from '../app/contact';
import type { Language } from './article';
import type { EditorialLineText } from './editorialLine';

/**
 * Whether the product owner has approved this version. Until then the deploy job in .github/workflows/ci.yml
 * releases nothing.
 */
export const PRIVACY_APPROVED = true;

export interface PrivacyPolicy {
  version: number;
  /** The day from which this version applies, as YYYY-MM-DD. */
  appliesFrom: string;
  /** `{version}` and `{date}` in a section's text are filled in by the page (FR1.2). */
  texts: Record<Language, EditorialLineText>;
}

export const PRIVACY_POLICY: PrivacyPolicy = {
  version: 5,
  appliesFrom: '2027-01-02',
  texts: {
    sv: {
      title: 'Integritetspolicy',
      introduction:
        'Torgny samlar in så lite som möjligt om dig som läser, och räknar ditt besök bara om du har sagt ja. Här står vilka personuppgifter vi hanterar, varför och hur länge.',
      sections: [
        {
          heading: 'Vem ansvarar?',
          text: `${COMPANY.sv}, ger ut Torgny och är personuppgiftsansvarigt. Frågor om dina uppgifter skickar du till ${CONTACT_EMAIL}.`,
        },
        {
          heading: 'När du läser Torgny',
          points: [
            'Du behöver inget konto. Vi har inga annonsnätverk. Besöksstatistik har vi bara för den som har sagt ja. Den beskrivs i nästa avsnitt.',
            'När du öppnar en sida får våra leverantörer din IP-adress, sidans adress och uppgifter om din webbläsare. Det behövs för att visa sidan och skydda den mot missbruk. Netlify, som driver webbplatsen, sparar sina loggar i 30 dagar och därefter i arkiv i upp till 13 månader. Supabase, som driver databasen, sparar sina i upp till 7 dagar.',
            'När du söker skickas sökorden till Netlify och Supabase och kan finnas i deras loggar. Vi sparar dem inte själva.',
            'Rättslig grund: vårt berättigade intresse av att driva och skydda webbplatsen.',
          ],
        },
        {
          heading: 'Besöksstatistik, om du säger ja',
          points: [
            'Vi använder Google Analytics för att se hur många som läser Torgny, hur de hittar hit och vad de läser. Inget mäts och inget skickas till Google innan du har sagt ja. Säger du nej, eller svarar du inte, fungerar allt lika bra.',
            'Säger du ja får Google veta vilka sidor du öppnar, när och ungefär hur länge, om du läser en artikel till slutet, vilka andra webbplatser du går vidare till och vilken webbplats du kom från. Av andra webbplatser skickas bara domännamnet.',
            'Google får också din IP-adress och uppgifter om din webbläsare, som språk och skärmstorlek. Med dem räknar Google ut ungefär vilket land du är i och vilken typ av enhet du har. Enligt Google sparas IP-adressen inte i Google Analytics.',
            'En kaka med ett slumpmässigt nummer gör att flera besök från samma webbläsare kan kopplas ihop. Vi skickar inte ditt namn, din mejladress, det du söker efter, det du skriver i formulär, dina applåder eller din läslista. Verktyget där skribenter och redaktörer arbetar mäts inte.',
            'Uppgifterna används inte för annonser. Googles annonsfunktioner är avstängda.',
            'Google sparar uppgifterna i 14 månader, och ett nytt besök förlänger inte tiden. Sammanställda siffror, som hur många gånger en sida har öppnats, kan finnas kvar längre.',
            'Ditt svar gäller i 12 månader och sparas bara i din webbläsare. Sedan frågar vi igen. Det gör vi också om vi ändrar vad som mäts.',
            'Du kan ändra dig när som helst med ”Kakor och statistik” längst ned på Torgnys sidor. Ändrar du till nej slutar vi räkna och tar bort kakorna. Det som redan har skickats finns kvar hos Google tills tiden där har gått ut.',
            'Rättslig grund: ditt samtycke.',
          ],
        },
        {
          heading: 'Kakor och annat som sparas i din webbläsare',
          text: 'Här är allt som kan sparas i din webbläsare när du använder Torgny. Bara kakorna från Google Analytics kräver att du har sagt ja. Det andra behövs för något som du själv har valt, för att minnas ditt svar eller för att skydda webbplatsen. Du kan ta bort allt genom att rensa webbläsarens data för webbplatsen.',
          points: [
            'Ditt val av språk (torgny.interfaceLanguage), om du byter språk. Sparas av Torgny tills du rensar. Kräver inget ja.',
            'Din läslista (torgny.readingList), om du sparar en artikel. När du öppnar listan skickas artiklarnas adresser till vår server för att visa dem. Vi sparar dem inte där. Listan sparas av Torgny tills du rensar. Kräver inget ja.',
            'Dina applåder (torgny.claps), om du applåderar en artikel: en slumpmässig kod för artikeln och hur många applåder du har gett den. De försvinner härifrån när du ångrar dem. Sparas annars av Torgny tills du rensar. Kräver inget ja.',
            'Ditt svar om besöksstatistik (torgny.statistics), om du svarar: ja eller nej, när du svarade och på vilken version av frågan. Sparas av Torgny, gäller i 12 månader och ersätts när du svarar igen. Kräver inget ja.',
            'Din inloggning (torgny.editorial), om du skriver för Torgny eller arbetar i redaktionen. Sparas av Torgny tills du loggar ut. Kräver inget ja.',
            'Vilka delar av verktyget som är öppna (torgny.editor.section och delens namn), om du arbetar i redaktionen och öppnar eller stänger en del. Sparas av Torgny tills du rensar. Kräver inget ja.',
            'En säkerhetskaka från Cloudflare (__cf_bm), som servern som levererar bilder och artiklar kan skicka. Den skiljer människor från robotar och gäller i ungefär 30 minuter. Kräver inget ja.',
            'Kakor från Google Analytics (_ga och _ga_DNQFCLXFF2), bara om du har sagt ja. De innehåller ett slumpmässigt nummer för din webbläsare och uppgifter som håller ihop ett besök. De tas bort om du ändrar till nej, och finns annars kvar i högst 12 månader från ditt ja.',
          ],
        },
        {
          heading: 'När du applåderar en artikel',
          points: [
            'Du behöver inget konto. I vår databas hos Supabase sparar vi den slumpmässiga koden från din webbläsare, vilken artikel det gäller, hur många applåder du har gett den och när antalet senast ändrades. Koden är ny för varje artikel. Andra läsare ser bara det sammanlagda antalet.',
            'Applåderna finns kvar tills du ångrar dem eller artikeln tas bort för gott. Du kan bara ångra dem i samma webbläsare. Har du rensat webbläsarens data finns applåderna kvar, men varken du eller vi kan längre se att de är dina.',
            'För att stoppa den som försöker lämna väldigt många applåder räknar vi hur många som kommer från samma IP-adress. Vi sparar inte adressen, utan en kod som räknas fram ur den med en hemlig nyckel, tillsammans med timmen och antalet applåder. Det sparas skilt från applåderna, så att det inte visar vad någon har applåderat, och tas bort inom 24 timmar.',
            'Det som har tagits bort kan finnas i säkerhetskopior hos Supabase i upp till 7 dagar.',
            'Rättslig grund: vårt berättigade intresse av att visa vad läsarna uppskattar och att skydda applåderna mot missbruk.',
          ],
        },
        {
          heading: 'När du skriver till oss',
          points: [
            'Det här gäller mejl och kontaktformuläret.',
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
            'En redaktör bjuder in dig och skriver in ditt namn, din mejladress, språket för mejlen och din profil. Utan namn och mejladress kan du inte skriva för Torgny.',
            'Du får ett konto med din mejladress och ett lösenord. Tjänsten Fulcrum använder samma inloggning, så har du redan ett konto där är det samma konto.',
            'Vi sparar dina texter och bilder, när du skickade in dem, redaktörernas beslut och kommentarer, och vilka villkor du har godkänt och när. Redaktörerna ser inte ett utkast förrän du skickar in det.',
            'Vi mejlar dig inbjudan, länkar för lösenord och besked om dina texter. När du skickar in en text får Torgnys brevlåda ett mejl med ditt namn och textens rubrik.',
            'När din första text publiceras visar vi ditt namn och en profil som presenterar dig. En bild av dig är frivillig.',
            'Vi kan använda AI-tjänsten Anthropic för att föreslå bilder, beskriva bilder och skriva utkast till artiklar. Då skickas artikelns rubrik och ingress, bilden med dess titel och beskrivning, eller det underlag som utkastet bygger på. Anthropic tar normalt bort det inom 30 dagar.',
            'Rättslig grund: avtalet med dig, alltså villkoren för skribenter. Innan du har godkänt dem, och för att spara besluten om dina texter, är grunden vårt berättigade intresse av att ge ut magasinet.',
          ],
        },
        {
          heading: 'Så länge sparar vi det du skriver',
          points: [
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
          ],
        },
        {
          heading: 'Det vi publicerar',
          text: 'Våra artiklar kan innehålla personuppgifter. För journalistik gäller särskilda undantag från dataskyddsreglerna, så rättigheterna nedan gäller inte alltid där. Hör av dig om något är fel, så prövar vi det.',
        },
        {
          heading: 'Vilka får uppgifterna?',
          text: 'Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, kontona och bilderna, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret, inbjudningar, länkar för lösenord och besked om texter), one.com (mejlen), Anthropic (AI-hjälp till redaktionen) och, bara om du har sagt ja, Google Ireland Limited (besöksstatistiken). Vi säljer inga uppgifter. Netlify, Supabase, Resend, Anthropic och Google kan behandla uppgifter utanför EU, bland annat i USA, där Google LLC kan få dem. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify, Resend och Google och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.',
        },
        {
          heading: 'Dina rättigheter',
          text: `Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Har du sagt ja till besöksstatistik kan du när som helst ta tillbaka det med ”Kakor och statistik” längst ned på Torgnys sidor. Skriver du för Torgny kan du också få ut det du har lämnat till oss i en fil. Mejla ${CONTACT_EMAIL}, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.`,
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
        'Torgny collects as little as possible about you as a reader, and counts your visit only if you have said yes. This page says which personal data we handle, why and for how long.',
      sections: [
        {
          heading: 'Who is responsible?',
          text: `${COMPANY.en}, publishes Torgny and is the data controller. Send questions about your data to ${CONTACT_EMAIL}.`,
        },
        {
          heading: 'When you read Torgny',
          points: [
            'You do not need an account. We have no advertising networks. We have visitor statistics only for those who have said yes. The next section describes them.',
            "When you open a page, our providers receive your IP address, the page's address and details about your browser. This is needed to show the page and protect it from misuse. Netlify, which runs the website, keeps its logs for 30 days and then in an archive for up to 13 months. Supabase, which runs the database, keeps its logs for up to 7 days.",
            'When you search, the search words are sent to Netlify and Supabase and may be in their logs. We do not store them ourselves.',
            'Legal basis: our legitimate interest in running and protecting the website.',
          ],
        },
        {
          heading: 'Visitor statistics, if you say yes',
          points: [
            'We use Google Analytics to see how many people read Torgny, how they find it and what they read. Nothing is measured and nothing is sent to Google before you have said yes. If you say no, or do not answer, everything works just as well.',
            'If you say yes, Google learns which pages you open, when and roughly for how long, whether you read an article to the end, which other websites you go on to and which website you came from. For other websites, only the domain name is sent.',
            'Google also receives your IP address and details about your browser, such as its language and the size of your screen. From these, Google works out roughly which country you are in and what type of device you have. According to Google, the IP address is not stored in Google Analytics.',
            'A cookie with a random number makes it possible to connect several visits from the same browser. We do not send your name, your e-mail address, what you search for, what you write in forms, your claps or your reading list. The tool where contributors and editors work is not measured.',
            "The data is not used for advertising. Google's advertising functions are turned off.",
            'Google keeps the data for 14 months, and a new visit does not extend the time. Summarised figures, such as how many times a page has been opened, may remain longer.',
            'Your answer is valid for 12 months and is stored only in your browser. After that we ask again. We also do so if we change what is measured.',
            "You can change your mind at any time with “Cookies and statistics” at the bottom of Torgny's pages. If you change to no, we stop counting and remove the cookies. What has already been sent stays with Google until the time there has run out.",
            'Legal basis: your consent.',
          ],
        },
        {
          heading: 'Cookies and other things stored in your browser',
          text: "This is everything that can be stored in your browser when you use Torgny. Only the cookies from Google Analytics require that you have said yes. The rest is needed for something you have chosen yourself, to remember your answer or to protect the website. You can remove all of it by clearing your browser's data for the site.",
          points: [
            'Your choice of language (torgny.interfaceLanguage), if you change it. Stored by Torgny until you clear it. Does not require a yes.',
            "Your reading list (torgny.readingList), if you save an article. When you open the list, the articles' addresses are sent to our server to show them. We do not store them there. The list is stored by Torgny until you clear it. Does not require a yes.",
            'Your claps (torgny.claps), if you clap for an article: a random code for the article and how many claps you have given it. They are removed from here when you undo them. Otherwise stored by Torgny until you clear them. Does not require a yes.',
            'Your answer about visitor statistics (torgny.statistics), if you answer: yes or no, when you answered and which version of the question. Stored by Torgny, valid for 12 months and replaced when you answer again. Does not require a yes.',
            'Your sign-in (torgny.editorial), if you write for Torgny or work as an editor. Stored by Torgny until you sign out. Does not require a yes.',
            "Which parts of the tool are open (torgny.editor.section and the part's name), if you work as an editor and open or close a part. Stored by Torgny until you clear it. Does not require a yes.",
            'A security cookie from Cloudflare (__cf_bm), which the server that delivers images and articles may send. It tells people from robots and lasts about 30 minutes. Does not require a yes.',
            'Cookies from Google Analytics (_ga and _ga_DNQFCLXFF2), only if you have said yes. They contain a random number for your browser and details that hold a visit together. They are removed if you change to no, and otherwise remain for at most 12 months from your yes.',
          ],
        },
        {
          heading: 'When you clap for an article',
          points: [
            'You do not need an account. In our database at Supabase we store the random code from your browser, which article it is for, how many claps you have given it and when the number last changed. The code is new for each article. Other readers see only the total.',
            "The claps remain until you undo them or the article is deleted for good. You can only undo them in the same browser. If you have cleared your browser's data, the claps remain, but neither you nor we can see any longer that they are yours.",
            'To stop anyone who tries to leave a very large number of claps, we count how many come from the same IP address. We do not store the address, but a code that is calculated from it with a secret key, together with the hour and the number of claps. This is stored apart from the claps, so that it does not show what anybody has clapped for, and is deleted within 24 hours.',
            'What has been deleted may remain in backups at Supabase for up to 7 days.',
            'Legal basis: our legitimate interest in showing what readers appreciate and in protecting the claps from misuse.',
          ],
        },
        {
          heading: 'When you write to us',
          points: [
            'This applies to e-mail and the contact form.',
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
            'An editor invites you and enters your name, your e-mail address, the language of the e-mails and your profile. Without a name and an e-mail address you cannot write for Torgny.',
            'You get an account with your e-mail address and a password. The service Fulcrum uses the same sign-in, so if you already have an account there, it is the same account.',
            "We store your texts and pictures, when you submitted them, the editors' decisions and comments, and which terms you have accepted and when. The editors do not see a draft until you submit it.",
            "We e-mail you the invitation, links for passwords and decisions about your texts. When you submit a text, Torgny's mailbox receives an e-mail with your name and the text's headline.",
            'When your first text is published, we show your name and a profile that presents you. A picture of you is voluntary.',
            "We may use the AI service Anthropic to suggest images, describe images and write drafts of articles. We then send it the article's headline and introduction, the image with its title and description, or the material that the draft is based on. Anthropic normally deletes this within 30 days.",
            'Legal basis: the agreement with you, that is, the terms for contributors. Before you have accepted them, and for storing the decisions about your texts, the basis is our legitimate interest in publishing the magazine.',
          ],
        },
        {
          heading: 'How long we keep what you write',
          points: [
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
          ],
        },
        {
          heading: 'What we publish',
          text: 'Our articles may contain personal data. Journalism has special exemptions from the data protection rules, so the rights below do not always apply there. Tell us if something is wrong, and we will look into it.',
        },
        {
          heading: 'Who receives the data?',
          text: "Our providers: Netlify (the website), Supabase (the database, the accounts and the pictures, which are in Stockholm), Resend (sends messages from the contact form, invitations, links for passwords and decisions about texts), one.com (e-mail), Anthropic (AI help for the editors) and, only if you have said yes, Google Ireland Limited (visitor statistics). We do not sell any data. Netlify, Supabase, Resend, Anthropic and Google may process data outside the EU, including in the USA, where Google LLC may receive it. This is based on the EU-U.S. Data Privacy Framework for Netlify, Resend and Google and the EU's standard contractual clauses for Supabase, Resend and Anthropic.",
        },
        {
          heading: 'Your rights',
          text: `You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. If you have said yes to visitor statistics, you can withdraw it at any time with “Cookies and statistics” at the bottom of Torgny's pages. If you write for Torgny, you can also receive what you have given us in a file. E-mail ${CONTACT_EMAIL} and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.`,
        },
        {
          heading: 'Changes',
          text: 'If we change how we handle data, we change this text. Version {version}, applies from {date}.',
        },
      ],
    },
  },
};
