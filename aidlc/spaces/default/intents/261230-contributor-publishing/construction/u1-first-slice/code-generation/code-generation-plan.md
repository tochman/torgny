# Code plan: the first slice (U1 of US-0201)

## Summary

- Builds: an editor invites a person by e-mail, who chooses a password, signs in, saves a draft and submits it. Editors see it under "Inkommet", to read only
- Touches: a new migration, a new server function `access`, the contact form's code for sending e-mail, the entrance and menus of `/redaktion`, new pages for contributors and for editors, `ci.yml`, `monitor.yml`, `config.jsonc` and `supabase/README.md`
- Tests: about 75 new unit and page tests, 1 new database test file, 1 test of the whole chain in CI, and about 8 new browser tests

No new packages and no new secrets. Order: test-after, one layer at a time. Existing tests stay green, except the four named in Step 13. Nothing is deployed: the slice waits on its branch for the other five parts.

It implements US1.1, US1.2, US1.4, US2.1, US3.1 and US4.1. "BR" is a rule in `rules.md`, "FD", "NR", "ND" and "ID" are the reviews of the functional design, the quality requirements, the NFR design and the infrastructure design.

## Design

### Database: `supabase/migrations/20261231090000_contributor_writing.sql`

All tables are in the closed schema `editorial`, with row security, no policies and no rights for any role (NFR1.3).

**`editorial.contributors`** (Contributor in `entities.md`)

| Column | Why |
|---|---|
| `id` uuid, key | Chosen by the page, so that a repeated call invites once (BR1.5) |
| `name` text, 1 to 200 | BR1.2 |
| `email` text, unique, lower case, at most 254 | BR1.2, BR1.3 |
| `message_language` text, `sv` or `en` | BR1.2 |
| `account_id` uuid or null, unique, refers to `auth.users` | BR2.8 |
| `account_made_for_torgny` boolean | BR2.6, NFR3 |
| `invited_by` uuid, refers to `editorial.editors` | FR1.1 |
| `invited_at` timestamptz | FR1.4 |
| `accepted_at` timestamptz or null | C1, BR2.8 |
| `removed_at` timestamptz or null | BR3.6 |

**`editorial.access_links`** (AccessLink)

| Column | Why |
|---|---|
| `fingerprint` text, key | SHA-256 of the code. The code is never stored (NFR1.7) |
| `purpose` text, `invitation` or `password` | C2. `password` is used from U2 |
| `contributor_id` uuid or null | BR2.1 |
| `made_at`, `valid_until` timestamptz | BR2.1 |
| `sent_at` timestamptz or null | NFR7.11, instead of `last_sent_at` on the person |
| `failure` text or null, a short code | Tells a failed send from one still running (ID R-03) |
| `reserved_until` timestamptz or null, `reserved_by` uuid or null | BR2.4, and the mark of the call that holds it (NFR1.11) |
| `used_at`, `stopped_at` timestamptz or null | BR1.7, BR2.1 |

One contributor has at most one invitation that is neither used nor stopped (a unique index).

**`editorial.code_mails`** (CodeMailCount): `at` timestamptz (BR1.8).

**`editorial.contributor_texts`** (ContributorText)

| Column | Why |
|---|---|
| `id` uuid, key; `contributor_id` uuid | BR4.1, BR4.6 |
| `language`, `headline`, `standfirst`, `body` | C3, BR4.3 |
| `suggested_format`, `suggested_section` | C3 |
| `lead_image_url`, `lead_image_alt`, `lead_image_credit` | C3. Empty until U4 |
| `state` text: `draft`, `waiting`, `returned`, `declined`, `accepted` | BR4.5. U1 uses the first two |
| `revision` integer | BR4.4 |
| `created_at`, `saved_at` timestamptz | BR4.11 |

An index on contributor and `saved_at` (NFR7.4).

**`editorial.review_records`** (ReviewRecord): `id`, `text_id`, `kind` (`submitted`), `actor`, `at`, `revision` (BR5.4, BR6.1), with an index on `text_id` and `at`.

**`editorial.articles`** gets `from_contributor` uuid or null and `held_by` text, `editors` by default (C4). A check says that an article without a contributor is held by editors.

**New functions**

| Function | Who may call it |
|---|---|
| `tool_me`, `contributor_texts`, `contributor_text`, `contributor_save`, `contributor_submit` | Signed-in people. Save and submit also take `p_contributor` (NFR1.14) |
| `editorial_waiting`, `editorial_submission`, `editorial_access` | Signed-in people, and refused unless editors |
| `access_invite`, `access_resend`, `access_sent`, `access_open`, `access_reserve`, `access_finish`, `access_release` | The server's key only (NFR1.4) |
| Helpers in `editorial`: `require_contributor`, `address_from_headline`, `refuse_contributor_change`, `set_contributor_removed` | Nobody from outside. The last is for tests until U6 adds the button |

- **Locks**, always in this order: counter for e-mails, addresses, article, text, contributor, link. The person's state is read after the lock on the contributor (ND R-05).
- **Inviting and sending again:** the person is checked, then the limit of 20 in 24 hours, and only then is the earlier link stopped (FD R-01). A link younger than 30 seconds with neither `sent_at` nor `failure` gives `busy` (ND R-06, ID R-03).
- **Finishing:** sets the account and the time and uses up the link in one step. It says that the account may be deleted only if access has been removed (ND R-01).
- **The address of an article** is made by `address_from_headline` with the same steps as `toSlug`, and is `text` when nothing is left (FD R-03).
- **Two first saves at once:** the second is compared with what the first stored, and treated as a repeat (ND R-06).

**Closing contributors' articles to today's functions** (BR6.3, FD R-06, NR R-01)

| Changed function | How |
|---|---|
| `lock_article` | Answers as if the article did not exist. This closes publishing, unpublishing, discarding, archiving, restoring, deleting, reports and corrections |
| `editorial_save` | An id that belongs to a contributor's article gives `not_found` instead of making a new one |
| `editorial_list`, `editorial_get`, `editorial_versions`, `article_json`, `archive_info` | Leave it out |
| `editorial_analysis`, `editorial_article_analyses`, `editorial_link_analysis`, `editorial_handle_withdrawal`, `editorial_review_draft`, `analysis_page`, `analysis_json` | Leave it out, or answer that it does not exist |
| `editorial_translation`, `editorial_set_translation`, `editorial_remove_translation` | The same, also in the list to choose from |
| `editorial_corrections`, `correction_article` | The same |
| `commons_caller` | No headline or introduction |

`slug_taken` and the check in `editorial_delete` of whether a picture is used elsewhere still count these articles. They answer nothing about them.

**One more protection in the database** (ID R-04). `refuse_contributor_change` refuses, for an article with `from_contributor`: update and delete in `editorial.articles`, insert and update in `public.articles`, and insert in the tables for links to analyses and for translations. In U1 nobody has a reason to do any of this, so it refuses everybody and needs no way of telling who is asking. U3 opens a way for decisions.

### Server function `access`

- `supabase/functions/access/index.ts` with `deno.json`, and in `_shared`: `accessHandler.ts` (the logic, with everything outside given as parameters), `accessRepository.ts`, `accessMail.ts` (the text of the e-mail), `passwordRules.ts` (also used by the page) and `mailer.ts`.
- `mailer.ts` is the sending part of `contactHandler.ts`, moved. The contact form uses it afterwards, and its tests pass unchanged.
- Actions: `invite`, `resend`, `open`, `use`, as in C2, and also the answers `busy` and `too_long`. A request may have at most 4 KB.
- The check of the sign-in and the e-mail share 10 seconds (ND R-04).
- An account is made with its mark in one step. An account without the right mark is never changed (BR2.5 to BR2.7).
- One line in the log for each call, with codes and ids only (NFR7.15, NFR4.1).

### The tool

| File | What |
|---|---|
| `src/editorial/EditorialApp.tsx` | Becomes the entrance: the password page, the session, and then one of two parts loaded on demand |
| `src/editorial/EditorPages.tsx` | Today's menu and pages, moved, with Inkommet and its number |
| `src/editorial/ContributorPages.tsx` | Menu and addresses for contributors |
| `session.tsx`, `sessionContext.ts` | Asks `tool_me`. Notices a change of account, also from another tab, and empties the page (FD R-02) |
| `PasswordPage.tsx` | Choosing a password. Takes the code out of the address first |
| `MyTextsPage.tsx`, `WriteTextPage.tsx` | The contributor's list, and writing, submitting and reading |
| `InboxPage.tsx`, `SubmissionPage.tsx` | Inkommet, and one submitted text |
| `AccessSection.tsx`, `InviteDialog.tsx` | In Skribenter |
| `WritingParts.tsx` | `ConflictNotice` and `ChoiceField`, moved out of the article page so that both use them. The text field gets a way to hide pictures until U4 |
| `src/resources/contributorResource.ts`, `accessResource.ts` | The calls, with a limit of 15 seconds. Existing calls keep 60 (ND R-04) |
| `texts.ts`, `paths.ts` | New words in Swedish and English, and new addresses |

The code is removed from the address by the entrance before the password page is loaded (ND R-08). A text that has never been saved is always saved before it is submitted (FD R-08). Interactive parts get test ids.

## Steps

- [x] **Step 1: Branch and test runner.** Make `us-0201-contributor-publishing` from the newest `main` on GitHub, with the uncommitted records kept. Run the unit command in `unit-test-instructions.md` for the files that exist, and note the result.
- [x] **Step 2: Prove the account first** (ADR-003) [US1.2]. Write `supabase/tests/contributorWriting.integration.test.ts` with one test: the server makes an account with a mark while open sign-up is closed, the person can sign in, and an ordinary sign-up is refused. Commit, push and open the draft pull request, and wait for GitHub. **If it fails, stop and ask the product owner before anything more is built.**
- [x] **Step 3: Tables and marks** [US1.1, US2.1, US3.1]. The tables, columns and indexes named above, in the new migration.
- [x] **Step 4: Functions for access** [US1.1, US1.2, US1.4: BR1.1 to BR2.8, BR3.1, BR3.6]. `tool_me`, `editorial_access`, the seven `access_*` functions and their helpers.
- [x] **Step 5: Functions for texts** [US2.1, US3.1, US4.1: BR4.1 to BR6.2]. The four `contributor_*` functions, `address_from_headline`, `editorial_waiting` and `editorial_submission`.
- [x] **Step 6: Close contributors' articles** [US4.1: BR6.3, NFR1.5, NFR2.1]. The changed functions and the triggers above.
- [x] **Step 7: Database tests** in `supabase/tests/contributor_writing.test.sql`, run in CI [US1.1 to US4.1].
  - Every new function as each kind of person: visitor, signed in without the right, contributor, another contributor, editor, removed contributor (NFR1.2).
  - The limit at 20 and 21, and that the earlier link still works when it is reached.
  - Two reservations, a link that is old, used or stopped, and a removal in the middle.
  - Saving: conflict, repeat, another person's text, an id that an article has, another person signed in.
  - Submitting: what is missing, twice, somebody else's article, a headline without letters. The same examples of addresses as in `slug.test.ts`.
  - **Closed articles:** each function in the open schema is first called with values that work on an ordinary article, and then on a contributor's. Different rare words in headline, introduction and text may be in no other answer. The article is unchanged. A function that is not in the list makes the test fail.
  - Each trigger, with a direct write.
- [x] **Step 8: Calls from the server function** [US1.1, US1.2]. `accessRepository.ts` and `mailer.ts`, with the contact form changed to use the latter. Tests for both.
- [x] **Step 9: The logic of `access`** [US1.1, US1.2: BR1.2 to BR2.8, BR7.1, BR7.2]. `accessHandler.ts`, `accessMail.ts` and `passwordRules.ts`, then their tests: each action and outcome, å, ä and ö at the limit of the password, each interruption in the table in W3, both languages of the e-mail, time limits, and that no log line has a name, address, password or code.
- [x] **Step 10: The function itself and the whole chain** [US1.1 to US4.1]. `access/index.ts`, `deno.json` and `config.jsonc`. Extend the test from Step 2:
  - The chain, through the functions in `src/resources/`: invite, read the link from the stand-in's e-mail, choose a password, sign in, save, submit, and read as an editor.
  - A new link used while the earlier call is still running, in both orders (ND R-01).
  - 10 people who save at once (NFR7.5).
  - An account of a Fulcrum user is unchanged (NFR3.2).
  - The real function: an unknown link, an invitation without a sign-in, and an invitation from a real editor, which answers `not_sent` since CI has no key for e-mail (ID R-02).
- [x] **Step 11: Calls from the tool** [US1.1 to US4.1]. `contributorResource.ts` and `accessResource.ts`, and `tool_me` in `editorialResource.ts`. Then their tests.
- [x] **Step 12: Entrance, session and password page** [US1.2, US1.4: BR3.1 to BR3.6, NFR1.10, NFR1.13, NFR1.15]. Then their tests, with a change of account in another tab.
- [x] **Step 13: Pages** [US1.1, US2.1, US3.1, US4.1]. First the shared writing parts, with the article page's own tests passing unchanged. Then the pages for contributors, then those for editors, each followed by its tests. These existing tests are changed: the number of `editorial_*` functions in `editor_tool.test.sql` (33 to 36), the mocks in `session.test.tsx` and `cypress/support/editorialStub.ts` for `tool_me`, and `src/architecture.test.ts`, which also checks that contributors and editors do not load each other's pages (NFR8.3).
- [x] **Step 14: Browser tests** in `cypress/e2e/contributor-writing.cy.ts` [US1.1 to US4.1]. The password page, writing and submitting, a conflict, Inkommet, an invitation, two people in two tabs, and accessibility and 320 px in both languages.
- [x] **Step 15: Release and monitoring** [NFR7.14, NR R-05]. `ci.yml`: deploy `access`, and after the release check that it refuses an invitation without a sign-in, answers `invalid` to an unknown link, and that `contributor_texts` is refused. `monitor.yml`: the same unknown link.
- [x] **Step 16: Instructions and records.** In `supabase/README.md`, a section "Invitations and sign-in" with:
  - what to do when it fails, from `monitoring-design.md`
  - the way back (ID R-01): a revert of the merge **that keeps the migration file**, on a pull request, so that database, functions and site are released together. Nothing else is pushed to `main` if the site has been put back by hand in Netlify
  - after the release (ID R-05): the product owner invites one test person, and checks that the e-mail arrives, that signing in works and that a text can be submitted. The test text and account are then removed. Real contributors are invited only after that, and when the policy and the terms are in place

  Then `code-summary.md`, `traceability.json` and `source-manifest.json`.

## Findings and Where They Are Settled

| Finding | Step |
|---|---|
| FD R-01 (link stopped too early), R-04 (reservation), R-05 (server functions) | 4, 7 |
| FD R-02 (another account in the browser) | 5, 12, 14 |
| FD R-03 (address), R-06 (which functions to close) | 5, 6, 7 |
| FD R-07 (password limit), R-08 (empty text) | 9, 13 |
| NR R-01, ND R-03, ID R-04 (closed articles) | 6, 7 |
| NR R-02, R-06, R-07 | Settled in the NFR design |
| NR R-03 (Fulcrum), R-04 (Resend) | **Open.** See below |
| NR R-05 (release) | 15 |
| ND R-01 (locked out), R-02 (chain in CI) | 4, 10 |
| ND R-04 to R-09 | 4, 5, 9, 11, 12, 16 |
| ID R-01, R-05 | 16 |
| ID R-02, R-03 | 10, 4 |

## What Is Not Proved Before the Release

- **What a contributor's account can do in Fulcrum.** You chose to note it as a risk. The merge waits until it is settled.
- **How many e-mails Resend allows in a day.** The limit here is 20, on one line in the database.
- **The pages against a real backend.** The browser tests use a stand-in, as they do for the editor tool. The calls themselves are tested against a real database in CI. The test person tries the rest after the release.
- **That a real e-mail arrives.** The test person shows it.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: chosen by the product owner on 2026-12-30. All 25 earlier code plans worked the same way.\n- **Ordering**: Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.\n- At least 80% of the lines in `src/` are covered, and CI stops below that. The server functions and the database are not counted.\n- Every new database function has access tests that show who may call it and who is refused. We try it as a visitor, as a signed-in person without the right, and as somebody whose right has been removed (these three cases are inferred).\n- Unit and component tests are in Vitest, beside the code. Browser tests are in Cypress, with accessibility checks. Database tests are in pgTAP, one file for each feature.\n- The existing tests stay green. A test that describes the old behaviour is changed only when the approved requirements change that behaviour (inferred).\n- No automatic test calls an outside service such as Claude, Wikimedia or Resend (inferred).\n- Pages are tested in both languages, for accessibility and for sideways scrolling on narrow and wide screens (inferred). Lighthouse in CI holds loading at 2.5 seconds and layout shift at 0.1.\n- When a test fails on macOS but passes in CI, CI decides (inferred). On 2026-12-30 that applied to two older keyboard tests in the editor tool."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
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
  "input_sha256": "sha256:c84560b907673790ff5410d47bf305d1972b49f765334d60ebf293292c4aaea8",
  "contract_sha256": "sha256:56f97a609aea8082f433f20363bfd429b9c122fbea5fe16898d6ef79bc6e42be"
}
```
