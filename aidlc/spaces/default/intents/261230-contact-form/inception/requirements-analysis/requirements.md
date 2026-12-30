# Requirements: write to Torgny with a contact form (US-1013)

## Intent analysis

A visitor shall be able to write to Torgny on the site, without an e-mail program. The message is saved in Supabase and sent to Torgny's mailbox with Resend. No message may be lost without someone at Torgny finding out.

Sources: US-1013 in `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md` with its four decisions, the answers Q1 to Q3 in `requirements-analysis-questions.md`, the code scan (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`) and "Facts looked up" below.

## Functional requirements

### FR1: The form

- **FR1.1** The contact section on the About page has a form with what it is about, message, name and e-mail address, in Swedish and English, with the text under "Wording". It replaces the list of e-mail links. No account is needed. (US-1013)
- **FR1.2** "What it is about" offers six reasons: general question, news tip, error in an article, personal data, complaint and illegal content. None is chosen in advance. (US-1007)
- **FR1.3** What it is about and the message are required. The name and the e-mail address are optional, and the form says that Torgny cannot answer without an address. (Q3)
- **FR1.4** The company's details and the address `torgny-magasin@auctum.se`, as text, remain in the section. A link to `/skribenter` remains for people who want to write an article. (US-1013, US-0213)
- **FR1.5** Beside the send button, the form always says that Torgny cannot promise source protection or anonymity, and links to the privacy policy. (US-1013)

### FR2: What the visitor sees

- **FR2.1** When the message is saved, the form is replaced by a confirmation that it has been received. The visitor sees the same confirmation if the e-mail to Torgny has to be tried again. (Q2)
- **FR2.2** A missing or wrong field is explained at the field, and the first such field gets focus. The e-mail address is checked only if it is filled in.
- **FR2.3** If the message is not saved, everything the visitor wrote stays in the form, and a message shows the e-mail address as another way. A reached limit has its own text. (US-1013)
- **FR2.4** Pressing the button twice, or sending again after a lost connection, does not give two messages: the same message from the same address within 24 hours is confirmed but saved only once.

### FR3: Saving and sending

- **FR3.1** The server checks every field again: a known reason, a message of 1 to 5,000 characters, a name of at most 100 characters on one line, and a valid e-mail address of at most 254 characters. Anything else is refused and not saved. (US-1013)
- **FR3.2** The message is saved first, and then sent with Resend from `Torgny <torgny-magasin@inbox.auctum.se>` to `torgny-magasin@auctum.se`. (US-1013)
- **FR3.3** The subject is in Swedish and says what it is about, for example "Kontaktformulär: Nyhetstips". The e-mail is plain text with the reason, name, address, language, time and message. A reply goes to the visitor. If no address was given, the e-mail says so and has no reply address.
- **FR3.4** If the e-mail cannot be sent, the failure is recorded as a code, and new attempts are made every hour for three days. This also applies when the Resend key is missing. The same message is not sent twice because of a new attempt within 24 hours of the first one. (Q2)
- **FR3.5** The check that runs twice a day raises its usual alert on GitHub when a message has waited for more than two hours. The alert contains no message, name or address. (Q2)

### FR4: Stopping spam

- **FR4.1** A message is refused if a hidden field is filled in, or if the form is sent less than 3 seconds after it was shown. The visitor then sees the text in FR2.3 and can try again. (Q1)
- **FR4.2** At most 20 messages an hour and 50 in 24 hours are saved, for everyone together. (Q1)
- **FR4.3** No cookie, IP address or outside service is used to stop spam. (Q1)

### FR5: Storage time

- **FR5.1** A saved message is deleted automatically 12 months after it was saved. (US-1013)
- **FR5.2** `supabase/README.md` says how an administrator finds and deletes one person's messages. (US-1005)

### FR6: The privacy policy

- **FR6.1** Version 2 of the policy, with the text under "Wording", is published together with the form, in both languages. It applies from the day of publication. (US-1002)

## Non-functional requirements

- **NFR1** Only the server can save and read messages. The site's public key and signed-in editors have no access to the table or its functions.
- **NFR2** The Resend key exists only as a secret on the server. Messages, names, addresses and the mail service's own error texts are never logged; only codes are.
- **NFR3** The About page passes the same automatic accessibility check as today, and has no horizontal scroll from 320 px, in both languages. The form can be used with only the keyboard. Errors and the confirmation are announced to screen readers.
- **NFR4** A visitor gets an answer within 15 seconds, or is told that it did not work.

## Wording

For the product owner's approval. Approving these requirements approves this text. Words in **bold** are links.

### The contact section

| Part | Swedish | English |
|---|---|---|
| Heading (unchanged) | Kontakt | Contact |
| Company (unchanged) | Torgny ges ut av Auctum Solutions AB, … | Torgny is published by Auctum Solutions AB, … |
| Introduction | Skriv till oss här, eller mejla torgny-magasin@auctum.se. | Write to us here, or e-mail torgny-magasin@auctum.se. |
| Writers | Vill du skriva för Torgny? **Så gör du.** | Would you like to write for Torgny? **Here is how.** |
| Field 1 | Vad gäller det? | What is it about? |
| Field 1, nothing chosen | Välj | Choose |
| Field 2 | Meddelande | Message |
| Field 3 | Namn (frivilligt) | Name (optional) |
| Field 4 | E-postadress (frivilligt) | E-mail address (optional) |
| Help for field 4 | Utan adress kan vi inte svara dig. | We cannot answer you without an address. |
| Before the button | Vi kan inte lova källskydd eller anonymitet. Skicka inte känsliga uppgifter. Läs mer i vår **integritetspolicy**. | We cannot promise source protection or anonymity. Please do not send sensitive details. Read more in our **privacy policy**. |
| Button | Skicka | Send |
| While sending | Skickar … | Sending … |
| Confirmation | Tack! Vi har fått ditt meddelande. | Thank you! We have received your message. |

The reasons are named as today. Three of them show a help text when chosen, as today:

| Reason | Swedish | English |
|---|---|---|
| Error in an article | Det enklaste är länken under artikeln. Skriv annars vilken artikel det gäller. | The easiest way is the link below the article. Otherwise, tell us which article it is. |
| Complaint | Om du är missnöjd med något vi har gjort eller beslutat. | If you are unhappy with something we have done or decided. |
| Illegal content | Skriv sidans adress och varför du anser att innehållet är olagligt. | Tell us the page's address and why you believe the content is illegal. |

| Error | Swedish | English |
|---|---|---|
| No reason chosen | Välj vad det gäller. | Choose what it is about. |
| No message | Skriv ett meddelande. | Write a message. |
| Message too long | Meddelandet får vara högst 5 000 tecken. | The message can be at most 5,000 characters. |
| Name too long | Namnet får vara högst 100 tecken. | The name can be at most 100 characters. |
| Wrong e-mail address | Skriv en giltig e-postadress, eller lämna fältet tomt. | Enter a valid e-mail address, or leave the field empty. |
| Not saved | Det gick inte att skicka meddelandet. Försök igen, eller mejla torgny-magasin@auctum.se. | Your message could not be sent. Try again, or e-mail torgny-magasin@auctum.se. |
| Limit reached | Vi har fått ovanligt många meddelanden och kan inte ta emot fler just nu. Mejla torgny-magasin@auctum.se i stället. | We have received unusually many messages and cannot accept more right now. Please e-mail torgny-magasin@auctum.se instead. |

### The privacy policy, version 2

Only these two parts change, besides the version and date.

**"När du mejlar oss" becomes "När du skriver till oss"**

- Vi får det du skriver och, om du anger dem, ditt namn och din mejladress. Vi använder det för att svara dig, bedöma din idé eller text och rätta fel.
- Skriver du i kontaktformuläret sparas meddelandet i vår databas hos Supabase och skickas till vår brevlåda med tjänsten Resend. Kopian i databasen tas bort automatiskt efter 12 månader. Resend sparar mejlet i upp till 30 dagar.
- Meddelandena läses av den på Auctum Solutions AB som ansvarar för Torgny. Brevlådan finns hos one.com.
- Leder det du skriver inte till en publicerad text tar vi bort mejlet senast 12 månader efter vår sista kontakt. Publicerar vi din text sparar vi mejlen så länge texten finns på webbplatsen.
- Rättslig grund: vårt berättigade intresse av att svara dig och ge ut magasinet.
- Skicka inte känsliga uppgifter som vi inte behöver. Vi kan inte lova källskydd för det du skickar till oss.

**"When you e-mail us" becomes "When you write to us"**

- We receive what you write and, if you give them, your name and e-mail address. We use it to answer you, consider your idea or text and correct errors.
- If you use the contact form, your message is saved in our database at Supabase and sent to our mailbox with the service Resend. The copy in the database is deleted automatically after 12 months. Resend keeps the e-mail for up to 30 days.
- The messages are read by the person at Auctum Solutions AB who is responsible for Torgny. The mailbox is at one.com.
- If what you write does not lead to a published text, we delete the e-mail no later than 12 months after our last contact. If we publish your text, we keep the e-mails for as long as the text is on the site.
- Legal basis: our legitimate interest in answering you and publishing the magazine.
- Please do not send sensitive details that we do not need. We cannot promise source protection for what you send us.

**"Vilka får uppgifterna?"**

Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen). Vi säljer inga uppgifter. Netlify, Supabase, Resend och Anthropic kan behandla uppgifter utanför EU, bland annat i USA. Det sker med stöd av EU:s regelverk för överföring till USA (Data Privacy Framework) för Netlify och Resend och EU:s standardavtalsklausuler för Supabase, Resend och Anthropic.

**"Who receives the data?"**

Our providers: Netlify (the website), Supabase (the database, which is in Stockholm), Resend (sends messages from the contact form), one.com (e-mail) and Anthropic (AI help for the editors). We do not sell any data. Netlify, Supabase, Resend and Anthropic may process data outside the EU, including in the USA. This is based on the EU-U.S. Data Privacy Framework for Netlify and Resend and the EU's standard contractual clauses for Supabase, Resend and Anthropic.

## Facts looked up

Read on 2026-12-30.

| Statement | Source |
|---|---|
| Resend is Plus Five Five, Inc. in San Francisco, and mainly processes data in the USA | resend.com/legal/dpa |
| Transfers rest on both the Data Privacy Framework and the EU's standard contractual clauses. This is Resend's own statement; the public register was not checked | resend.com/legal/dpa |
| The data processing agreement is part of the terms and binds when they are accepted | resend.com/legal/dpa; the terms themselves were not read |
| E-mails and logs are kept for 30 days on the Free, Pro and Scale plans | resend.com/pricing |
| The free plan allows 100 e-mails a day and 3,000 a month | resend.com/pricing |
| A repeated request with the same key within 24 hours sends only one e-mail | resend.com/docs, idempotency keys |

This is a check of the providers' pages, not legal advice.

## Constraints

- The database goes live before the function, and the function before the site. The form and the policy are both in the site and go live together.
- Database tests run only in CI on a pull request, since there is no Docker on this computer.
- The repository is public, so no real message or address may be used in tests.
- The error link under each article, the e-mail link on `/skribenter` and the address in the policy do not change.

## Assumptions

- `RESEND_API_KEY` is already a secret in the Supabase project, and `inbox.auctum.se` is verified. Fulcrum's code and notes say so; neither has been checked live. A real message is tried before the form is called finished.
- The Resend account belongs to Auctum Solutions AB, is not on the Enterprise plan, and its terms have been accepted. The policy's text depends on this.
- Fulcrum and Torgny share the account's limit of e-mails. The limit in FR4.2 leaves half of the free plan's daily 100 to Fulcrum.
- Deleted messages may remain in Supabase's own backups for a short time, as with all other data in the database.

## Out of scope

- Reading or answering messages in the editor tool.
- A copy of the message to the visitor. It would let anyone make Torgny send e-mail to a stranger.
- Attachments.
- A tool for finding and deleting a person's data (US-1005). Until then it is done in the database (FR5.2).

## Open questions

- A lawyer's review of the new policy text, later, together with US-1010.
