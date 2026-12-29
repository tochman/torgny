# Requirements: a privacy policy (US-1002)

## Intent analysis

People can now e-mail ideas and texts to Torgny, and the site says nothing about how their details are handled. Torgny shall have a short policy that is true today, easy to find and easy to understand. It describes what the site does, not what later stories may add.

Sources: the request, US-1002 in `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md`, the answers Q1 to Q5 in `requirements-analysis-questions.md`, the code scan (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`) and the outside sources under "Facts looked up".

## Functional requirements

### FR1: The policy

- **FR1.1** `/integritetspolicy` shows the text under "Wording" in the site's language, Swedish or English. (US-1002)
- **FR1.2** The page shows the policy's version and the date it applies from. (US-1002)
- **FR1.3** The e-mail address and IMY's website are links. (US-1002: how to exercise rights and complain)
- **FR1.4** The page is shown in full even if articles cannot be fetched. (same as the invitation page)

### FR2: Finding it

- **FR2.1** The footer of every public page, and the menu on a small screen, link to the policy: "Integritetspolicy" / "Privacy policy". (US-1002: publicly accessible)
- **FR2.2** The invitation page `/skribenter` links to the policy beside the e-mail address, with the text in "Wording". (request: people should know before they write)
- **FR2.3** The page has its own title, description and share preview. The share preview is in Swedish, as for the site's other pages.

### FR3: Search words

- **FR3.1** When a search for articles or contributors fails, our own error log records the error's code, not the search words. (Q4)

## Non-functional requirements

- **NFR1** Every statement in the policy matches the code or a source named here. A change that makes a statement untrue must change the policy too; a comment beside the text says so.
- **NFR2** The page passes the same automatic accessibility check as the About page.
- **NFR3** The checks after a deployment and the twice-daily site check cover the page by its title.

## Wording

For the product owner's approval (Q5). Approving these requirements approves this text. Version 1, applies from the day it is deployed.

### Swedish

**Integritetspolicy**

Torgny samlar in så lite som möjligt om dig som läser. Här står vilka personuppgifter vi hanterar, varför och hur länge.

**Vem ansvarar?**
Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered, ger ut Torgny och är personuppgiftsansvarigt. Frågor om dina uppgifter skickar du till torgny-magasin@auctum.se.

**När du läser Torgny**
- Du behöver inget konto. Vi har ingen besöksstatistik, ingen spårning och inga annonsnätverk.
- När du öppnar en sida får våra leverantörer din IP-adress, sidans adress och uppgifter om din webbläsare. Det behövs för att visa sidan och skydda den mot missbruk. Netlify, som driver webbplatsen, sparar sina loggar i 30 dagar och därefter i arkiv i upp till 13 månader. Supabase, som driver databasen, sparar sina i upp till 7 dagar.
- När du söker skickas sökorden till Netlify och Supabase och kan finnas i deras loggar. Vi sparar dem inte själva.
- Rättslig grund: vårt berättigade intresse av att driva och skydda webbplatsen.

**Det som sparas i din webbläsare**
- Ditt val av språk, om du byter språk.
- Din läslista, om du sparar en artikel. När du öppnar listan skickas artiklarnas adresser till vår server för att visa dem. Vi sparar dem inte där.
- Inget av detta kräver samtycke, eftersom det behövs för en funktion som du själv har valt. Du tar bort det genom att rensa webbläsarens data för webbplatsen.
- Torgny använder inga egna kakor. Servern som levererar bilder och artiklar kan skicka en säkerhetskaka från Cloudflare, som skiljer människor från robotar och gäller i ungefär 30 minuter.

**När du mejlar oss**
- Vi får ditt namn, din mejladress och det du skriver. Vi använder det för att svara dig, bedöma din idé eller text och rätta fel.
- Mejlen läses av den på Auctum Solutions AB som ansvarar för Torgny. Brevlådan finns hos one.com.
- Leder mejlet inte till en publicerad text tar vi bort det senast 12 månader efter vår sista kontakt. Publicerar vi din text sparar vi mejlen så länge texten finns på webbplatsen.
- Rättslig grund: vårt berättigade intresse av att svara dig och ge ut magasinet.
- Skicka inte känsliga uppgifter som vi inte behöver. Vi kan inte lova källskydd för det du mejlar.

**När du skriver för Torgny**
- Vi visar ditt namn, din text och, om du vill, en presentation och en bild. De finns kvar tills vi tar bort dem.
- Vi kan använda AI-tjänsten Anthropic för att föreslå bilder, beskriva bilder och skriva utkast till artiklar. Då skickas artikelns rubrik och ingress, bilden med dess titel och beskrivning, eller det underlag som utkastet bygger på. Anthropic tar normalt bort det inom 30 dagar.

**Det vi publicerar**
Våra artiklar kan innehålla personuppgifter. För journalistik gäller särskilda undantag från dataskyddsreglerna, så rättigheterna nedan gäller inte alltid där. Hör av dig om något är fel, så prövar vi det.

**Vilka får uppgifterna?**
Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, som finns i Stockholm), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen). Vi säljer inga uppgifter. Netlify, Supabase och Anthropic kan behandla uppgifter utanför EU, bland annat i USA. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify och EU:s standardavtalsklausuler för Supabase och Anthropic.

**Dina rättigheter**
Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade eller borttagna, begära att vi begränsar användningen och invända mot den. Mejla torgny-magasin@auctum.se, så svarar vi inom en månad. Vi fattar inga automatiska beslut om dig. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten, imy.se.

**Ändringar**
Ändrar vi hur vi hanterar uppgifter ändrar vi den här texten. Version 1, gäller från {datum}.

### English

**Privacy policy**

Torgny collects as little as possible about you as a reader. This page says which personal data we handle, why and for how long.

**Who is responsible?**
Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden, publishes Torgny and is the data controller. Send questions about your data to torgny-magasin@auctum.se.

**When you read Torgny**
- You do not need an account. We have no visitor statistics, no tracking and no advertising networks.
- When you open a page, our providers receive your IP address, the page's address and details about your browser. This is needed to show the page and protect it from misuse. Netlify, which runs the website, keeps its logs for 30 days and then in an archive for up to 13 months. Supabase, which runs the database, keeps its logs for up to 7 days.
- When you search, the search words are sent to Netlify and Supabase and may be in their logs. We do not store them ourselves.
- Legal basis: our legitimate interest in running and protecting the website.

**What is stored in your browser**
- Your choice of language, if you change it.
- Your reading list, if you save an article. When you open the list, the articles' addresses are sent to our server to show them. We do not store them there.
- None of this requires consent, because it is needed for a function you have chosen yourself. You remove it by clearing your browser's data for the site.
- Torgny sets no cookies of its own. The server that delivers images and articles may send a security cookie from Cloudflare, which tells people from robots and lasts about 30 minutes.

**When you e-mail us**
- We receive your name, your e-mail address and what you write. We use it to answer you, consider your idea or text and correct errors.
- The e-mails are read by the person at Auctum Solutions AB who is responsible for Torgny. The mailbox is at one.com.
- If your e-mail does not lead to a published text, we delete it no later than 12 months after our last contact. If we publish your text, we keep the e-mails for as long as the text is on the site.
- Legal basis: our legitimate interest in answering you and publishing the magazine.
- Please do not send sensitive details that we do not need. We cannot promise source protection for what you e-mail.

**When you write for Torgny**
- We show your name, your text and, if you wish, a presentation and a picture. They remain until we remove them.
- We may use the AI service Anthropic to suggest images, describe images and write drafts of articles. We then send it the article's headline and introduction, the image with its title and description, or the material that the draft is based on. Anthropic normally deletes this within 30 days.

**What we publish**
Our articles may contain personal data. Journalism has special exemptions from the data protection rules, so the rights below do not always apply there. Tell us if something is wrong, and we will look into it.

**Who receives the data?**
Our providers: Netlify (the website), Supabase (the database, which is in Stockholm), one.com (e-mail) and Anthropic (AI help for the editors). We do not sell any data. Netlify, Supabase and Anthropic may process data outside the EU, including in the USA. This is based on the EU-U.S. Data Privacy Framework for Netlify and the EU's standard contractual clauses for Supabase and Anthropic.

**Your rights**
You can ask what data we have about you, have it corrected or deleted, ask us to restrict how we use it and object to its use. E-mail torgny-magasin@auctum.se and we will answer within one month. We make no automated decisions about you. If you are not satisfied, you can complain to the Swedish Authority for Privacy Protection, imy.se.

**Changes**
If we change how we handle data, we change this text. Version 1, applies from {date}.

### Other texts

| Part | Swedish | English |
|------|---------|---------|
| Link in the footer and menu | Integritetspolicy | Privacy policy |
| Link on `/skribenter` | Så hanterar vi dina uppgifter | How we handle your details |
| Description, also in share previews | Vilka personuppgifter Torgny hanterar, varför och hur länge. | Which personal data Torgny handles, why and for how long. |

## Facts looked up

| Statement | Source |
|---|---|
| Company name, number and address | Auctum's own company details, 2026-12-29. The product owner confirms them by approving |
| Database in Stockholm; logs for 7 days | The Supabase project's settings (`eu-north-1`, Pro plan) and Supabase's price list. Shorter if a log quota is exceeded |
| Netlify's logs: 30 days, then an archive for up to 13 months, with IP addresses | Netlify's data processing agreement and support forum |
| Netlify's transfers: Data Privacy Framework. Supabase's: standard contractual clauses | Each provider's data processing agreement |
| Mailbox at one.com | The mail records of auctum.se |
| The Cloudflare cookie | The live site's answers, and Cloudflare's documentation. Readers' browsers normally do not keep it, because images are fetched without cookies (`TreatedImage.tsx`) |
| All images in published articles are in Torgny's own storage | The live site, 2026-12-29 |
| Exemption for journalism | 1 kap. 7 § lagen (2018:218), and IMY's position IMYRS 2022:2 |
- **Anthropic** (added during the build): inputs and outputs are normally deleted within 30 days ([retention](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)); with exceptions, for example for breaches of its usage policy. Transfers rest on the EU's standard contractual clauses ([data processing addendum](https://www.anthropic.com/legal/data-processing-addendum)). The wording on Anthropic was corrected after the first approval and is approved again with Code Generation.

## Constraints

- The policy may not promise more than somebody does. The 12 months need a person to clear the mailbox at least every six months: nothing is deleted automatically.
- The product owner approves the text. It has not been reviewed by a lawyer.

## Assumptions

- Legitimate interest is the legal basis for e-mails, logs and running the site. This is the usual basis for such uses, not a legal opinion.
- Auctum has accepted the providers' data processing agreements as part of their terms.
- Netlify Analytics is turned off. The code has no visitor statistics, but this setting is only visible in Netlify's dashboard. The product owner confirms it by approving.

## Out of scope

- Accounts, newsletters, comments, payments and a cookie banner: none of them exists.
- US-1003 (cookie policy), US-1005 (handling requests in the site), US-1006 (register of processing) and US-1008 (version history and notices).
- Editors' own accounts. The policy is for readers, people who e-mail and people who write. How many editors there are was not checked.
- Stopping editors from using image addresses on other websites. Such an image would let that website see the reader's IP address, so the policy would have to say so first.

## Open questions

- A lawyer's review, later, together with US-1010.
