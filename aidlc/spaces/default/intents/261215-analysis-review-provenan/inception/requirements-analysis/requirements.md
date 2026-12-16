# Requirements: editorial review and provenance of external analyses

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), and `[scan]` is `../reverse-engineering/developer-scan.md`. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

## Intent analysis

Torgny receives analyses from Riksdagsmonitor, but an editor can only read them. Nobody can record what Torgny thinks of an analysis, none can be published, and readers cannot see where an external analysis comes from.

After this work an editor decides on each analysis, and can publish a selected one unchanged. Readers see who wrote it, that it is written with AI, and which sources it rests on. Torgny's own articles show which analyses they build on. What is missing or faulty is said openly. [desc; Q1, Q7]

## Functional requirements

### FR1 Editorial decisions [US-0704]

- **FR1.1** An editor can record one of four decisions on an analysis: held, selected, rejected or needs further review. Before that, it is shown as undecided. [US-0704 AC3]
- **FR1.2** Any editor can decide, and can change a decision later. [Q2]
- **FR1.3** A decision can have a note. A rejection must have one. [proposal]
- **FR1.4** Every decision is kept with who made it, when, which version it was about, and the note. A later decision does not remove an earlier one, and editors can see the history. [US-0704 AC5]
- **FR1.5** A decision applies to the version the editor read. When a new version arrives, the analysis is undecided again, and the earlier decision stays in the history. If the version changed while the editor was reading, the decision is refused and the editor is told why. [Q3]
- **FR1.6** No decision changes or deletes the received analysis. [US-0704 AC5]
- **FR1.7** A withdrawn analysis cannot be selected. [proposal]

### FR2 What editors see [US-0704]

- **FR2.1** The list of analyses shows Torgny's decision, apart from the source's own status (new, corrected, withdrawn), and can be filtered by decision. [US-0704 AC2, AC5]
- **FR2.2** The page for an analysis shows the decision, its history and the choices to decide, together with the text, references and quality information. [US-0704 AC1]
- **FR2.3** The quality information is what the source supplied: confidence, open questions and corrections. The page also counts the references that are missing an address or are unusable. Torgny gives no score of its own. [US-0704 AC1; US-0703 AC4]
- **FR2.4** The sentence that Torgny has neither approved nor published an analysis is shown only while that is true. [scan]

### FR3 References [US-0703]

- **FR3.1** An analysis with a malformed reference is received. The reference is kept as supplied and marked as unusable. [Q4; US-0703 AC5]
- **FR3.2** A fault in the id, text, language or dates still refuses the whole analysis. [Q4]
- **FR3.3** Each reference is shown in one of four ways: with a link, without an address from the source, with an unusable address, or marked by an editor as unavailable. Only https addresses become links. [US-0703 AC5]
- **FR3.4** An editor can mark a reference as unavailable, and remove the mark. Who did it, and when, is recorded. Torgny does not check addresses by itself. [US-0703 AC5; proposal]
- **FR3.5** Torgny never fills in a missing title, address, date or source. [US-0703 AC4]

### FR4 Publishing an analysis [US-0704, Q1]

- **FR4.1** An editor can publish a selected analysis as an external analysis, in Swedish or English, if the source supplied text in that language. [Q1]
- **FR4.2** Publishing is refused, with the reason, if the shown version is not selected, if a newer version has arrived, or if the analysis is withdrawn. The check is made in the database, so it cannot be passed by going around the tool. [Q2, Q3; US-0704 AC5]
- **FR4.3** Title, summary and text are published exactly as received and cannot be edited in the tool. Nothing from Torgny is added to them. [Q6, Q7]
- **FR4.4** Headings at every level, lists, links and tables in the text are readable on the reader's page. HTML is shown as text and never run. [scan]
- **FR4.5** The source is shown as author. No contributor is needed or shown. [US-0703 AC1; proposal]
- **FR4.6** The editor chooses section, topics, coverage area and picture, as for other articles. [proposal]
- **FR4.7** The same analysis can be published at most once per language. [proposal]
- **FR4.8** An editor can take down a published analysis. [proposal]
- **FR4.9** A new version, a withdrawal or a new decision never changes what is already published. A withdrawal flags the published analysis for editors, as it does for linked articles today. [Q3]

### FR5 What readers see on an external analysis [US-0703]

- **FR5.1** Before the text it says that the analysis is written with AI by Riksdagsmonitor, and that an editor at Torgny has chosen to publish it. [Q5; US-0703 AC1]
- **FR5.2** The page names the source and links to the analysis there. It shows when the source published it, when the source last changed it, the period it covers, and its version. [US-0703 AC2, AC3]
- **FR5.3** The page lists the documents and the sources behind the findings, as in FR3.3. If the source supplied none, it says so. [US-0703 AC2, AC5]
- **FR5.4** What is shown is what was true at publication: the published version and its references. [US-0703 AC3]
- **FR5.5** Wherever the analysis appears in a list, in search or on the homepage, it keeps the label that it is an external analysis. [US-0703 AC1]
- **FR5.6** The homepage never picks an external analysis as the lead story by itself. [scan; proposal]

### FR6 Sources on Torgny's own articles [US-0703, Q1]

- **FR6.1** A published article that is linked to one or more analyses shows readers which: title, source, version and link. It says that the article is Torgny's own. [Q1; US-0703 AC1]
- **FR6.2** A changed link reaches readers only when the article is published again. Articles that are already published show nothing new until then. [scan; proposal]
- **FR6.3** The analysis does not have to be selected for an article to build on it. Flags for withdrawal remain visible to editors only. [proposal]

### FR7 Keep the stories up to date

- **FR7.1** US-0703 and US-0704 are in progress from the start, done when approved, and deployed at release. Met criteria are ticked. [project rule]
- **FR7.2** The decisions in Q2, Q3, Q5 and Q7 are recorded in EPIC-07 and in `docs/epics/OPEN-QUESTIONS.md`. The party matrix (Q6, Q8) is recorded in US-0711. [US-0704 AC4]

## Non-functional requirements

- **NFR1 Access.** Only editors can see or make decisions and marks. Tests show that a visitor, a signed-in person who is not an editor and a removed editor can do neither. Notes and editors' names never reach readers.
- **NFR2 Safe handling of outside content.** A kept malformed address is never fetched and never becomes a link. The limits for received content (time, size, no redirects) are unchanged.
- **NFR3 Accessibility and language.** New and changed pages meet WCAG 2.2 AA, with no serious or critical violations in axe. They work from 320 to 1920 px without horizontal scrolling of the page, and all new texts exist in Swedish and English.
- **NFR4 Speed.** The existing Lighthouse limits pass without being loosened, and no editor code is loaded on public pages.
- **NFR5 Release.** The database change works with the version of the site that is live when it runs, and can be rolled back without losing decisions or received analyses.
- **NFR6 Tests.** Each requirement in FR1 to FR6 has at least one test, and existing tests pass.

## Constraints

- US-0704 AC4 requires that the policy on manual approval is decided before release. It is now decided: always, by any editor. [Q2]
- Riksdagsmonitor's feed is not live yet, so this can only be tried on test data until it is.
- There is no test copy of Torgny. A push to `main` deploys to production, so the release needs the product owner's approval. [scan]

## Assumptions

- [assumption] Riksdagsmonitor allows Torgny to republish its analyses in full. Nothing in the project says so. The product owner should confirm it before the first one is published.
- [assumption] The AI disclosure in FR5.1 covers what the AI Act requires for these texts. It has not been checked by a lawyer.

## Out of scope

- The AI-written social-liberal text, the party matrix and their review (US-0711, US-0712). They are the next piece of work. [Q7]
- Switching between a published analysis's Swedish and English versions, and translation (US-0705)
- Comparing versions, and flagging published articles when an analysis is corrected (US-0707)
- Checking addresses automatically, and notices to readers about faulty sources (US-0709)
- Adding references of Torgny's own to an analysis
- A separate reviewer role (US-0605)

## Open questions

- None that stop this work. For US-0711, M and KD have no attitude in the matrix yet, and the editorial line has to be written.
