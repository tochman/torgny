# Code generation plan: editorial review and provenance of external analyses

## Summary

- Builds: decisions on each analysis, publishing of a selected analysis unchanged, marks on references that no longer work, and sources that readers can see on external analyses and on Torgny's own articles
- Touches: one new migration, the feed's format check, the `articles` function, the readers' article page, lists and homepage, the editor tool, and the story documents
- Tests: about 45 new unit tests, one new database test file, and additions to the Cypress tests of the tool and of the article page
- Adds: nothing that the requirements do not ask for

## Design choices

- **A published analysis is an ordinary article row** with the label `external_analysis` and a fixed link to one analysis and one version. Address, pictures, sections, search, lists and taking down then work as they do today. *Alternative rejected:* a separate kind of page with its own table, which would need all of that again.
- **The text is copied by the database, never sent by the tool.** An editor prepares the article from a selected version, and the database copies title, summary and text as received. Saving refuses a change to them (FR4.3).
- **What readers see about sources is a copy made at publication**, in one new column, `public.articles.provenance` (FR5.4). It is built from the received version and the marks at that moment. Notes and editors' names are not in it (NFR1).
- **An own article gets its sources in the same way.** When it is published, the analyses it is linked to are copied to the same column (FR6).
- **A withdrawal flags a published analysis through the link that exists today.** Preparing the article also links it to its analysis, so the flag, the "handled" button and the list of articles need no second version (FR4.9).
- **The parser for analysis text moves from the tool to the shared code**, since readers now need it. Torgny's own articles keep their parser unchanged.

### How some cases behave

- **No scheduling of an external analysis.** A scheduled article becomes public by time alone, so a withdrawal in between would not stop it (FR4.2). The choice is hidden in the tool and refused by the database.
- **The check in FR4.2 is made whenever a version becomes public**: at the first publication, after a takedown, and when a published article is moved to a newer version. Changing the picture or section of a version that is already public needs no new decision.
- **A newer version of an analysis that is already published:** readers keep the old one. If an editor selects the new version, "prepare" moves the same article to it, and the editor then publishes the change. The address stays.
- **The source goes back to an earlier version:** the decision that was made on that version applies again.
- **A mark belongs to an address within an analysis**, so it covers every place where that address is used, and later versions too. A reference without a usable address cannot be marked, since it already says so.
- **A changed link or mark** shows as "the sources have changed" on a published article, and reaches readers when it is published again. Discarding changes to the text does not undo a link.
- **An http address** is shown as unusable, since only https becomes a link. Editors see a faulty address as text; readers only see that it is unusable.
- **A reference that is not in the agreed form at all**, such as a bare text, is kept in the address field, where it counts as unusable unless it is an https address. A missing id or name is stored as empty text and shown as "unnamed reference". Empty text, not null, because the version of the tool that is live needs text there.

## Steps

### Start

- [x] **Step 1: Check the test runner.** Run the first command in `unit-test-instructions.md` on the unchanged code and confirm that it passes. The stories are already marked as in progress (FR7.1).

### Database

- [x] **Step 2: Add the tables and columns** in `supabase/migrations/20261218090000_analysis_review.sql`. New tables are in the schema `editorial`, with row security on, no policies and no access for any role (NFR1).
  - `editorial.analysis_decisions` (FR1): `id` (rising number), `analysis_id` and `version` (together a reference to `analysis_versions`, FR1.5), `decision` (`held`, `selected`, `rejected`, `needs_review`, FR1.1), `note` (FR1.3), `decided_by`, `decided_at` (FR1.4). A check requires a note on a rejection. Rows are only ever added.
  - `editorial.unavailable_references` (FR3.4): `id`, `analysis_id`, `address`, `marked_by`, `marked_at`, `removed_by`, `removed_at`. At most one active mark for each analysis and address; the unique index is on the address's `md5`, since a long address does not fit in an index. A removed mark is kept as a record.
  - `editorial.articles` gets `analysis_id` and `analysis_version` (FR4.1, FR4.3, FR5.4), together a reference to `analysis_versions`. Checks: both or neither, and only with the label `external_analysis` and a language. A unique index on analysis and language (FR4.7).
  - `public.articles` gets `provenance jsonb` (FR5.2 to FR5.4, FR6.1), null when there is nothing to show. `contributor_id` may be empty, but only for `external_analysis` (FR4.5).
- [x] **Step 3: Add the functions for decisions, marks and preparing**, in the same migration, with the same protection as the existing ones: `security definer`, empty `search_path`, `require_editor()` first, run only by `authenticated`.

  | Function | Does | Outcomes besides `done` |
  |---|---|---|
  | `editorial_decide(p_analysis, p_version, p_decision, p_note)` | Records a decision and returns the analysis (FR1). The same one twice in a row from the same editor is stored once. A note has at most 2,000 characters | `not_found`, `new_version`, `withdrawn` (when selecting), `problems` (note `missing` or `too_long`) |
  | `editorial_mark_reference(p_analysis, p_address, p_unavailable)` | Marks an https address that occurs in the shown version, or removes the mark, and returns the analysis (FR3.4) | `not_found` |
  | `editorial_prepare_analysis(p_analysis, p_version, p_language, p_id, p_slug)` | Makes the article from a selected version, or moves the existing one for that language to it, links it, and returns the article's id (FR4.1, FR4.3, FR4.7). The address gets "-2" and so on when it is taken | `not_found`, `new_version`, `withdrawn`, `not_selected`, `no_text` |

  They lock the analysis row first, as `feed_store` does, so that a new version cannot arrive in the middle.
- [x] **Step 4: Add the helper that makes the copy for readers**, `editorial.provenance(editorial.articles)`, and one that gives an address one of four states: `available`, `missing`, `unusable`, `unavailable` (FR3.3). The https rule is the same as `isSafeAddress` in the site's code; each says that the other must follow. The form of the copy:
  - external analysis: `{"analysis": {"source", "page_url", "published_on", "changed_on", "covers", "version", "documents": [{"id", "title", "url", "state"}], "finding_sources": [{"name", "url", "state"}]}}`. `url` is given only when the state is `available`. The same finding source and address is listed once. Nothing is filled in (FR3.5).
  - own article with links: `{"built_on": [{"id", "title", "language", "source", "version", "page_url"}]}`, in the order they were linked, with the title in the article's language if there is one and otherwise in the other.
- [x] **Step 5: Extend the existing functions**, in the same migration, by `create or replace` from their latest version. Everything not named here stays as it is.
  - `publish_problems`: for an article from an analysis, skip the checks of contributor and text, which an editor cannot change, and add field `analysis` with reason `not_selected`, `new_version` or `withdrawn` (FR4.2), as described under "How some cases behave".
  - `editorial_publish`: lock the analysis row; refuse to schedule an article from an analysis (field `analysis`, reason `no_schedule`); keep the provenance in the event's copy of what was published.
  - `release`: write `provenance`.
  - `editorial_save`: for an article from an analysis, refuse a changed title, summary, text, language, format, contributor or label with the existing outcome `origin_protected`, skip the length limits for the copied text, and keep the stored text exactly (FR4.3). Compare after the same cleaning as the form values get.
  - `editorial_discard`: go back to the version that is public.
  - `has_changes`: also true when the prepared version is another than the public one. A new helper `sources_changed` is true when the copy for readers would be different: the whole copy for an external analysis, and which analyses are linked for an own article, so that a new version from the source does not mark every article as changed.
  - `article_json`: add `analysis` (id, version, source name), `provenance` and `sources_changed`. `editorial_list`: `has_changes` includes changed sources, and the source's name stands for the contributor.
  - `analysis_json`: add `decision` and `published`. `editorial_analysis`: add `decisions` (history with version, note, name and time), `marks`, and for each article its `language` and `version` when it is a publication of the analysis (FR2.1, FR2.2).
  - `editorial_link_analysis`: refuse any change of links on an article from an analysis (FR4.3).
  - `search_articles`: include articles without a contributor, and search the source's name as their author (FR5.5). Keep its signature and grants.
- [x] **Step 6: Write the database tests** in `supabase/tests/analysis_review.test.sql`: access for a visitor, a signed-in person who is not an editor and a removed editor, for tables and functions (NFR1); each rule in FR1; new version, earlier version and withdrawal; marks; preparing twice; the text unchanged, also with line breaks, `#` links and long titles; each reason in FR4.2; scheduling refused; version moved, taken down and republished; the flag after a withdrawal; provenance without notes and names; changed links on an own article; search by source name. In `editor_tool.test.sql`, change the expected number of functions from 14 to 17.
- [x] **Step 7: Try all migrations and database tests locally** with PGlite in the session's scratchpad, outside the project, with the same kind of stand-ins as before. Also check that the answers still have every field that the live tool reads (NFR5). CI runs the real tests.

### Receiving

- [x] **Step 8: Receive malformed references** in `supabase/functions/_shared/feedFormat.ts` (FR3.1). Documents and findings' sources keep what the source gave: text as it is, anything else as its JSON text. Characters that the database cannot store are replaced by `U+FFFD`. Blank is missing. Everything else, the lists themselves, page address and limits included, is checked as before (FR3.2, NFR2).
- [x] **Step 9: Update and run `feedFormat.test.ts`.** The case `documents[1].id` is no longer a fault. Add the malformed references, and confirm that faults in id, text, language and dates still refuse.

### What readers get

- [x] **Step 10: Extend the `articles` function** in `supabase/functions/_shared/articleHandler.ts` and `supabase/functions/articles/index.ts`.
  - `get` returns `provenance`, and works without a contributor.
  - Lists, search and homepage return `source_name`, read from the provenance (FR4.5).
  - The lead story is the newest analysis whose label is not `external_analysis` (FR5.6), through a new filter `excludeOrigin`.
  - `related` without a contributor only uses the topic. Today an empty contributor would mean every article.
- [x] **Step 11: Write and run the handler tests** in `articleHandler.test.ts`, and follow the change in `cypress/support/inMemoryRepository.ts`.
- [x] **Step 12: Extend the site's types** in `src/domain/article.ts`: `Provenance`, the four states, `sourceName`, and `contributor` as optional only for external analyses. A reference whose address is not https never becomes a link, whatever the answer says. Without the new fields, everything works as today (NFR5).
- [x] **Step 13: Move the parser and its view** to `src/domain/analysisText.ts` and `src/components/AnalysisText.tsx`, with the test. The view takes the heading level to start from, and its table name comes from the site's own texts. Nothing public may import from `src/editorial/` (NFR4).
- [x] **Step 14: Show the sources on the article page.** New component `src/components/ArticleSources.tsx`, used by `ArticleView.tsx`.
  - External analysis: before the text, the statement on AI and on the editor's choice, with the link to the source (FR5.1). The source's name stands where the author's does, without a link to a contributor (FR4.5). The text is shown with the analysis view. After it: dates, period, version, documents and findings' sources, or that none were supplied (FR5.2, FR5.3).
  - Own article: after the text, the analyses it builds on, and that the article is Torgny's own (FR6.1).
  - `ArticleMeta.tsx` shows the source's name in lists. `ArticlePage.tsx` makes its description from the analysis parser when there is no summary.
  - Texts in Swedish and English in `src/i18n/dictionaries.ts`.
- [x] **Step 15: Write and run the unit tests** for the types, the article page, the sources, the list line and the parser.

### The editor tool

- [x] **Step 16: Extend the data layer**: `src/editorial/analysisModel.ts`, `src/editorial/model.ts`, and three calls in `src/resources/editorialResource.ts`.
- [x] **Step 17: Extend the list** in `AnalysesPage.tsx`: the decision as a label of its own beside the source's status, a filter for it kept in the address, and a mark on published ones (FR2.1). The sentence that nothing is approved or published is shown only while that is true of every analysis (FR2.4).
- [x] **Step 18: Extend the analysis page** in `AnalysisPage.tsx`, with the new parts in `AnalysisDecision.tsx`, `AnalysisPublishing.tsx` and `AnalysisReferences.tsx`.
  - Decision: the current one, the four choices, the note and the history. "Selected" is not offered for a withdrawn analysis. If a newer version has arrived, the page says so and offers to load it; the written note stays (FR1.5, FR2.2).
  - Publishing: for each language with text, prepare the article and go to it, or a link to the one that exists, with its state and whether it has an older version (FR4.1, FR4.7).
  - References: the four displays, the button to mark or unmark with who and when, and the count of references without an address and with an unusable one (FR2.3, FR3.3, FR3.4).
  - The sentence in FR2.4 is shown until the analysis is selected or published.
- [x] **Step 19: Extend the article page of the tool.**
  - `ArticleEditPage.tsx` and `ArticleFields.tsx`: for an article from an analysis, show title, summary and text to read, with a line saying that they are published as received, and hide the fields that do not apply (FR4.3, FR4.6).
  - `PublishPanel.tsx`: no choice of time for it; "the sources have changed" for a published article, with the button to publish again (FR6.2); no discarding when only the sources have changed.
  - `publishCheck.ts`: the same exceptions as in the database.
  - `AnalysisLinks.tsx`: only the flag and the link for an article from an analysis. After a change of links, the page gets the new state without touching what is written.
  - `ArticlePreview.tsx`: shows the same sources as readers will see.
- [x] **Step 20: Add the texts** in Swedish and English in `src/editorial/texts.ts` (NFR3).
- [x] **Step 21: Write and run the unit tests** for decision, publishing, references, list, article page, panel, links, preview and data layer. Update the tests that expect "neither approved nor published" everywhere.
- [x] **Step 22: Extend the browser tests** `cypress/e2e/analyses.cy.ts` and `article.cy.ts`, with stand-ins for the new functions in `cypress/support/editorialStub.ts` and an external analysis in `cypress/fixtures/site.ts`: decide, mark, prepare and publish; read an external analysis and an own article with sources; axe, keyboard, and widths from 320 to 1920 px (NFR3).

### Documentation and full check

- [x] **Step 23: Update the documentation.** Record the answers Q2, Q3, Q5 and Q7 in EPIC-07 and in `docs/epics/OPEN-QUESTIONS.md` under "Political intelligence", ticking only what they answer (FR7.2). Update `supabase/README.md` with the new column, the rule for contributors and how the tables for analyses belong together. The stories are marked as done when the work is approved, not here.
- [x] **Step 24: Run everything**: lint, type check, all unit tests with coverage, build, Cypress and Lighthouse if it can run here. No limit is loosened (NFR4).

## Release and rollback (NFR5)

The release runs the migration, then the functions, then the site. Between these, the live site meets only added fields. No external analysis exists as an article until somebody publishes one with the new tool.

To roll back, deploy the previous site and functions, and leave the database as it is: decisions, marks and received analyses stay. Take down published external analyses first, since the previous version cannot show an article without a contributor.

## Files that were here before this work

Changed because the work needs it:

- `supabase/functions/_shared/feedFormat.ts`, `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, their tests, `supabase/tests/editor_tool.test.sql`, `supabase/README.md`
- `src/domain/article.ts`, `src/components/ArticleView.tsx`, `ArticleMeta.tsx`, `src/pages/ArticlePage.tsx`, `src/i18n/dictionaries.ts`, their tests and test data
- in `src/editorial/`: the files named in steps 13 and 16 to 20, `AnalysisParts.tsx`, and their tests
- `src/resources/editorialResource.ts` and its test
- the Cypress files named in steps 11 and 22
- `docs/epics/EPIC-07-political-intelligence-and-analysis.md`, `docs/epics/OPEN-QUESTIONS.md`

Earlier migrations are not changed.

## Which step does what

| Story | Steps |
|---|---|
| US-0703 Preserve provenance and evidence | 2 to 15, 18 to 22 |
| US-0704 Editorial review before publication | 2, 3, 5 to 7, 16 to 22 |
| Both | 1, 23, 24 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
