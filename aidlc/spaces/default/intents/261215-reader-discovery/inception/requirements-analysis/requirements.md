# Requirements: reader discovery

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), and `[scan]` is `../reverse-engineering/developer-scan.md`.

## Intent analysis

The goal is a site that is polished and usable for readers. Reading one article works today, but the visit then ends: there is no related reading, search is a disabled button, and "Om Torgny" leads nowhere.

After this work a reader can go on from an article, find articles and contributors by searching, and read what Torgny is. Nothing on the site says "Kommer snart" any more. [desc]

## Functional requirements

### FR1 Related content on article pages [US-0506]

- **FR1.1** An article page shall show up to three related articles after the article. The block uses the same cards as the rest of the site. [AC1]
- **FR1.2** Articles with the same topic come first, then other articles by the same contributor. Within each group the newest comes first. [AC2]
- **FR1.3** The block shall never show the article being read, its opposing article (which the page already links to), the same article twice, or an article that is not published. [AC4]
- **FR1.4** Below the articles, the block shall link to the profiles of up to three other contributors who have published on the same topic. The article's own contributor is left out, because the page already presents them. [AC1]
- **FR1.5** A sponsored article in the block shall carry the same "Sponsrat" label as on other cards, and the block's heading shall not call the articles recommended or chosen by the editors. [AC3, AC4]
- **FR1.6** With no related articles and no related contributors, the block is left out. If the related content cannot be loaded, the article is still shown and readable.

### FR2 Search [US-0502; Q4]

- **FR2.1** Search shall have its own page at `/sok`. The search control in the header and in the menu shall open it.
- **FR2.2** A search shall find published articles by headline, standfirst, topic, author name and body text. Hits rank in that order of importance, and the newest comes first when hits are equal. [Q4]
- **FR2.3** A search shall also find contributors by name, role and topics, and show up to three of them above the articles, with a link to each profile. [Q4]
- **FR2.4** Matching shall ignore upper and lower case, match the beginning of words, and match inflected forms in the article's own language: "elpriser" finds "elpriset". With several words, an article must match all of them.
- **FR2.5** Each article hit shall show headline, format, author, language and publication date, and the origin where cards show it today. [AC1]
- **FR2.6** Article hits can be filtered by language, topic, format and coverage area. Filters combine, as on the section pages. They do not affect the contributor hits. [AC2]
- **FR2.7** The search text and the filters shall be in the page address, so that a search can be shared, reloaded and reached with the browser's back button.
- **FR2.8** The page shall show the number of article hits and load more with "Visa fler", as the section pages do.
- **FR2.9** With no hits at all, the page shall say so, keep the search text in the field for editing, and offer to clear the filters when any are chosen. [AC5]
- **FR2.10** A search text is 2 to 100 characters. Without a search text the page shows only the search field. Too short a text gives a hint, not an error. Quotation marks, symbols and other special characters never cause an error.
- **FR2.11** Drafts and unpublished articles shall never be found, counted or hinted at. [AC3, AC5]

### FR3 About Torgny [US-0110; Q1, Q2]

- **FR3.1** The page shall be at `/om-torgny`, in Swedish and English, and follow the chosen interface language. It has its own title and description in each language. [AC4, AC7]
- **FR3.2** The page shall contain the text under "About text" below. [AC1, AC2, AC3]
- **FR3.3** "Om Torgny" in the footer and in the menu shall open the page. [AC5]
- **FR3.4** The page shall link to the contributors page. It presents nobody by name. [AC6; Q2]
- **FR3.5** The page shall not mention an ansvarig utgivare or an utgivningsbevis, nor describe comments, accounts or subscriptions as available. [AC8]

### FR4 Contact section [Q3, Q5]

- **FR4.1** The About page shall have a contact section with one e-mail address as a link that opens the reader's e-mail program. "Kontakt" in the footer opens the page at that section.
- **FR4.2** The contact section shall not promise source protection or anonymity. [US-1007 AC6]
- **FR4.3** The address is set in one place. Until the product owner has given the real one, a placeholder is used, and the work is not released. [Q5]

### FR5 Hide what does not work yet [desc]

- **FR5.1** "Prenumerera", the account control and "+ Följ" shall be removed from the header, the menu, the homepage and the contributor pages until they work.
- **FR5.2** No page shall contain the text "Kommer snart" or "Coming soon".
- **FR5.3** The header, menu and footer shall have no empty gaps, loose dividers or captions where the controls were.

### FR6 Keep the stories up to date

- **FR6.1** These criteria refer to things that do not exist. They move, with a reference in both stories:

| From | Criterion | To |
|---|---|---|
| US-0502 | Translated versions are not shown as unrelated duplicates | US-0103 |
| US-0502 | Search respects access permissions for paid content (publication status stays) | US-0806 |
| US-0110 | The page links to the publisher information once it exists | US-1012 |

- **FR6.2** US-1007 stays planned. Its text shall say that a contact section with an e-mail address exists on the About page.
- **FR6.3** The answered questions in EPIC-01 (wording, people) and EPIC-05 (search fields and ranking) shall be recorded there as decided.
- **FR6.4** Status and ticked criteria shall be updated in the story, its Status line and `docs/FEATURES.md` when the stories are done and when they are deployed.

## About text

The outlook paragraph is approved [Q1]. The rest is a proposal, approved together with these requirements.

| | Swedish | English |
|---|---|---|
| Title | Om Torgny | About Torgny |
| Outlook | Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Vi tror på individens frihet, en stark demokrati och ett öppet Europa. Våra ledare har en hållning, och vi ger plats åt dem som tycker annorlunda. | Torgny is a social-liberal online magazine about politics, ideas and Europe. We believe in individual freedom, a strong democracy and an open Europe. Our editorials take a stand, and we make room for those who disagree. |
| Languages | Vi publicerar på svenska och engelska. Varje artikel visar vilket språk den är skriven på. | We publish in Swedish and English. Every article shows which language it is written in. |
| Heading | Så märker vi innehållet | How we label our content |
| Editorial | **Redaktionellt** är skrivet eller beställt av Torgnys redaktion. | **Editorial** pieces are written or commissioned by Torgny's editors. |
| Contributor | **Skribent** är texter av fristående skribenter. Åsikterna är deras egna. | **Contributor** pieces are by independent writers. The opinions are their own. |
| External analysis | **Extern analys** är politisk analys som tagits fram med AI utanför redaktionen. | **External analysis** is political analysis produced with AI outside our editorial team. |
| Sponsored | **Sponsrat** är innehåll som någon har betalat för. Annonser märks med ordet Annons. | **Sponsored** content has been paid for. Advertisements are marked with the word Advertisement. |
| Contributors | Möt skribenterna | Meet the contributors |
| Contact | Kontakt: Har du en fråga, ett tips eller en rättelse? Skriv till oss. | Contact: Do you have a question, a tip or a correction? Write to us. |

## Non-functional requirements

- **NFR1 Accessibility.** New and changed pages meet WCAG 2.2 AA. Automated axe checks report no serious or critical violations at 390 and 1440 px. Search works by keyboard alone, and the number of hits is announced to screen readers.
- **NFR2 Layout.** No horizontal scrolling and no overlapping at 320, 834, 1280 and 1920 px, in both languages.
- **NFR3 Performance.** The existing Lighthouse limits still pass without being loosened: largest paint within 2,500 ms and layout shift within 0.1. Related content appearing on an article page does not move the text being read. The live search function answers within 1,000 ms in the release check.
- **NFR4 Public data only.** Drafts cannot be read through search or related content, neither through the function nor directly with the public key. Database tests cover both.
- **NFR5 Privacy.** Torgny's code does not store or log search texts, and does not send them to any third party.
- **NFR6 No interruption during release.** Database and function changes work with the site version that is live before the release.
- **NFR7 Tests and monitoring.** Each functional requirement in FR1 to FR5 has at least one test, existing tests pass, and line coverage stays at or above 80%. The release check and the production monitor cover `/sok`, `/om-torgny` and the search function.

## Constraints

- No accounts and no editor interface. Content is still entered directly in the database.
- Searching and relating happen in the edge function and the database, not by loading all articles into the browser.
- A push to `main` deploys to production, so the release needs the product owner's approval and the real e-mail address.

## Assumptions

- [assumption] `/sok` and `/om-torgny` are the addresses in both languages, since every page has one address today. [scan]
- [assumption] Topics stay free text. "Energi" and "Energy" are two topics, so a Swedish and an English article relate through the topic only if it is spelled the same.
- [assumption] Search does not look inside compound words: "energi" finds "energipolitik", but "politik" does not.
- [assumption] "Debates" in US-0506 and US-0502 are covered by the opposing-views articles. Reader debates do not exist yet (US-0303).
- [assumption] Topic and authorship are enough for US-0506, whose criterion lists topics, series, authorship "or" editorial selection. Named series come with US-0209 and editorial selection with US-0602.

## Out of scope

- Search suggestions while typing, spelling correction and saved searches.
- Related content based on what a reader has read (US-0505, US-0507).
- A full contact page with the legal operator's details (US-1007) and publisher information (US-1012).
- Articles with a future publication date, which are visible at once today. [scan] US-0603 owns scheduling.
- Replacing the sample articles and sample contributors with real ones.

## Open questions

- The e-mail address for FR4. It blocks the release, not the build. [Q5]
