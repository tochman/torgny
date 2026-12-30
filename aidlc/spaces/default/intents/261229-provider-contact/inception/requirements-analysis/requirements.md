# Requirements: who runs Torgny, and how to get in touch (US-1007)

## Intent analysis

A visitor shall be able to see which company is behind Torgny, and find the right way to write about a question, a tip, an article idea, an error, their personal data, a complaint or illegal content. Today the company is named only in the privacy policy, and the contact section is one sentence and one address.

Sources: US-1007 in `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md`, the answers Q1 to Q4 in `requirements-analysis-questions.md`, the code scan (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`) and "Facts looked up" below.

## Functional requirements

### FR1: Who runs Torgny

- **FR1.1** The contact section on the About page shows the company's name, organisation number, postal address and e-mail address, with the text under "Wording". (US-1007; 8 § lagen 2002:562)
- **FR1.2** No VAT number, phone number, named person, responsible publisher or publishing certificate is shown. (Q3; US-1012)

### FR2: Reasons to write

- **FR2.1** The section lists the seven routes under "Wording": general questions, news tips, article ideas, errors in an article, personal data, complaints and illegal content. (US-1007)
- **FR2.2** Six of the routes open an e-mail to `torgny-magasin@auctum.se` with the route's own subject line, in the site's language. (Q2)
- **FR2.3** The route for article ideas opens the invitation page `/skribenter`, which explains how it works and has its own e-mail link with a subject line. (US-0213)
- **FR2.4** The route for personal data also links to the privacy policy. (US-1002)
- **FR2.5** The address is also shown as text, for readers without an e-mail program.
- **FR2.6** The section says that Torgny cannot promise source protection or anonymity to people who send tips. (US-1007)

### FR3: Finding it

- **FR3.1** "Kontakt" / "Contact" in the footer of every public page opens the section, as today. (US-1007, Q1)
- **FR3.2** The section is shown without signing in, in Swedish and English, and also when articles cannot be fetched. (US-1007)

### FR4: Documents

- **FR4.1** The open questions about which company runs Torgny and which contact addresses are used are closed in `EPIC-10`, `OPEN-QUESTIONS.md` and `docs/legal/ansvarig-utgivare.md`. The privacy policy and this story have answered them.

## Non-functional requirements

- **NFR1** The company's details and the address are each written in one place in the code, used by both the contact section and the privacy policy. The privacy policy's published text and version do not change.
- **NFR2** The About page passes the same automatic accessibility check as today and has no horizontal scroll from 320 px, in both languages.

## Wording

For the product owner's approval. Approving these requirements approves this text. Words in **bold** are links.

### Swedish

**Kontakt** (heading, unchanged)

Torgny ges ut av Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered.

Alla mejl går till **torgny-magasin@auctum.se**. Välj vad det gäller, så fylls ämnesraden i.

| Link | Text after the link | Subject line |
|---|---|---|
| Allmän fråga | – | Fråga till Torgny |
| Nyhetstips | Vi kan inte lova källskydd eller anonymitet. Skicka inte känsliga uppgifter. | Nyhetstips |
| Skriv en artikel | Så gör du om du vill skriva för Torgny. | (opens `/skribenter`) |
| Fel i en artikel | Det enklaste är länken under artikeln. Skriv annars vilken artikel det gäller. | Fel i en artikel |
| Dina personuppgifter | Läs mer i vår **integritetspolicy**. | Mina personuppgifter |
| Klagomål | Om du är missnöjd med något vi har gjort eller beslutat. | Klagomål |
| Olagligt innehåll | Skriv sidans adress och varför du anser att innehållet är olagligt. | Olagligt innehåll |

### English

**Contact** (heading, unchanged)

Torgny is published by Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden.

All e-mails go to **torgny-magasin@auctum.se**. Choose what it is about, and the subject line is filled in.

| Link | Text after the link | Subject line |
|---|---|---|
| General question | – | Question for Torgny |
| News tip | We cannot promise source protection or anonymity. Please do not send sensitive details. | News tip |
| Write an article | How to write for Torgny. | (opens `/skribenter`) |
| Error in an article | The easiest way is the link below the article. Otherwise, tell us which article it is. | Error in an article |
| Your personal data | Read more in our **privacy policy**. | My personal data |
| Complaint | If you are unhappy with something we have done or decided. | Complaint |
| Illegal content | Tell us the page's address and why you believe the content is illegal. | Illegal content |

These texts replace "Har du en fråga, ett tips eller en rättelse? Skriv till oss." and its English version.

## Facts looked up

| Statement | Source |
|---|---|
| A provider of an online service must give its name, its address in the state where it is established and its e-mail address and, where applicable, its organisation number, VAT registration number and licensing authority, in a simple, direct and permanent way | 8 § lagen (2002:562), as amended by Lag (2025:989), read 2026-12-29 |
| Company name, number and address | The published privacy policy, approved 2026-12-29 |

This is a check against the text of the law, not legal advice.

## Constraints

- The section may not promise an answer within a certain time, except what the privacy policy already says about personal data.
- The About page's test forbids the words "källskydd" and "anonym" altogether. It must instead allow the sentence in FR2.6 and nothing more.
- The privacy policy stays true: one address, one mailbox, one reader and the same storage time.

## Assumptions

- The company is not registered for VAT (Q3). If it is, or becomes so, the number must be added to the section.
- The section offers a route for illegal content as good practice. Whether the EU's Digital Services Act requires one of Torgny was not settled: the text of the act could not be fetched.
- A route for appeals against service decisions is not needed on its own. Torgny has no accounts for readers, comments or moderation, so "Klagomål" covers it.

## Out of scope

- A contact form, new mailboxes and stored messages (Q2).
- Editing the details without a release (Q4). The story asks for it "where appropriate"; the decision is that a small release is enough.
- A page of its own (Q1), and a contact entry in the menu.
- The responsible publisher and certificate (US-1012), and a lawyer's review (US-1010).

## Open questions

- A lawyer's review, later, together with US-1010. The story's criterion on review against Swedish and EU requirements stays open until then.
