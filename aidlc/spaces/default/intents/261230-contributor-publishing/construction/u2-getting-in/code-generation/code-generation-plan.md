# Code plan: getting in (U2 of US-0201)

## Summary

- Builds: a contributor accepts the terms before writing, somebody who already has an account is invited with the password they have, and a forgotten password is reset by e-mail, also for editors
- Touches: a second new migration, the server function `access`, the sign-in, password and writing pages in `/redaktion`, a new public page `/skribentvillkor`, `ci.yml`, `monitor.yml` and `supabase/README.md`
- Tests: about 60 new unit and page tests, 1 new database test file, about 9 new tests of the whole chain in CI, and about 7 new browser tests

No new packages and no new secrets. Order: test-after, one layer at a time. Nothing is deployed: this part is pushed to the same draft pull request as the first slice.

It implements US1.3, US1.5 and US1.6 and the rest of US1.1 (AC1.1.4). "BR" is a rule in this part's `rules.md`. "FD", "NR", "ND" and "ID" are the reviews of its functional design, quality requirements, NFR design and infrastructure design. "First slice" is U1. In the code, this part's rules are called "entry BR…", since "writing BR…" is the first slice's.

## Design

### Database: `supabase/migrations/20261231100000_contributor_entry.sql`

The first slice's file is not changed. Functions that change are replaced in the new one. The new tables are in the closed schema `editorial`, with row security, no policies and no rights for any role.

**`editorial.terms_versions`** (TermsVersion in `entities.md`)

| Column | Why |
|---|---|
| `version` date, key | BR1.1 |
| `must_be_accepted` boolean | BR1.2, FR3.3 |

The migration adds the first version, which must be accepted.

**`editorial.terms_acceptances`** (TermsAcceptance)

| Column | Why |
|---|---|
| `contributor_id` uuid, refers to the contributor | BR1.4 |
| `version` date, refers to the version | BR1.4 |
| `accepted_at` timestamptz | FR3.2 |

The key is contributor and version, so that a repeated call adds nothing (NFR7.20).

**New columns in the first slice's tables**

| Column | Why |
|---|---|
| `access_links.account_id` uuid or null, refers to `auth.users`, deleted with it. Must be there for a password | BR3.4 |
| `access_links.address_fingerprint` text or null. Must be there for a password | NFR1.18, NR R-02. Tells whether the account still has the address that the e-mail went to |
| `code_mails.purpose` text, `invitation` by default or `password` | BR3.6, NFR9.5 |

An index on `account_id` and `made_at` in `access_links` serves the limit for each account (NFR9.4).

**New functions**

| Function | Who may call it | What |
|---|---|---|
| `contributor_accept_terms(p_contributor, p_version)` | Signed-in people | Answers `accepted` or `newer_version`. Refused if somebody else is signed in (NR R-01) |
| `access_forgot(p_email, p_language, p_fingerprint)` | The server's key only | Answers `send` with address, language and id, `no_access` or `limit` |
| `editorial.account_contributor()` | Nobody from outside | Who a signed-in account belongs to, also before the terms are accepted (BR2.3) |
| `editorial.terms_missing(contributor)` | Nobody from outside | BR1.2 |

**Changed functions**

| Function | Change |
|---|---|
| `tool_me` | `contributor` also for an invited person, with `terms`: `must_accept`, `version`, `first` |
| `contributor_save`, `contributor_submit` | `terms_required` right after the contributor is locked, before anything about the text is said |
| `make_invitation` | Says which e-mail to send (BR2.2). Counts invitations only (NR R-04) |
| `access_invite` | If the address now belongs to an account that is tied to another contributor, the answer is about that contributor, for example `was_removed` (ID R-05). Nobody is then "Inbjuden" for ever |
| `link_problem`, `access_open`, `access_reserve` | Also links for a password, with all checks repeated: access, address, time |
| `access_finish` | An invitation ties the account, but no longer makes the person active (BR1.5). A password: see below |
| `access_sent` | For a password, stops links that are older, for the same account, and not in use (NR R-03, ND R-01) |

**Ending earlier sign-ins (ID R-01, ND R-01).** `access_finish` always does it for a password, whatever Supabase itself does. It removes the account's rows in `auth.sessions` in the same step as it uses up the link and stops the account's other links (ID R-04). It does so also when the link has stopped working meanwhile, since the password has been changed by then. So no function of its own is needed. The migration stops, and with it the release, if the database does not allow this.

What remains: if the server dies between the two steps, and the person then signs in without trying the link again, earlier sign-ins may live on. I believe that Supabase ends them itself, and Step 2 shows whether it does.

**Locks** are taken in the first slice's order: counter for e-mails, addresses, article, text, contributor, account, link.

### Server function `access`

- A new action, `forgot`, with an address and the language of the page. It is answered with `received` as soon as its form has been checked. The rest is handed to the platform with `EdgeRuntime.waitUntil`, through a new parameter `later` in the logic, so that the tests can wait for it.
- `accessMail.ts` gets two more e-mails, in both languages: sign in with the password you have, and choose a new password.
- `open` can also answer `password`. `use` works for both kinds of link.
- The log gets two lines for `forgot`. Neither has the address.

### The terms

- `src/domain/contributorTerms.ts` has the version, the text in Swedish and English with the nine sections in `functional-spec.md`, and the line `TERMS_APPROVED = false`. It is a proposal until you have approved it.
- `src/pages/ContributorTermsPage.tsx` is the public page `/skribentvillkor`, loaded when it is opened (NFR8.4).
- `src/editorial/TermsToAccept.tsx` shows the same text in the tool: alone at sign-in, or as a dialog over the pages.

### The tool

| File | What |
|---|---|
| `session.tsx`, `sessionContext.ts`, `contributorModel.ts` | Know whether the terms are missing. Only the terms at sign-in. A dialog when a page is already open (BR1.6, BR1.7) |
| `PasswordPage.tsx` | Without a code: asks for an address. With a code: also a forgotten password. A warning about unsaved text in another tab (BR4.1) |
| `SignInForm.tsx` | "Glömt lösenordet?" instead of the help text |
| `WriteTextPage.tsx` | `terms_required`. After a save without an answer it reads what is stored before the next save (BR4.2) |
| `ContributorPages.tsx` | The terms at the foot |
| `src/resources/accessResource.ts`, `contributorResource.ts`, `editorialResource.ts` | The new call and answers |
| `texts.ts`, `src/i18n/dictionaries.ts`, `navigation.ts`, `App.tsx`, `linkPreview.ts` | Words, address and link preview. The build makes `link-preview.js` again |

When the versions in the page and in the database differ, the page shows "Ladda sidan igen" and where to write, both at once (ND R-04).

## Steps

- [x] **Step 1: Test runner.** Run the first command in `unit-test-instructions.md` and note the result.
- [x] **Step 2: Prove two things about accounts first** [US1.5: BR3.5]. In the chain test, in CI: what happens to a person's sign-in when the server sets a new password, and that the database may remove rows in `auth.sessions`. Push and wait for GitHub. **If the second fails, stop and ask the product owner before the rest of `forgot` is built.**
- [x] **Step 3: Tables and columns** [US1.5, US1.6]. Those named above, and the first version of the terms.
- [x] **Step 4: Functions for the terms and for who somebody is** [US1.3, US1.6: BR1.2 to BR1.8, BR2.3, BR2.5]. `account_contributor`, `terms_missing`, `contributor_accept_terms`, `tool_me`, `contributor_save` and `contributor_submit`.
- [x] **Step 5: Functions for links** [US1.1, US1.3, US1.5: BR1.5, BR2.1 to BR2.4, BR3.2 to BR3.6]. `access_forgot` and the changed functions.
- [x] **Step 6: Database tests** in `supabase/tests/contributor_entry.test.sql`, run in CI [US1.1 to US1.6].
  - Every new function as visitor, signed in without the right, invited, active, removed, blocked and editor.
  - Terms: missing, accepted, twice, an old version, a small new version, an important new one, and somebody else signed in. Nothing about a text is said before the terms.
  - Whose account: tied, by confirmed address, address not confirmed, address changed, tied to somebody removed, an editor.
  - Which e-mail: no account, own account, interrupted try, password chosen but terms not accepted. The editor's answer and list are the same for all.
  - Passwords: who gets a link, 3 and 4 for an account, 10 and 11 for all, invitations not affected, address changed after sending, access removed, two links at once, older links stopped, sign-ins ended for this account and no other.
  - In the first slice's file: its helper also accepts the terms, and the tests are changed where choosing a password made somebody active, and where every function is listed.
- [x] **Step 7: Calls from the server function** [US1.5]. `accessRepository.ts`, then its tests.
- [x] **Step 8: The logic of `access`** [US1.1, US1.3, US1.5: BR2.2, BR2.4, BR3.1, BR3.7, BR5.1]. `accessHandler.ts` and `accessMail.ts`, then their tests: `received` comes while the look-up is still held, each outcome, both languages of each e-mail, and that no log line has an address, a password or a code, or says which e-mail was sent.
- [x] **Step 9: Calls from the tool** [US1.5, US1.6]. The three resource files and `contributorModel.ts`, then their tests.
- [x] **Step 10: The whole chain** [US1.1 to US1.6]. `access/index.ts`, and these tests in CI:
  - invited, chooses a password, cannot save, accepts, saves
  - somebody with an account like one from Fulcrum signs in with the password they have and accepts. The account is the same before and after
  - the same kind of account without an invitation gets no access
  - an editor and a contributor choose new passwords, and an earlier sign-in cannot be renewed
  - an account whose address has changed: no e-mail to the old address, and a link sent before stops working
  - two links for one editor at the same moment: one password is set
  - a new version of the terms while somebody writes
  - the real function answers `received` for an address that nobody has
- [x] **Step 11: The terms and their public page** [US1.6: BR1.1, BR1.9, BR1.10]. Then the tests: each point of FR3.5 in both languages, the same version as in the migration, the title in a shared link, and in `architecture.test.ts` that the front page does not load the text.
- [x] **Step 12: Session and terms in the tool** [US1.3, US1.6]. Then the tests: first time, new version, over an unsaved text, newer version, no answer, another person in another tab, signing out.
- [x] **Step 13: Password page and sign-in** [US1.5: BR3.1, BR3.7, BR4.1]. Then the tests. A test that says a page without a code shows a broken link is changed, since it now asks for an address.
- [x] **Step 14: Writing** [US1.6: BR1.7, BR4.2]. Then the tests: terms while saving and submitting, and after a save without an answer all three cases (the same, none, somebody else's).
- [x] **Step 15: Browser tests** in `cypress/e2e/contributor-entry.cy.ts` [US1.3, US1.5, US1.6]. The terms at sign-in and over a text, a forgotten password, the public page, accessibility and 320 px in both languages. `cypress/support/editorialStub.ts` gets the terms and `forgot`.
- [x] **Step 16: Release and monitoring** [NFR7.29]. In `ci.yml`: the deploy stops before anything is changed while `TERMS_APPROVED` is false, and afterwards the page has its title, and `tool_me` and `contributor_accept_terms` are refused without a sign-in. In `monitor.yml`: the page with the terms.
- [x] **Step 17: Instructions and records.** In `supabase/README.md`, "Invitations and sign-in":
  - the new action, and the lines for faults in `monitoring-design.md`
  - the clean-up of the test person also deletes accepted versions and links for a password, and the steps after the release include accepting the terms and a forgotten password, in a private window (ID R-02, FD R-01)
  - the way back keeps **both** migration files (ID R-03)
  - how the terms are changed, and what to do if a release with new terms is taken back: contributors cannot save until the version is marked as not needed, in a new migration (ID R-06)

  Then `code-summary.md`, `traceability.json` and `source-manifest.json`.

## Findings and Where They Are Settled

| Finding | Step |
|---|---|
| ID R-01, R-04 (earlier sign-ins and links) | 2, 5, 6, 10 |
| ID R-02, R-03, R-06 (instructions) | 17 |
| ID R-05 (an account tied to somebody else) | 5, 6 |
| ND R-01 to R-03 | 5, 6, 8 |
| ND R-04 | 12 |
| ND R-05 | 17 |
| NR R-01 (accepting for somebody else) | 4, 6, 12 |
| NR R-02, R-03, R-04 | 3, 5, 6 |
| NR R-05 (somebody can use up another person's three links) | Accepted in the NFR design |
| First slice R-01 (unsaved text in another tab), R-02 (save without an answer) | 13, 14 |

## What Is Not Proved Before the Release

- **What a contributor's account can do in Fulcrum, and how Fulcrum makes accounts.** The merge waits until both are settled.
- **The live settings:** that a changed address must be confirmed, which ways to sign in are on, and how long a sign-in lasts.
- **The terms.** They are a proposal. When this part is built you get them to send to a lawyer, and the deploy stops until they are approved.
- **That real e-mails arrive.** The test person shows it after the release.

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
