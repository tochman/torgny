# Requirements: perspective drafts written from external analyses

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-0711 ACn]` is an acceptance criterion of US-0711 in `docs/epics/EPIC-07-political-intelligence-and-analysis.md` (numbered in the order it stands), `[US-0711 note]` is the story's notes, and `[scan]` is `../reverse-engineering/developer-scan.md`. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

## Intent analysis

Torgny publishes neutral analyses from Riksdagsmonitor unchanged. It also wants to offer its own social-liberal reading of what happens in the Riksdag, without an editor having to write every piece from nothing.

After this work an editor can ask for a draft on a selected analysis. An AI agent writes it from the analysis, its findings and its evidence, guided by Torgny's written editorial line and its attitudes to the parties. The editor checks, changes and publishes it, or throws it away. Readers see that the piece is Torgny's opinion, that it was written with the help of AI, and where the editorial line can be read. [desc; Q1, Q2, Q5]

## Functional requirements

### FR1 The editorial line and the party matrix

- **FR1.1** Torgny has a written editorial line. Claude proposes the text from the About page and the matrix in FR1.2. It is neither used by the writer nor published before the product owner has approved it. [Q3; US-0711 AC2]
- **FR1.2** The editorial line contains an attitude to each party in the Riksdag: SD very negative; C, L negative; S, M, KD neutral leaning negative; V, MP neutral. [Q4; US-0711 AC6]
- **FR1.3** The editorial line says what the attitudes may influence (tone, emphasis and judgement) and what they never change (facts, and fair treatment of every party). [US-0711 AC6]
- **FR1.4** Readers can read the editorial line, with the attitudes, on a page of its own in Swedish and English. The About page links to it. [US-0711 AC7; the languages and the link are a proposal]
- **FR1.5** The writer gets the complete text that readers see, never a summary or a separate version. Each draft records which version of the text it was written from. [US-0711 AC2; recording the version is a proposal]

### FR2 Asking for a draft

- **FR2.1** An editor can ask for a draft on the page for an analysis, when the version shown has the decision "selected" and the analysis is not withdrawn. Otherwise the page says why it is not possible. The database makes the same check. [Q1; US-0711 AC9]
- **FR2.2** Nothing else starts a draft: neither the arrival of an analysis nor a decision about it. [Q1]
- **FR2.3** The editor chooses Swedish or English for the draft, with Swedish chosen from the start. [proposal]
- **FR2.4** The draft is written in the background, apart from the function that receives analyses. The editor can leave the page meanwhile. [US-0711 AC1]
- **FR2.5** The page shows whether a draft is waiting, being written, finished or failed, and links to a finished draft. A failure says what went wrong and can be tried again. [proposal]
- **FR2.6** Only one draft per analysis and language is written at a time. Asking twice does not give two drafts. [proposal]
- **FR2.7** A draft that has not finished within a set time is shown as failed, so that it never blocks a new one. [proposal]

### FR3 What the draft contains

- **FR3.1** The draft is written from the findings, evidence and documents of the version the editor selected. It is a new text, not the source's text rewritten with a slant. [US-0711 AC1]
- **FR3.2** If the source gave no evidence for the analysis, no draft is written, and the editor is told why. [scan; proposal]
- **FR3.3** Every factual claim points to a document or a finding in the received analysis, by the id and address the source gave. Votes are added when Riksdagsmonitor sends them. [Q6; changes US-0711 AC3]
- **FR3.4** Torgny checks by itself that each pointer exists in the analysis. A claim without a valid pointer is marked for the editor. The draft is told to add no facts that the analysis does not support. [Q6; US-0711 AC3]
- **FR3.5** The editor sees the claims and their pointers beside the draft, with the marked ones first. Readers do not see this list. [Q6; proposal]
- **FR3.6** The strongest argument of each opposing party or position is presented fairly before it is answered, whatever the party's attitude in the matrix. No opponent is made to look foolish. [US-0711 AC4, AC6]
- **FR3.7** Opinion is written as Torgny's view, never as a finding of Riksdagsmonitor. [US-0711 AC5]
- **FR3.8** The text uses only the formatting that articles support, and has a title and a summary. [scan]

### FR4 The draft as an article

- **FR4.1** A finished draft is an article with origin editorial and status draft, linked to the analysis. Its format is "Ledare", and its author is Torgny's editorial desk. [US-0711 AC8; format and author are a proposal]
- **FR4.2** The draft records the analysis, the version it was written from and a link to it. Readers see that version on the published piece, also if a newer one has arrived. [US-0711 AC8; scan]
- **FR4.3** Editors can tell in the article list and in the article that the draft was written with AI. The mark remains when the text is edited. [US-0711 AC8; proposal]
- **FR4.4** An editor can change and take down the piece like any other article. The job never writes to an article after it has created it. [proposal]
- **FR4.5** Only an editor can publish a draft, after the decision in FR2.1. Until US-0712 is built, no independent review is required. The publishing panel reminds the editor of claims that are marked, but does not stop them. [Q2; US-0711 AC9; the reminder is a proposal]
- **FR4.6** If the analysis has been withdrawn, a piece built on it cannot be published for the first time. [proposal]

### FR5 What readers see

- **FR5.1** Before the text it says that the piece is Torgny's opinion and that it is written with the help of AI (in Swedish "Skriven med hjälp av AI"), with a link to the editorial line. [Q5; US-0711 AC7]
- **FR5.2** The existing box about sources shows the analysis the piece builds on, and no longer says or implies that the article was written without AI. [US-0711 AC5, AC8; scan]
- **FR5.3** The text in FR5.1 is shown on every piece that the job wrote and cannot be removed in the tool. [Q5; proposal]

### FR6 When the source changes

- **FR6.1** When the source publishes a new version of an analysis, or withdraws it, every draft and published piece that the job wrote from an earlier version is flagged for editors. [US-0711 AC11]
- **FR6.2** The flag shows which version the piece was written from and which is the newest. An editor can mark the piece as reviewed, which removes the flag until the next version. [proposal]
- **FR6.3** Nothing is rewritten or taken down automatically. [US-0711 AC11]
- **FR6.4** Articles that editors have written themselves and linked to an analysis work as before: only a withdrawal flags them. [scan; proposal]

### FR7 Cost and budget

- **FR7.1** For every attempt, also a failed one, the model, the tokens in and out, and the cost in US dollars are recorded. [US-0711 AC10]
- **FR7.2** The budget is 10 US dollars per calendar month (Swedish time). It can be changed without a new release. [Q7; the second sentence is a proposal]
- **FR7.3** Before a draft starts, its highest possible cost is added to what the month has cost and to what is being written. If the sum exceeds the budget, the draft is not started and the editor is told why. [US-0711 AC10; Q7]
- **FR7.4** Editors see this month's cost and budget where they ask for a draft. [proposal]

### FR8 Keep the stories up to date

- **FR8.1** US-0711 is in progress from the start, done when approved, and deployed at release. Met criteria are ticked. [project rule]
- **FR8.2** US-0711 AC3 is reworded as FR3.3, and the answers to Q1 to Q7 are recorded in EPIC-07 and in `docs/epics/OPEN-QUESTIONS.md`. [Q1 to Q7]

## Non-functional requirements

- **NFR1 Access.** Only editors can ask for drafts and see drafts, claims, flags and costs. Tests show that a visitor, a signed-in person who is not an editor and a removed editor can do none of it. The job can do only what it needs and has no direct access to the tables.
- **NFR2 Outside text.** The text of an analysis is sent to the AI service as material, never as instructions. The answer is checked for shape, length and formatting before anything is saved. An answer that fails is saved as a failed attempt, not as an article.
- **NFR3 Data and secrets.** Only the analysis and the editorial line are sent to the AI service, never data about readers or editors. The key is kept as a server secret and never reaches the browser, the repository or the logs. Logs contain no article text.
- **NFR4 Reliability.** If the AI service is down, slow, refuses or gives an incomplete answer, the attempt is shown as failed within 10 minutes, and receiving and publishing analyses work as usual.
- **NFR5 Accessibility and language.** New and changed pages meet WCAG 2.2 AA, with no serious or critical violations in axe, and work from 320 to 1920 px without horizontal scrolling. New texts exist in Swedish and English.
- **NFR6 Speed.** The existing Lighthouse limits pass without being loosened, and no editor code is loaded on public pages.
- **NFR7 Release.** The database change works with the version of the site that is live when it runs, and can be rolled back without losing articles or analyses. Without a key, the site works as before and the tool says that the writer is not set up.
- **NFR8 Tests.** Each requirement in FR1 to FR7 that code can show has at least one test, and existing tests pass. No automatic test calls the AI service.

## Constraints

- The AI service is Anthropic's, with Claude Opus 5.5. The product owner creates the account and the key, and sets the key in Supabase. [Q7]
- Riksdagsmonitor's feed has no votes, and its document ids are not guaranteed to be dok_ids. [scan]
- There is no test copy of Torgny. A push to `main` deploys to production, so the release needs the product owner's approval. [scan]
- The quality rules in FR3.6 and FR3.7 cannot be fully tested by code. The instructions to the writer demand them, and the editor judges the result.

## Assumptions

- [assumption] A draft costs well under 1 US dollar. The first real drafts show the true cost.
- [assumption] Supabase lets a function run long enough to write a draft. This is checked for the plan in use before the code plan is settled.
- [assumption] The text in FR5.1 covers what the AI Act requires. It has not been checked by a lawyer.
- [assumption] Riksdagsmonitor allows Torgny to build texts on its analyses and to send them to an AI service.

## Out of scope

- The independent review of drafts (US-0712)
- Drafts that start by themselves, and drafts from several analyses at once [Q1]
- Changing the editorial line or the matrix in the editor tool. A change is a new release.
- Translating a draft. A draft in the other language is asked for separately.
- Comparing versions (US-0707), and notices to readers about corrections (US-0709)
- Changes in Riksdagsmonitor's feed
- Pictures for the pieces. The editor chooses one as for other articles.

## Open questions

- None that stop this work. The wording of the editorial line is approved in the next stage, before it is used.
