# Requirements: an invitation to write for Torgny (US-0213)

## Intent analysis

Torgny wants more people to write. `/skribenter` shall stop presenting the current contributors and instead speak to people who miss social-liberal debate and commentary, and tell them how to get in touch.

Sources: the request, US-0213 in `docs/epics/EPIC-02-contributor-publishing.md`, the answers Q1 to Q3 in `requirements-analysis-questions.md`, and the code scan (`developer-scan.md`, `business-overview.md`, `architecture.md`, `code-structure.md`).

## Functional requirements

### FR1: The invitation

- **FR1.1** `/skribenter` shows the text under "Wording" below, in the site's language: Swedish or English. (request, US-0213, Q1)
- **FR1.2** The page says that the editors read everything and decide what is published, and that Torgny cannot pay for texts today. (Q2)
- **FR1.3** The page does not show or fetch the list of contributors. (request)

### FR2: Getting in touch

- **FR2.1** A link opens an e-mail to the editors' existing address, with the subject filled in. (US-0213, code scan)
- **FR2.2** The address is also shown as text, for readers without an e-mail program. (code scan, same pattern as reporting an error)

### FR3: What points to the page

- **FR3.1** The page's title, its description and its share preview describe the invitation. The share preview is in Swedish, as for the site's other pages. (US-0213)
- **FR3.2** The link on the About page says "Skriv för Torgny" / "Write for Torgny" instead of "Möt skribenterna" / "Meet the contributors". (US-0213, code scan)
- **FR3.3** The menu item "Skribenter" / "Contributors" is unchanged. (Q3)
- **FR3.4** The contributors' own profile pages, and the links to them, work as before. (US-0213)

## Wording

For the product owner's approval. Approving these requirements approves this text.

| Part | Swedish | English |
|------|---------|---------|
| Heading | Saknar du socialliberala röster i debatten? | Missing social-liberal voices in the debate? |
| Lead | Det gör vi också. Därför söker vi fler som vill skriva för Torgny, om politik, idéer och Europa. | So are we. That is why we are looking for more people to write for Torgny, about politics, ideas and Europe. |
| What to write | Skriv en debattartikel, en analys eller en kommentar till något som händer just nu, på svenska eller engelska. Du behöver inte ha skrivit för en tidning förut. Det viktiga är att du har något att säga och goda argument för det. | Write an opinion piece, an analysis or a comment on something in the news, in Swedish or English. You do not need to have written for a publication before. What matters is that you have something to say and good arguments for it. |
| Subheading | Så går det till | How it works |
| How it works | Mejla oss din idé eller en färdig text. Redaktionen läser allt som kommer in och bestämmer vad som publiceras. Åsikterna i texten är dina egna. | E-mail us your idea or a finished text. The editors read everything that comes in and decide what is published. The opinions in the text are your own. |
| Payment | Torgny kan i dag inte betala för texter. | Torgny cannot pay for texts today. |
| Link | Skriv till redaktionen | Write to the editors |
| Address | Länken öppnar ett mejl. Du kan också skriva till {address}. (existing text) | The existing English text |
| E-mail subject | Jag vill skriva för Torgny | I would like to write for Torgny |
| Page title and About link | Skriv för Torgny | Write for Torgny |
| Description, also in share previews | Torgny söker fler som vill skriva om politik, idéer och Europa. Så här gör du. | Torgny is looking for more people to write about politics, ideas and Europe. Here is how. |

## Acceptance scenarios

**Read the invitation.** Given a reader using the site in Swedish, when they open `/skribenter`, then the Swedish text is shown and no contributor is listed.

**In English.** Given a reader using the site in English, when they open the page, then the English text is shown.

**Get in touch.** Given a reader on the page, when they follow the link, then an e-mail to the editors opens with the subject filled in.

**No connection to the content service.** Given that articles cannot be fetched, when a reader opens the page, then the whole invitation is still shown.

**Profile.** Given a published article, when a reader follows its byline, then the contributor's profile opens as before.

## Non-functional requirements

- **NFR1** The page passes the site's existing automated accessibility check, with no serious problems, at 390 and 1440 px. (existing requirement for the site)
- **NFR2** The page has no horizontal scrolling at 320, 834 and 1920 px. (existing requirement for the site)

## Constraints

- No change to the database, the server functions or the deploy setup. (code scan)
- The text promises neither anonymity nor protection of sources, in line with the site's other contact texts. (US-1007)
- The stories in `docs/` are kept current as the work moves on. (project rule)

## Assumptions

- "In Swedish" in the request means that Swedish is the main text. An English version is included because the site has two languages and every text must exist in both.
- People without earlier publications are welcome. The request says nothing about this; the text under "What to write" does, so it needs the product owner's eye.
- The editors' existing address is the right one for proposals.

## Out of scope

- A form or an account for sending in texts (US-0201, US-0210).
- Removing the list from the public content service. The contributors are hidden on the page only, and still found through bylines, the author box, the homepage card, related contributors and search.
- A new complete list of contributors somewhere else.

## Open questions

None.
