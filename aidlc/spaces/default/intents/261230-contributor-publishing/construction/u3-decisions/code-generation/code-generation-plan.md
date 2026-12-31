# Code plan: decisions (U3 of US-0201)

## Summary

- Builds: an editor changes, publishes, sets a time for, returns or declines a submitted text, the contributor can take it back until then, and a contributor's profile becomes public together with their first text
- Touches: a third new migration, the article page, Inkommet and Skribenter for editors, the contributors' pages, the words in one e-mail, `ci.yml` and `supabase/README.md`
- Tests: about 70 new unit and page tests, 1 new database test file, about 10 new tests of the whole chain in CI, and about 7 new browser tests. Only this part's own tests are run

No new packages and no new secrets. Order: test-after, one layer at a time. Nothing is deployed: this part is pushed to the same draft pull request.

It implements US3.2, US4.2 to US4.4, US5.1, US5.2 and the rest of US4.1 except pictures. "BR" is a rule in this part's `rules.md`. "FD", "NR", "ND" and "ID" are the reviews of its functional design, quality requirements, NFR design and infrastructure design, numbered in the order the findings stand. Where the documents differ, the later one applies: infrastructure design, NFR design, requirements, functional design. In the code, this part's rules are called "decisions BR…".

## Design

### Database: `supabase/migrations/20261231110000_contributor_decisions.sql`

The two earlier files are not changed. Functions that change are replaced in the new one.

**Columns and constraints**

| What | Why |
|---|---|
| `editorial.contributor_texts.changed_by_editor` boolean, false | BR1.2 |
| `editorial.review_records`: the kinds `taken_back`, `returned`, `declined`, `accepted`, `time_changed`. New `headline`, `comment` (1 to 2 000 characters, only for returned and declined) and `publish_at` (only for accepted and time_changed) | BR2.2, BR3.1 |
| `editorial.articles.accepted_at` timestamptz | BR2.7, BR3.4 |
| `editorial.contributors.profile_id` uuid, unique, refers to `public.contributors` | BR4.4 |
| `public.contributors.visible_from` timestamptz, default now. Everybody who exists gets a time | BR4.1, NR R-05 |
| Indexes on records by time and id, and on texts by state | NFR7.31 |

**Rules in the tables**

- The policy for reading `public.contributors` gives only rows whose time has come (NFR2.3).
- The mark "last changed" on a profile moves only when its content changes, not its time (NR R-04).
- The guard of the first slice is replaced by the table in `security-design.md`, with one more exception: the opposing view can always be emptied (ND R-01).
- A trigger after every change of a contributor's row in `public.articles` works out `visible_from` (NR R-02).

**New functions for the tool**

| Function | Answers |
|---|---|
| `contributor_take_back(p_contributor, p_id)` | `taken_back`, `state_changed`, `not_found` |
| `editorial_return(p_id, p_revision, p_comment)`, `editorial_decline(…)` | `done`, `comment_missing`, `conflict`, `state_changed`, `not_found` |
| `editorial_records(p_id)` | `done` with headline, name, state and records, or `not_found` |
| `editorial_past_submissions(p_before_at, p_before_id)` | 20 texts, and whether there are more |
| `editorial_connect_profile(p_contributor, p_profile)` | `done`, `profile_taken`, `has_texts`, `not_found` |
| `editorial_save_profile(p_contributor, p_id, p_updated_at, p_profile)` | As `editorial_save_contributor`, and `has_texts`, `not_found` |

`editorial_save_profile` uses today's function for the content, then hides and connects a new profile in the same step (BR4.2).

**Changed functions**

| Function | Change |
|---|---|
| `editorial.is_open` | True when editors hold the article. Two new small functions answer the other two questions in `security-design.md` |
| `editorial_save` | For a contributor's article, the byline and label are put in by the database. For Torgny's own, a hidden profile is a problem at the byline |
| `editorial_publish` | Moves inside, as saving did in the first slice. Before it: the article, text and contributor are locked, and a hidden byline is refused. After it: accepted, or the time changed, or the copy updated (BR2.7 to BR2.9) |
| Both of these, and `editorial_discard` | When editors do not hold a contributor's article, the answer is `state_changed` with the newest record, and never `not_found` (ID R-01). `conflict` also carries the newest record |
| `editorial_unpublish`, `editorial_archive`, `editorial_restore`, `editorial_delete` | `not_yet` for a contributor's article. This is the one exception from the line above (ID R-01) |
| `editorial.article_json` | A part `submission`: contributor, name, state, suggestions, profile missing, whether changes would go along, records. Empty for Torgny's own (FD R-01) |
| `editorial_list`, translations, corrections, versions, analyses | The question that applies to each (ND R-03) |
| `editorial_waiting` | Submitted again, and profile missing |
| `editorial_submission` | Removed. The article page takes its place |
| `editorial_contributors`, `editorial_access` | Hidden, whose it is and whether it can be chosen. The person's `profile_id` |
| `contributor_texts`, `contributor_text` | Newest record. The comment, and `changed_by_editor`, only when the contributor holds the text or it is declined |
| `contributor_save` | Also a returned text |
| `contributor_submit` | Also a returned text. Into the article that exists: content, byline, source of the main picture (NFR7.43). Accepts pictures the article already has (NFR7.42) |

A record given to an editor has `own`, which says whether it is that editor's (ND R-02). A record given to a contributor has neither name nor id.

**Locks** are taken in the order in `scalability-design.md`.

### E-mail

`supabase/functions/_shared/accessMail.ts`: the invitation to somebody who has an account says "skriv till Torgny" instead of "Glömt lösenordet?", in both languages (BR5.3).

### The tool

| File | What |
|---|---|
| `ArticleEditPage.tsx` | Takes the submission with the article. Hides what a contributor's text cannot have: analyses, translation until accepted, taking down, archiving and deleting (ND R-04). Keeps the comment. "Somebody was first" |
| `SubmissionPanel.tsx`, new | Name, time, suggestions, missing profile with a button, records, Returnera and Avböj |
| `DecisionDialog.tsx`, new | Return and decline |
| `Records.tsx`, new | The list of records, for editors and contributors, and the dialog "Besluten" |
| `ArticleFields.tsx` | Name and label as text for a contributor's article. Hidden profiles cannot be chosen |
| `PublishPanel.tsx` | Answers with a record |
| `InboxPage.tsx` | Labels, and "Inte längre här" |
| `SubmissionPage.tsx` | Removed. `/redaktion/inkommet/:id` shows the article page with a way back to Inkommet |
| `InviteDialog.tsx`, `AccessSection.tsx`, `ContributorsPage.tsx`, `ContributorDialog.tsx` | Three choices of profile. "Ändra profil" for each person. The form for a hidden profile. If the profile could not be saved, the form opens with what was written (NFR7.44) |
| `WriteTextPage.tsx`, `MyTextsPage.tsx`, `WritingParts.tsx` | Take back, comment, returned, declined, scheduled, published |
| `contributorModel.ts`, `model.ts`, `accessResource.ts`, `contributorResource.ts`, `editorialResource.ts` | New calls and answers |
| `texts.ts` | The words in `frontend-components.md`, in both languages |

**How the page knows who was first (ND R-02):** it compares the newest record in the answer with the one it opened with.

| The newest record is | The page |
|---|---|
| The same | Today's conflict |
| Somebody else's decision, or a take-back | "Ditt beslut gäller inte", what was done, copy, back to Inkommet |
| The editor's own | Loads the article and shows how it went |
| A new submission | "Texten är inskickad igen", copy, load |

## Steps

- [x] **Step 1: Test runner.** Run the first command in `unit-test-instructions.md` and note the result.
- [x] **Step 2: Columns, policy and triggers** [US4.2, US5.2: BR1.1, BR4.1, BR4.3].
- [x] **Step 3: Functions for decisions** [US3.2, US4.1, US4.3, US4.4: BR1.2 to BR1.6, BR2.2 to BR2.5, BR3.1 to BR3.6]. Return, decline, take back, records, past submissions, waiting, and submitting again.
- [x] **Step 4: Functions for articles** [US4.2, US5.1: BR2.1, BR2.6 to BR2.10, BR3.4, BR4.6]. Saving, publishing, the list, and what is closed.
- [x] **Step 5: Functions for profiles** [US5.2: BR4.2, BR4.4, BR4.5].
- [x] **Step 6: Database tests** in `supabase/tests/contributor_decisions.test.sql`, run in CI.
  - Every new function as visitor, signed in without the right, contributor, another contributor, removed, former editor.
  - Every transition in `functional-spec.md`, and each that must not exist. The same call twice. Two checks that fail at once.
  - Every function that takes an article's id, for a text that waits, is returned, declined and accepted: `state_changed`, `not_found` or `not_yet`.
  - The guard, line by line in its table, by writing directly. Deleting an article that a returned text is paired with.
  - Publishing, setting, changing and passing a time, for one text and for two. A step that fails undoes all.
  - Pictures that an editor added, in the text and as main picture, and their source.
  - Profiles: hidden, visible, those from before, one added with today's function, taken, Torgny's own two, exchanged before and after a text is accepted. "Last changed" does not move.
  - A list of every function that reads profiles with the owner's rights.
  - A rare word in a hidden profile, a comment and a scheduled text is in no public answer, and no editor's name or id is in an answer to a contributor.
  - 500 texts and 2 000 records: both lists use their indexes and answer within a second (ID R-02).
  - In the first slice's file: the tests that said that everything is closed.
- [x] **Step 7: E-mail** [US1.3: BR5.3]. `accessMail.ts`, then its test.
- [x] **Step 8: Calls from the tool.** The models and the three resource files, then their tests.
- [x] **Step 9: The whole chain** in `supabase/tests/contributorWriting.integration.test.ts`, in CI:
  - submit, change, return, comment and changes seen, submit again, same address
  - a hidden profile in no public answer, then published, then both seen. The same with a time
  - at the same moment: return and publish, return and decline, decline and publish, publish and publish, publish and set a time (ID R-02)
  - take back while an editor publishes, and while an editor returns
  - two times for one contributor at the same moment
  - connecting a profile while publishing, 20 times
  - the time each decision takes is written in the output of the test (NFR7.30, ID R-02)
- [x] **Step 10: The article page** [US4.1, US4.2, US4.3, US4.4]. Panel, dialog, records and answers, then the tests: each row in the table above, also the editor's own decision after a lost answer (ID R-03). The comment stays. Unsaved changes first. Changes that go along and none. What is hidden for a contributor's text, and that everything is there for Torgny's own (ID R-03).
- [x] **Step 11: Inkommet** [US4.1]. Then the tests: labels, nothing waits, second list, more, one list fails.
- [x] **Step 12: Profiles** [US5.2]. Then the tests: three choices, each answer from the invitation, a profile that fails, taken, has texts, hidden and visible words.
- [x] **Step 13: Contributors' pages** [US3.2, US4.3, US4.4]. Then the tests: take back, decided first, no answer, each state, a returned text that is saved and submitted.
- [x] **Step 14: Browser tests** in `cypress/e2e/contributor-decisions.cy.ts`. Return, decline, publish with a missing profile, somebody was first, take back, invite with a profile. Accessibility and 320 px in both languages. `cypress/support/editorialStub.ts` gets the new answers.
- [x] **Step 15: Release and monitoring.** In `ci.yml`: after the release, the new functions are refused without a sign-in. `monitor.yml` is not changed: its call for `bart-ketling` to the function is what notices if the rule for profiles is too strict (ID R-04).
- [x] **Step 16: Instructions and records.** In `supabase/README.md`:
  - the lines for faults in `monitoring-design.md`
  - the clean-up of the test person: the names of the new triggers, and the profile, if one was made (ID R-05)
  - what is tried after the release: return, submit again, decline
  - going back keeps all three migration files
  - nothing is merged while `TERMS_APPROVED` is false, since the deploy would stop, and every deploy after it (from the review of the part before)

  Then `code-summary.md`, `traceability.json` and `source-manifest.json`.

## Findings and Where They Are Settled

| Finding | Step |
|---|---|
| ID R-01 (what is answered when somebody was first) | 4, 6 |
| ID R-02 (more pairs, and speed) | 6, 9 |
| ID R-03 (own decision, and what is hidden) | 10 |
| ID R-04, R-05 (monitor, clean-up) | 15, 16 |
| ND R-01 (opposing view) | 2, 6 |
| ND R-02 | 10 |
| ND R-03 | 4, 6 |
| ND R-04 | 10 |
| ND R-06 (list of functions) | 6 |
| ND R-07 (an older tool) | Accepted |
| Part 2's code review: words in an e-mail, address not confirmed | 7 |
| Part 2's code review: merging before the terms are approved | 16 |

## What Is Not Proved Before the Release

- **Speed on the live site.** The tests show it for a small database in CI.
- **What was open before:** Fulcrum's access rules, the live settings, the e-mail limit and the lawyer's answer about the terms.
- **The words for a text that has once been public** come in part 5, which first makes it possible to decline one.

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
