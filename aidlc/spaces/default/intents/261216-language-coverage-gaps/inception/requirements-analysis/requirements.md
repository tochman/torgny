# Requirements: language versions and coverage area of analyses

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), `[scan]` is `../reverse-engineering/developer-scan.md`, and `[PR 22]` is the pull request "Let editors have Claude write an editorial from an analysis" (US-0711), merged to `main` on 2026-12-16 after the scan. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

## Intent analysis

Most of US-0705 and US-0706 is already built. Two gaps remain that Torgny can close. A reader who finds an analysis in one language is not told that it also exists in the other, so the two look like separate analyses. And an analysis can be published without a coverage area, so that it is missing where readers look for Swedish coverage. The editorials that Claude writes from an analysis have the same second gap. [desc; scan; PR 22]

## Functional requirements

### FR1 Language versions of an analysis [US-0705]

- **FR1.1** When the same analysis is published in both Swedish and English, each article has a link to the other, before the text. [US-0705 AC2]
- **FR1.2** The link says that it is the same analysis in the other language. It does not say "translation" or "original", and does not claim that anything has been checked. [US-0705 AC5, AC6; scan]
- **FR1.3** If only one language is published, there is no link. If one is unpublished, the link to it is gone the next time the other article is loaded. [US-0705 AC1; scan]
- **FR1.4** The link is there also when the two articles publish different versions of the analysis. Each page shows its own version, as today. [scan; proposal]
- **FR1.5** Analyses that are already published when this is released get the link too, and are not shown to editors as changed because of the release. [scan]

### FR2 Coverage area of an analysis [US-0706]

- **FR2.1** An article made from a Riksdagsmonitor analysis has coverage area Sweden from the start, both one that publishes the analysis unchanged and an editorial that Claude writes from it. An editor can change it. [US-0706 AC2; scan; PR 22; proposal]
- **FR2.2** Each source has its own coverage area, set where the source is set up, so that EU Parliament Monitor can have Europe without new code. A source without one gives the article none, as today. [US-0706 AC2; US-0702; proposal]
- **FR2.3** An article that already exists keeps the coverage area it has, also when it is moved to another version of the analysis. [proposal]

### FR3 Keep the stories up to date

- **FR3.1** US-0705 and US-0706 are in progress from the start, done when approved, and deployed at release. Met criteria are ticked. [project rule]
- **FR3.2** US-0706 AC1 counts as met with the page Sverige, the page EU and the filter for coverage area. The decision is written in the story. [Q1]
- **FR3.3** US-0705 AC3 stays open, and the story says that it waits for Riksdagsmonitor. It lists what Torgny needs for each analysis: the language it was first written in, and for each other language that it is a translation and its status (made by machine, reviewed or approved). [Q2]
- **FR3.4** The order of the work that follows is recorded in EPIC-07: US-0707, then US-0709, and after that US-0711, then US-0712. It says that US-0711 is already built, and what is left before it can be used. Done 2026-12-16. [desc; PR 22]

## Non-functional requirements

- **NFR1 Access.** Readers get nothing new about an analysis except its id and the address, title and language of its other published version. A draft or scheduled version is never revealed.
- **NFR2 Accessibility and language.** The link works with a keyboard and a screen reader and says which language it leads to. The article page has no serious or critical violations in axe, and the texts exist in Swedish and English.
- **NFR3 Release.** The database change works with the site and the functions that are live when it runs, and the new site works with the old function. It can be rolled back without losing anything.
- **NFR4 Tests.** Each requirement in FR1 and FR2 has at least one test, including one that publishes both languages of one analysis. European coverage in Swedish gets a test for US-0706 AC4. Existing tests pass.

## Constraints

- The work starts from `main` with pull request 22 in it. The new database change comes after `20261219090000_perspective_drafts.sql` and builds on the functions as that file leaves them, so that nothing from US-0711 is lost. [PR 22]
- There is no test copy of Torgny. A push to `main` deploys to production and costs credits, so there is one release, with the product owner's approval. [scan]
- The database tests need Docker, which is not on this machine. They run in CI on a pull request.

## Assumptions

- [assumption] No analysis is published yet, as EPIC-07 says. The live database was not checked. FR1.5 holds either way.

## Out of scope

- Links between language versions of Torgny's own articles, including a Swedish and an English editorial that Claude writes from the same analysis: they are separate texts, not versions of one (US-0103), and showing the two versions as one in lists and search (US-0103, US-0503)
- A reader's preferred language (US-0104)
- A page of its own for European coverage [Q1]
- Receiving or showing translation status [Q2]
- Comparing versions of an analysis (US-0707)

## Open questions

- None that stop this work. Riksdagsmonitor has to be asked about the fields in FR3.3.
