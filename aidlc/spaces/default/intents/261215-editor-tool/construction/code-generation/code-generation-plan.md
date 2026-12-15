# Code generation plan: editor tool

## Summary

- Builds: an editor tool at `/redaktion` with sign-in, article list, writing with formatting and images, preview, publishing, scheduling, unpublishing, and contributors
- Touches: one new migration, a new `src/editorial/` folder, `src/resources/`, the article text and its page, tests, the release check and monitor, and two epics in `docs/epics/`
- Tests: about 60 new unit tests, one new database test file with about 50 checks, one test of the whole chain against a local Supabase in CI, and one new Cypress file

## Design choices

- **The database decides who may do what.** The tool calls database functions with the editor's own sign-in. Each function first checks that the caller is an editor right now, so removing an editor works at their next request (FR1.6). No secret key is used anywhere. *Alternative rejected:* a second Edge Function with the service key. It adds a step to deploy and a slow first start (up to 1.6 s was measured for `articles`), and one mistake in it would open everything.
- **Working texts live apart from public ones.** Drafts and unpublished changes are stored in a separate database schema, `editorial`, that Supabase's public API does not expose. `public.articles` only receives a text when it is published or scheduled. *Alternative rejected:* drafts in `public.articles`. Its rules would have to be loosened to allow unfinished rows, and one wrong access rule would show drafts to everyone.
- **Scheduling needs no clock job.** A scheduled article is stored as published with a future `published_at`, and the public access rule also requires that the time has passed. The article becomes visible at its time by itself. Lists, search, related content and direct access all go through that same rule (FR7.4).
- **The `articles` function does not change.**
- **The text stays plain text with marks**, as today, and the buttons insert the marks: `**bold**`, `*italics*`, `[text](address)`, `- ` and `1. `. The nine live articles contain none of these, so they look the same (FR4.2). *Alternative rejected:* a word-processor-like field. It needs a large dependency and a new storage format, and is harder to make work with keyboard and screen reader.
- **Images are scaled in the browser and uploaded straight to Supabase storage.** Redrawing the image is what removes position data and other hidden information.
- **The tool is loaded only under `/redaktion`**, with its own frame and its own interface texts (NFR2).

### How some cases behave

- **Changing a scheduled article:** saving changes the working text only. The tool then says that the scheduled version is older, with a button to update it. The time stays the same.
- **Publishing again after unpublishing** counts as a new publication, with a new date. The address stays the same. The tool says so in the confirmation.
- **Opposing article:** only a published or scheduled article can be chosen. The link is shown on both articles, so it is enough to set it on the second one.
- **Articles entered directly in the database** do not appear in the tool until `editorial.import_articles()` is run. After this release, articles should be entered in the tool.

## Steps

### Start

- [x] **Step 1: Mark the stories as in progress** (FR10.1): US-0603, US-0401, US-0605 and US-0609 in the heading, the epic's Status line and `docs/FEATURES.md`.
- [x] **Step 2: Check the test runner.** Run the first command in `unit-test-instructions.md` on the unchanged code and confirm that it passes.

### Database

- [x] **Step 3: Add the migration** `supabase/migrations/20261216090000_editor_tool.sql`. It works with the site and function that are live before it (NFR7).
  - Schema `editorial`. `anon` gets nothing. `authenticated` gets usage, and execute on `is_editor()` only, because the storage rule needs it. No role gets access to the tables.
  - Table `editorial.editors` (FR1.4 to FR1.6, FR9.1, NFR8): `user_id`, `name`, `added_at`, `removed_at`. A removed editor's row is kept, so that the record still says who did what. E-mail stays in Supabase's own user table.
  - Table `editorial.articles`, the working version (FR3.1, FR7.6): `id` (the same as in `public.articles`), `slug`, `language`, `headline`, `standfirst`, `body`, `format`, `sections`, `coverage_area`, `topic`, `contributor_id`, `origin`, `paired_article_id`, `lead_image_url`, `lead_image_alt`, `lead_image_credit`; `revision` (FR3.8); `first_published_at`, which locks the address (FR3.4); `created_by`, `created_at`, `saved_by`, `saved_at` (FR9.1). Only `headline` and `slug` are required (FR3.3). Allowed values are the same as in `public.articles`.
  - Table `editorial.article_events` (FR9.1, FR9.2): `id`, `article_id`, `action` (`imported`, `published`, `scheduled`, `changes_published`, `unscheduled`, `unpublished`, `changes_discarded`), `actor`, `at`, `publish_at`, and `content`, the copy of the text that was published. Rows are only ever added.
  - `editorial.is_editor()`: the signed-in user exists, is not blocked, and has an editor row that is not removed.
  - `editorial.add_editor(email, name)` and `editorial.remove_editor(email)`, which only an administrator can run in Supabase's SQL editor (FR1.5).
  - `editorial.import_articles()`: makes a working version and a first copy of every public article that has none. Run by the migration, and by `seed.sql` for local rows.
  - The rule `articles_public_read` also requires `published_at <= now()` (FR7.4).
  - Storage bucket `images`: public addresses, at most 5 MB, only JPEG and WebP (what the tool produces). Editors can add files. Nobody can list, replace or delete them through the API (FR5).
- [x] **Step 4: Add the functions that the tool calls**, in the same migration. They run with the owner's rights, have an empty `search_path`, and refuse anyone who is not an editor before doing anything else. Execute is revoked from `public` and `anon` by name, because Supabase otherwise grants it to new functions.

  | Function | Does |
  |---|---|
  | `editorial_me` | The editor's name, or nothing for anyone else (FR1.4) |
  | `editorial_list` | All articles with state, author, and time of change (FR2) |
  | `editorial_get` | One working version, with its state, and who saved and published it |
  | `editorial_save` | Creates or saves. Refuses an old `revision` (FR3.8), a changed address after first publication (FR3.4), and changes of a sponsored or external analysis label (FR3.5). Adds `-2` and so on to a proposed address that is taken |
  | `editorial_publish` | Publishes now, schedules, changes the time, or publishes changes (FR7.3, FR7.5 to FR7.7) |
  | `editorial_unpublish` | Takes down, or returns a scheduled article to draft (FR7.5, FR7.8) |
  | `editorial_discard` | Replaces the working version with the public one (FR7.6) |
  | `editorial_contributors` | Contributors with their ids |
  | `editorial_save_contributor` | Adds or changes a contributor. The address cannot change (FR8) |

  - `editorial_publish` checks everything in FR7.1 and returns every problem at once, as field and reason. It also checks alt text for images and the addresses of links in the text (FR5.3, FR7.2).
  - Each change happens completely or not at all, so a failure leaves the public article as it was (FR7.9).
  - State and "has unpublished changes" are worked out by comparing the two versions, not stored.
- [x] **Step 5: Write the database tests** in `supabase/tests/editor_tool.test.sql`.
  - **Access** (NFR1), for a visitor, a signed-in non-editor, a removed editor and a deleted user: every function refuses; no table in `editorial` can be read or written; `public.articles` and `public.contributors` cannot be written; no file can be uploaded; nobody can add themselves as an editor. One check goes through all `editorial_*` functions, so that a new one cannot be forgotten.
  - **A scheduled article is hidden** from `anon` and from a signed-in editor in the table, `search_articles`, `article_filter_options` and the count per author, and visible once its time has passed (FR7.4).
  - **Saving:** only a headline, an old revision, address taken, address locked, protected labels, language kept.
  - **Publishing:** each missing part, all problems at once, date kept for changes, new time, return to draft, unpublish, discard, and a failure that changes nothing.
  - **Record:** who and when, and a copy of every published version, including those that were live before the tool.
  - Existing database tests still pass.
- [x] **Step 6: Try the migration and these tests locally** with PGlite, in the session's scratchpad outside the project, as for the previous migrations. Supabase's user and storage tables are replaced by simple stand-ins there. CI runs the real tests.

### Article text

- [x] **Step 7: Extend the article text** in `src/domain/articleBody.ts`: lists, bold, italics and links (FR4.1, FR4.3). Only `https://`, `http://`, addresses on Torgny that start with a single `/`, and `mailto:` become links. Everything else is shown as written. Add a function that gives the text without marks.
- [x] **Step 8: Show it on the article page** in `src/components/ArticleView.tsx`. Links to other sites get `rel="noopener noreferrer"`. The description for search engines uses the text without marks. Author and date may be missing, for the preview (FR6.1).
- [x] **Step 9: Write and run their tests**, including every body in the sample content giving the same result as before (FR4.2), and unsafe addresses and HTML shown as text.

### Data loading

- [x] **Step 10: Add the tool's connection** `src/resources/editorialClient.ts` (sign-in, database functions, file upload) and `editorialResource.ts`. They are used only by the tool. The answers are typed and validated like the existing ones, and separate: session ended, no access, somebody else saved, invalid, and no connection. No log message contains an article's text, an e-mail address or a password (NFR8).
- [x] **Step 11: Write and run their tests**: what is sent, how each answer is read, and that nothing sensitive is logged. Extend `src/architecture.test.ts` and the lint rule: only `src/resources/` imports Supabase, and no public module imports the tool except through its delayed loading (NFR2).

### Tool logic without interface

- [x] **Step 12: Add to `src/editorial/`**:
  - `slug.ts`: address from headline, å/ä to a and ö to o (FR3.4).
  - `stockholmTime.ts`: Swedish date and time to and from an exact moment, whichever time zone the computer is in. A time that does not exist when the clock changes is refused (FR7.3).
  - `publishCheck.ts`: the same check as in the database, for immediate answers beside each field (FR7.1, FR5.3). The database decides.
  - `imageFile.ts`: checks type and size (10 MB), scales to at most 1,600 px, and saves as WebP, or as JPEG in browsers that cannot make WebP (FR5.1, FR5.2).
  - `formatting.ts`: inserts and removes marks around the selection.
- [x] **Step 13: Write and run their tests.** The cases for `publishCheck.ts` are the same as in the database tests, with the same names.

### The tool's pages

- [x] **Step 14: Add the route** `/redaktion/*` in `src/app/App.tsx`, loaded on demand and outside the public frame. The tool has its own frame with articles, contributors, language choice and sign out, asks search engines not to index it, and has its texts in Swedish and English in `src/editorial/texts.ts` (NFR5, NFR6). No public page links to it (FR1.8).
- [x] **Step 15: Build sign-in** (FR1): the form, one message for all wrong sign-ins, a page for accounts without access, and sign out, which removes all content from the page. If the session ends while somebody writes, the sign-in form opens on top of the page and the text stays (FR1.7).
- [x] **Step 16: Build the article list** (FR2) at `/redaktion`: state, filter by state, search by headline, and 50 at a time with "Visa fler".
- [x] **Step 17: Build the writing page** (FR3, FR4, FR5) at `/redaktion/artiklar/ny` and `/redaktion/artiklar/:id`.
  - All fields in FR3.1. Language starts empty, with "Välj språk" (FR3.2). Sponsored and external analysis are shown as text that cannot be changed (FR3.5).
  - Text field with formatting buttons, Ctrl/Cmd+B and Ctrl/Cmd+I, and working undo.
  - Image dialog with file, alt text, caption and credit.
  - "Saved" or "Unsaved changes" is always shown. Leaving with unsaved changes asks first: links, the browser's back button, reload and closing the tab (FR3.6).
  - A failed save keeps the text and offers another try (FR3.7). When somebody else has saved, the tool explains it, and the editor can copy their text or load the newer version (FR3.8).
- [x] **Step 18: Build the preview** (FR6): the current text, also unsaved, in the public article view with a clear "Förhandsgranskning" banner. Links open in a new tab, so that the text is not lost.
- [x] **Step 19: Build publishing** (FR7): publish now, choose a time ("svensk tid"), change or cancel it, "Publicera ändringar", discard and unpublish. Publishing saves first. Discard and unpublish ask for confirmation. Problems are listed at once, each with a link to its field. Missing photo credit is only pointed out.
- [x] **Step 20: Build contributors** (FR8) at `/redaktion/skribenter`: list, add and change, with the notice that changes are public when saved. Adding one from the writing page opens a dialog, and the new contributor is chosen for the article.
- [x] **Step 21: Write and run the component and page tests**: see the table in `unit-test-instructions.md`.

### Whole chain

- [x] **Step 22: Write the Cypress tests** in `cypress/e2e/editor.cy.ts`, with a stand-in for Supabase in `cypress/support/`: sign in; write, format, add an image, preview and publish by keyboard alone (NFR3); schedule; back button with unsaved changes; session that ends; somebody else saved; sign out and back button. Axe, and no horizontal scroll at 320, 834, 1280 and 1920 px in both languages (NFR3, NFR4). A public page does not load the tool's code (NFR2).
- [ ] **Step 23: Test against a real local Supabase in CI.** New `supabase/tests/editorTool.integration.test.ts` with its own Vitest configuration, run in the "Database tests" job after `supabase start`. It uses the tool's real resource code and test accounts created in that temporary database: sign in, save, upload, publish, read as a visitor, schedule, and be removed as editor. This is the only test of the connection between the parts, because there is no test copy of the site and this computer has no Docker.

### Release setup and documents

- [x] **Step 24: Update the settings.** In `netlify.toml`, for `/redaktion` and everything under it: not indexed, cannot be shown inside another site, and no referring address sent. In `supabase/config.jsonc` (local only): sign-up closed and passwords of at least 12 characters, the same as the steps you will do in Supabase.
- [x] **Step 25: Extend the release check and the monitor** (NFR9). Both check that `/redaktion` shows the sign-in form in a real browser. The release check also confirms that the public key is refused by `editorial_list`.
- [x] **Step 26: Run the full checks**: lint, type check, unit tests with coverage, build, Cypress and Lighthouse. Compare the size of the code that public pages load before and after. Record what cannot run on this computer.
- [x] **Step 27: Update the documents.**
  - `supabase/README.md`: the schema, the functions, the marks in the text, how to add and remove an editor, how to recover a text, and rollback. If the site is rolled back, the older one shows the new marks as plain symbols, and nothing is lost.
  - EPIC-04 and EPIC-06: the decisions in the requirements (FR10.2).

## Not in this stage

- The security review (NFR1). It is done on the finished code, before release.
- Closing sign-up and creating the first editor account. You do this in Supabase before release, and get exact steps.
- Marking stories as done and deployed, which follows your approval and the release.

## Requirements and steps

| Requirement | Story | Steps |
|---|---|---|
| FR1.1 to FR1.8 | US-0401, US-0605 | 3 to 5, 10, 11, 14, 15, 21 to 23 |
| FR2.1 to FR2.3 | US-0603 | 4, 5, 16, 21 |
| FR3.1 to FR3.8 | US-0603, US-0609 | 3 to 5, 10 to 13, 17, 21 to 23 |
| FR4.1 to FR4.3 | US-0603 | 7 to 9, 12, 13, 17, 21, 22 |
| FR5.1 to FR5.3 | US-0603 | 3 to 5, 12, 13, 17, 19, 21 to 23 |
| FR6.1, FR6.2 | US-0603 | 8, 18, 21, 22 |
| FR7.1 to FR7.9 | US-0603, US-0609 | 3 to 5, 12, 13, 19, 21 to 23 |
| FR8.1 to FR8.3 | US-0603 | 4, 5, 20, 21 |
| FR9.1 to FR9.3 | US-0605, US-0609 | 3 to 5, 23 |
| FR10.1, FR10.2 | All four | 1, 27 |
| NFR1 | All | 3 to 6, 23 |
| NFR2 | All | 11, 14, 22, 26 |
| NFR3, NFR4 | All | 15 to 20, 22 |
| NFR5, NFR6 | All | 14, 21, 24 |
| NFR7 | All | 3, 27 |
| NFR8 | US-0401 | 3, 10, 11 |
| NFR9 | All | 5, 9, 11, 13, 21 to 23, 25, 26 |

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
