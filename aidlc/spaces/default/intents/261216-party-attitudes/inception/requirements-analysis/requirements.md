# Requirements: change the attitudes to the parties in the editor tool

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-0713 ACn]` is an acceptance criterion of US-0713 in `docs/epics/EPIC-07-political-intelligence-and-analysis.md` (numbered in the order it stands), and `[scan]` is `../reverse-engineering/developer-scan.md`. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

This repository is public. No document, test or migration in this work says what the attitude to a party is.

## Intent analysis

Claude writes Torgny's own analyses, guided by an attitude to each party in the Riksdag. Today the attitudes stand in a file in the public source code, and a change takes a developer and a release.

After this work the product owner changes them on a page in the editor tool, and the next draft follows the new ones. Articles that are already written stay as they are, and it can be seen which version each was written from. Other editors can read the attitudes, and nobody else can. [desc; Q1, Q2]

## Functional requirements

### FR1 See the attitudes

- **FR1.1** The editor tool has a page, reached from the menu, with each party in the Riksdag and Torgny's attitude to it. [US-0713 AC1]
- **FR1.2** The page says who changed the attitudes last and when. [US-0713 AC1]
- **FR1.3** Every editor can read the page. An editor who may not change the attitudes sees them as text, with a line that says who can change them. [Q1, Q2; the line is a proposal]
- **FR1.4** The page shows the earlier versions, newest first, each with its attitudes, its editor and its time. [US-0713 AC4; showing them on the page is a proposal]

### FR2 Change the attitudes

- **FR2.1** Only an editor with a special right can change the attitudes. At release only the product owner has it. The database makes the check, not just the page. [Q1]
- **FR2.2** The right is given and removed in Supabase's SQL editor, as editors themselves are today. The tool has no page for it. [proposal]
- **FR2.3** The attitude to a party is chosen from a fixed scale of seven steps: very negative, negative, neutral leaning negative, neutral, neutral leaning positive, positive, very positive. The tool and the writer get the words in Swedish or English from the same choice. [proposal]
- **FR2.4** All eight parties must have an attitude before the page can be saved. [proposal]
- **FR2.5** The parties themselves are fixed: S, M, SD, C, V, KD, MP and L. A change of parties is a release. [proposal]
- **FR2.6** Saving makes a new version and keeps the earlier ones. A version is never changed or removed. [US-0713 AC4]
- **FR2.7** Saving without having changed anything makes no new version. The same save sent twice makes one version. [proposal]
- **FR2.8** If somebody has saved since the page was opened, nothing is written over. The page says who saved and when, keeps what was chosen, and can load the newer version. [US-0713 AC7]
- **FR2.9** Leaving the page with unsaved changes asks first, as elsewhere in the tool. [scan; proposal]

### FR3 What the writer gets

- **FR3.1** A draft is written with the version that is the newest when the editor asks for it. A change applies from the next draft, without a release. [US-0713 AC2]
- **FR3.2** A draft that is being written is finished with the version it started with. [US-0713 AC5]
- **FR3.3** If no attitudes have been saved, no draft is started and nothing is charged. The tool says that the attitudes are missing. Everything else works as usual. [scan; proposal]
- **FR3.4** The writer gets the same kind of text as today, so that this work in itself does not change how drafts are written. [proposal]

### FR4 What is already written

- **FR4.1** A change of the attitudes changes no article and no draft: not its text, publication, labels or flags. [US-0713 AC3]
- **FR4.2** Each draft records the version of the attitudes it was written from. The panel about the draft shows editors that version, with the time it was saved. [US-0713 AC4]
- **FR4.3** For pieces written before this work the panel says that the version is not recorded. [scan; proposal]

### FR5 The attitudes are not published

- **FR5.1** Only editors can read the attitudes and their versions: not a visitor, a signed-in person who is not an editor, or a removed editor. [US-0713 AC6]
- **FR5.2** What readers and the public API get about an article does not include the version of the attitudes. [US-0713 AC6; scan]
- **FR5.3** The attitudes are removed from the source code and its tests, and are not in the site's files. [US-0713 AC6]
- **FR5.4** The Git history and the older documents in `docs/` and `aidlc/` are left as they are. The product owner decided on 2026-12-16 that the repository stays public, knowing that the attitudes can be found there. [scan; leaving the documents is a proposal]

### FR6 Keep the stories up to date

- **FR6.1** US-0713 is in progress from the start, done when approved, and deployed at release. Met criteria are ticked. AC1 to AC7 are adjusted to the answers Q1 to Q3, and its two open questions are recorded as decided. [project rule; Q1 to Q3]

## Non-functional requirements

- **NFR1 Access.** Tests show that a visitor, a signed-in person who is not an editor and a removed editor can neither read nor change the attitudes, and that an editor without the right can read but not change them. No role has direct access to the tables.
- **NFR2 Logs.** The attitudes are never written to a log, also when a save is refused.
- **NFR3 Accessibility and language.** The page meets WCAG 2.2 AA, with no serious or critical violations in axe, and works from 320 to 1920 px without horizontal scrolling. New texts exist in Swedish and English.
- **NFR4 Speed.** The existing Lighthouse limits pass without being loosened, and no editor code is loaded on public pages.
- **NFR5 Release.** The database change works with the site and the functions that are live when it runs, and can be rolled back without losing articles, drafts or saved attitudes.
- **NFR6 Tests.** Each requirement in FR1 to FR5 that code can show has at least one test, and existing tests pass. Tests use invented attitudes. No automatic test calls the AI service.

## Constraints

- The first values cannot come with the release, since a migration would publish them. They are entered afterwards. [scan]
- There is no test copy of Torgny. A push to `main` deploys to production, so the release needs the product owner's approval. [scan]
- Supabase runs migrations in the order of their names, so the new one must sort after `20261221090000`. [scan]

## Assumptions

- [assumption] The product owner has an editor account in the tool and can enter the first values and get the right to change them right after the release. Until then no drafts can be written.
- [assumption] Very few people change the attitudes, and seldom, so a list of all versions on one page is enough.

## Out of scope

- Changing the rest of the editorial line in the tool [Q3]
- A page for giving editors rights
- Rewriting or flagging articles after a change [US-0713 AC3]
- Publishing the attitudes, or telling readers when they change
- Different attitudes for different subjects, or a free text for each party
- Cleaning the Git history

## Open questions

- None that stop this work.
