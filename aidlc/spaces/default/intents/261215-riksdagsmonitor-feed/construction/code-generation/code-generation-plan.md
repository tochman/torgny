# Code generation plan: analyses from Riksdagsmonitor

## Summary

- Builds: a function that receives signed notifications and reads Riksdagsmonitor's feed every hour, storage for the analyses, and pages in the editor tool to list them, read them and link them to articles
- Touches: one new migration, a new function `supabase/functions/feed/`, `supabase/functions/_shared/`, `src/editorial/`, `src/resources/editorialResource.ts`, the release check and monitor, and EPIC-07
- Tests: about 40 new unit tests, one new database test file with about 45 checks, one test of the whole chain in CI, and one new Cypress file

## Design choices

- **One function, two ways in.** `feed` takes a signed notification from a source, or the hourly call from Torgny's own database. Both end in the same steps: fetch from the configured address, check, store. *Alternative rejected:* the GitHub workflow for the hourly read. It can run late, and would need a key to the database.
- **A notification is answered first and fetched afterwards** (NFR4). It only says that something has happened. What is stored is always what the feed's own file says, so a replayed notification can never bring back an older version (FR1.4).
- **The database decides who may do what**, as in the editor tool. The tables are in the closed schema `editorial`. The function can only use six database functions that are open to the service role alone, and editors only `editorial_*` functions that first check that the caller is an editor.
- **A source is a row in the database, and its secret is a secret of the function** named after it, `FEED_SECRET_RIKSDAGSMONITOR`. A new source needs one row and one secret, and no code (FR7.1). Without the secret, notifications are refused and the hourly read still works.
- **The hourly call needs no setup by hand.** The migration makes a random key and keeps it in Supabase's Vault, which is already on in the live project. The function asks the database whether the key is right. The release writes the function's address there. Where there is no address, as on a developer's computer, the hourly job does nothing.
- **The flag on an article is worked out, not stored:** the analysis is withdrawn, and nobody has handled that since. An analysis that is linked after the withdrawal is therefore flagged at once (FR6.5).
- **The analysis text has its own small parser.** It uses headings and tables that Torgny's articles do not have. Changing the articles' parser would change what readers see. Inline marks use the existing code.

### How some cases behave

- **At most 25 analyses are fetched per read**, so that the function finishes in time. The rest come an hour later. Those that failed last time go last, so that they cannot block new ones.
- **A source goes back to an earlier version:** that version is shown again, and is not stored twice.
- **A withdrawn analysis is published again:** the withdrawal and the flags disappear. If it is withdrawn once more, the articles are flagged again.
- **An index entry without a valid id**, or the same id twice with different versions, is shown among the failed ones, and nothing is stored (US-0701).
- **A withdrawn analysis that Torgny never received** is left out.
- **A failed analysis that disappears from the index** disappears from the failed ones at the next read.

## Steps

### Start

- [x] **Step 1: Check the test runner.** Run the first command in `unit-test-instructions.md` on the unchanged code and confirm that it passes. US-0710 and US-0701 are already marked as in progress (FR8.1).

### Database

- [x] **Step 2: Add the tables** in `supabase/migrations/20261217090000_source_analyses.sql`. All are in the schema `editorial`, with row security on and no access for any role (NFR1).
  - `editorial.sources` (FR7.1): `id`, `name`, `feed_url`; `read_at`, the last successful read (FR4.5); `failed_at`, `failure`, `failure_detail`, the last failed read of the index (FR2.5). One row: `riksdagsmonitor`.
  - `editorial.analyses` (FR3.1, FR4.1): `id`, `source_id`, `external_id`, `published_on`, `current_version` (what the source says now), `text_version` (the latest one with text, FR5.4), `withdrawn_at` (FR3.4), `received_at`. Unique on source and external id.
  - `editorial.analysis_versions` (FR3.1 to FR3.3): `analysis_id`, `version`, `status`, `content` (everything the source gave, after the check), `received_at`. Unique on analysis and version. Rows are only ever added.
  - `editorial.feed_failures` (FR2.5, FR4.4): `source_id`, `external_id`, `reason`, `detail`, `failed_at`. One row per analysis, removed when a fetch succeeds.
  - `editorial.article_analyses` (FR6): `id`, `article_id`, `analysis_id`, `linked_by`, `linked_at`, `handled_by`, `handled_at`, `removed_by`, `removed_at`. A removed link is kept as a record (FR6.4). An article can have one active link to each analysis.
- [x] **Step 3: Add the functions for receiving**, in the same migration. Execute is taken from `public`, `anon` and `authenticated`, and given to `service_role` only.

  | Function | Does |
  |---|---|
  | `feed_sources` | The configured sources with their addresses |
  | `feed_known` | Which versions a source's analyses have now, and which failed last time |
  | `feed_store` | Stores one checked version in one transaction, or changes nothing if it is already the current one |
  | `feed_fail` | Records one failed fetch with its reason |
  | `feed_read_done` | Records how a read of the index went, and clears failures that no longer apply |
  | `feed_check_key` | Whether the key of the hourly call is right |

- [x] **Step 4: Add the hourly call** (FR2.2), in the same migration: turn on `pg_cron` and `pg_net`, make the key in Vault, and schedule `editorial.start_feed_read()` once an hour. `editorial.set_feed_address(address)` is what the release calls. None of them can be run through the API.
- [x] **Step 5: Add the functions for the tool**, in the same migration, with the same protection as the existing ones.

  | Function | Does |
  |---|---|
  | `editorial_analyses` | Sources, analyses with status, and failed fetches (FR4) |
  | `editorial_analysis` | One analysis with its text, evidence, corrections and linked articles (FR5, FR6.2) |
  | `editorial_article_analyses` | The analyses that one article is linked to, with flags (FR6.2, FR6.3) |
  | `editorial_link_analysis` | Adds or removes a link (FR6.1) |
  | `editorial_handle_withdrawal` | Marks the flag as handled (FR6.4) |

  `editorial_list` also says which articles are flagged (FR6.3). The tool that is live now ignores the extra field.
- [x] **Step 6: Write the database tests** in `supabase/tests/source_analyses.test.sql`: access for every kind of caller, the same version twice, a new version, back to an earlier one, withdrawal and its flags, handled, removed and late links, failures, and that storing never changes an article (FR3.5). In `editor_tool.test.sql`, change the expected number of functions from nine to fourteen.
- [x] **Step 7: Try the migration and all database tests locally** with PGlite in the session's scratchpad, outside the project, as for the previous migrations, with simple stand-ins for Vault, `pg_cron`, `pg_net` and Supabase's own tables. CI runs the real tests.

### Receiving

- [x] **Step 8: Check the feed's format** in `supabase/functions/_shared/feedFormat.ts` (FR2.3, FR2.4): the index, entry by entry, and an article's file. Unknown fields are dropped. A fault names the field and never quotes the content.
- [x] **Step 9: Write the function's logic** in `supabase/functions/_shared/feedHandler.ts`, with no Deno or Supabase imports (FR1, FR2, NFR2, NFR4).
  - Notification: at most 2 kB; signature and time first; the same answer to everything that is refused; then event, id and version.
  - Fetch: only `<feed address>/index.json` and `<feed address>/articles/<id>.json`, at most 10 seconds and 2 MB, no redirects.
  - Reasons for a failure: not reachable, wrong status, too large, wrong format, wrong id, no text.
  - The log has the source, id and reason, never a secret, signature or text (NFR3).
- [x] **Step 10: Write the database calls** in `supabase/functions/_shared/feedRepository.ts`, and the function itself in `supabase/functions/feed/` (`index.ts`, `deno.json`). In `supabase/config.jsonc`, turn off the platform's own key check for `feed`, since a source has no Supabase key. The function's checks are then the only guard, so Step 10 also tests that nothing happens before them.
- [x] **Step 11: Write and run the tests** `feedFormat.test.ts` and `feedHandler.test.ts` with a fake source: correct, wrong signature, old and future time, unknown source, replay within and after five minutes, unknown event, redirect, too large, wrong id, one failure among several, and a second source with only configuration (NFR8).
- [x] **Step 12: Add a test of the whole chain** in `supabase/tests/feed.integration.test.ts`, run in CI's database job: a fake source, the real logic and the real database, from notification to what an editor sees. It also calls the function itself, unsigned, and expects Torgny's own refusal.

### The editor tool

- [x] **Step 13: Extend the data layer**: types and answer checks in `src/editorial/analysisModel.ts`, calls in `src/resources/editorialResource.ts`, and the flag in `src/editorial/model.ts`.
- [x] **Step 14: Add the list** in `src/editorial/AnalysesPage.tsx` at `/redaktion/analyser`, with a menu link (FR4): status filter and title search, failed fetches, last read with a warning after three hours, and a line saying that nothing here is approved or published by Torgny.
- [x] **Step 15: Add the reading page** in `src/editorial/AnalysisPage.tsx` at `/redaktion/analyser/<id>`, with `AnalysisText.tsx` and `analysisText.ts` (FR5). It names the source, links to its page and says that the analysis is made with AI. Wide tables scroll inside their own frame, reachable by keyboard.
- [x] **Step 16: Add the links** in `src/editorial/AnalysisLinks.tsx`, a panel on the article's page once the article has been saved (FR6), and the flag in the article list. Linking does not touch the article's text or its saved state.
- [x] **Step 17: Add the texts** in Swedish and English in `src/editorial/texts.ts` (NFR5).
- [x] **Step 18: Write and run the unit tests** for the list, the reading page, the text parser, the links, the flag in the article list and the data layer.
- [x] **Step 19: Add the browser test** `cypress/e2e/analyses.cy.ts`, with stand-ins in `cypress/support/editorialStub.ts`: read, link, handle a withdrawal, axe, and widths from 320 to 1920 px (NFR5).

### Release and documentation

- [x] **Step 20: Prepare the release** in `.github/workflows/ci.yml` and `monitor.yml`.
  - Deploy `feed` together with `articles`.
  - After that, write the function's address to the database through Supabase's management API, with the access token that the release already has.
  - Smoke test and monitor: an unsigned notification must get Torgny's own refusal. The platform's refusal looks similar and would mean that no source can get in, so the answer's text is checked too (NFR9).
- [x] **Step 21: Update the documentation.** In EPIC-07, record the four answers and rewrite the two criteria about repeated notifications so that they agree (FR8.2). How to set the secret and add a source is described in the migration, where the sources are. The stories are marked as done when the work is approved, not here.
- [x] **Step 22: Run everything**: lint, type check, all unit tests with coverage, build and Cypress. No limit is loosened.

## Files that were here before this work

Changed because the work needs it: `supabase/config.jsonc`, `supabase/tests/editor_tool.test.sql`, `src/editorial/EditorialApp.tsx`, `ArticleListPage.tsx`, `ArticleEditPage.tsx`, `model.ts`, `paths.ts`, `texts.ts`, their tests and test data, `src/resources/editorialResource.ts`, `cypress/support/editorialStub.ts`, `.github/workflows/ci.yml`, `.github/workflows/monitor.yml` and `docs/epics/EPIC-07-political-intelligence-and-analysis.md`. The files that make up the public pages and the `articles` function are not touched (NFR6).

## Which step does what

| Story | Steps |
|---|---|
| US-0710 Receive analyses from Riksdagsmonitor | 2 to 12, 16, 20 |
| US-0701 Make Swedish political analyses available | 5, 13 to 15, 17 to 19 |
| Both | 1, 21, 22 |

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
