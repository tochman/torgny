# Code plan: after the decision (U5 of US-0201)

## Summary

- **What is new now: one correction, Step 16.** An e-mail that cannot be sent is given up after 71 hours instead of three days, so that the address is gone within the three days that the privacy policy promises. Everything else below is already built, reviewed and tested
- Builds: e-mails about decisions and submitted texts, with limits so that nobody can use up the others' e-mails, and what happens when a contributor's text is taken down, loses its time, is archived or is deleted
- Touches: a fifth new migration with a queue for e-mails, a new server function `mail`, the cleaning in `pictures`, the article page, the list of articles, Mina texter, the page for writing, `ci.yml`, `monitor.yml` and `supabase/README.md`
- Tests: about 70 new unit and page tests, 1 new database test file, 14 new tests of the whole chain in CI, and about 7 new browser tests. Only this part's own tests are run

No new packages and no new secrets. Order: test-after, one layer at a time. Nothing is deployed: this part is pushed to the same draft pull request.

It implements US4.5, US5.3 and US5.4, and FR9. "BR" is a rule in this part's `rules.md`. "FD", "NR", "ND" and "ID" are the reviews of its functional design, quality requirements, NFR design and infrastructure design, numbered in the order the findings stand. Where the documents differ, the later one applies: this plan, infrastructure design, NFR design, requirements, functional design. In the code, this part's rules are called "after BR…".

## Nobody Can Use Up the Others' E-mails

The product owner asked for this on 2026-12-31. It replaces the accepted risk at the end of `infrastructure-specification.md`.

A contributor can cause only one kind of e-mail: the one to Torgny's mailbox about a submitted text. All others follow an editor's decision. So only that kind gets two more limits, inside the 20 for each 24 hours:

| Limit | Number | What happens when it is reached |
|---|---|---|
| Submitted texts, for each contributor | 3 | No e-mail about that submission. The text is submitted and is in **Inkommet** as usual |
| Submitted texts, all contributors together | 10 | They wait until there is room, as with the 20 |

- **At least 10 of the 20 are therefore always left for editors' decisions,** also if several people submit over and over.
- One person can take at most 3 of the 10 for submitted texts. Others' submissions still get theirs.
- Each e-mail about a submitted text says: "Torgny får högst tre sådana mejl per dygn om samma skribents texter. Alla texter som väntar finns i Inkommet." The words are always the same, so a new attempt has the same content.
- What counts is the same as for the 20: sent, on its way, or without an answer. Taking back, deleting the text and submitting a new one resets nothing, because the row keeps the contributor's id, and no name or address, for its 30 days. The last part empties it when the person's data is removed.
- An e-mail that is left out is given up with the code `person_limit`. It does not wait, so it raises no alert.

**The pages explain the limit.** The product owner added this on 2026-12-31, after the plan was approved. The words are always shown, so nobody has to reach the limit to learn about it, and no page has to ask how many e-mails are left.

| Where | Swedish | English |
|---|---|---|
| The page for writing, under "Klar?", after `write.editorReads` | Redaktionen får ett mejl när du skickar in en text, men högst tre per dygn om just dina texter. Skickar du in fler gånger kommer texten ändå fram och syns i redaktionens verktyg. | The editors get an e-mail when you submit a text, but at most three in 24 hours about your texts in particular. If you submit more often, your text still arrives and is shown in the editors' tool. |
| Inkommet, under the title, also when nothing waits | Torgnys brevlåda får ett mejl när en text skickas in, men högst tre per dygn om samma skribents texter. Alla texter som väntar finns här. | Torgny's mailbox gets an e-mail when a text is submitted, but at most three in 24 hours about the same contributor's texts. All texts that are waiting are here. |

## Design

### Database: `supabase/migrations/20261231130000_after_the_decision.sql`

The earlier files are not changed. Functions that change are replaced in the new one.

**Tables, columns and jobs**

| What | Why |
|---|---|
| `editorial.outgoing_mail`: `id`, `record_id`, `text_id`, `contributor_id`, `kind`, `language`, `recipient`, `headline`, `contributor_name`, `publish_at`, `article_address`, `created_at`, `tried_at`, `sent_at`, `given_up_at`, `failure` | `entities.md`. `contributor_id` is for the limit above |
| Its rules: never both sent and given up, no personal fields in a finished row, at most one that waits for each text, an index on those that wait | NFR4.18, NFR7.67 |
| `contributor_texts.take_down_unseen` | BR3.6 |
| `review_records`: the kinds `taken_down` and `time_cancelled`, with the time | BR3.1, BR3.2 |
| `article_removals.actor` may be empty for `restored` | NFR7.76 |
| `image_deletions.requested_by` may be empty | NFR4.21 |
| The jobs `mail-retry`, every hour at minute 52, and `mail-delete`, 02:29 UTC | BR2.3, BR2.8 |

**New closed functions**

| Function | What |
|---|---|
| `editorial.queue_mail()` | The trigger on `review_records`. Gives up what waits about the text, adds the new e-mail, asks `mail` to send |
| `editorial.start_mail(action)` | Asks `mail`, at the address beside `feed`. Nothing without an address |
| `editorial.finish_mail(…)` | Sent or given up. The only place that empties the personal fields |
| `editorial.take_down(article, editor)` | The five points in `reliability-design.md`. Decides itself whether the time had passed (BR3.3) |
| `editorial.contributor_state(article)`, for the list | unchanged, working, waiting, returned, declined (BR4.7). It gets another name if that one is taken |
| `editorial.list_unused_images(article, editor)` | Moved out of permanent deletion, and used by both deletions |

**New functions that are called from outside**

| Function | Who | Answers |
|---|---|---|
| `contributor_opened(p_contributor, p_id)` | Contributor | `done` or `not_found`. Changes only the mark |
| `mail_next()` | The function `mail` only | The next e-mail or nothing. The limit of 20 and the two above, under one lock |
| `mail_result(p_id, p_failure)` | The function `mail` only | Nothing. Only for an e-mail that still waits |
| `mail_waiting()` | The function `mail` only | Yes or no |

**Changed functions**

| Function | Change |
|---|---|
| `editorial_unpublish`, `editorial_archive`, `editorial_restore`, `editorial_delete` | `not_yet` is removed. The first two call `take_down`. A waiting text cannot be archived (BR3.5). Deleting also takes the contributor's text and records (BR5.1). Taking down answers whether the text had been public |
| `editorial_save` | A draft that editors hold: the content also goes to the contributor's copy (BR4.2) |
| `editorial_publish` | A draft that editors hold is accepted again, with a record `accepted` (BR4.1) |
| `editorial_list` | Contributors' texts that were once accepted stay in it, with `contributor_state` (BR4.7) |
| `editorial.article_json`, `editorial.not_there`, `editorial_records` | `contributor_state`, whether the person has access, and records for a text that the contributor holds. Never its text (BR4.8) |
| `contributor_save` | Locks the article first. The first real change gives the text to the contributor and takes it out of the archive (BR4.3, BR4.4) |
| `contributor_submit` | Also for a draft that editors still hold. Takes it out of the archive |
| `contributor_delete`, `editorial.delete_text`, `editorial.may_be_deleted` | Also a draft whose time was cancelled (BR5.2). Lists editors' pictures, empties the rows in the queue, deletes the archive's records about it |
| `editorial.contributor_text_json`, `contributor_texts` | `taken_down_at`, which of the two it was, and whether the message is to be shown |
| `editorial.refuse_contributor_change` | The cases in "The Guard" in `security-design.md` |
| `pictures_to_delete`, `pictures_deleted` | The names from `images` come in a field of their own, `images`, which an older function ignores. They stay on the list until the file is gone (ID R-03) |

### Server functions

| File | What |
|---|---|
| `supabase/functions/mail/index.ts`, `deno.json` | Entry, as for `contact`, without permission for other sites |
| `supabase/functions/_shared/mailHandler.ts` | `send` and `status`. One e-mail at a time, at most 20 in a run. Stops when the fault is the service's |
| `supabase/functions/_shared/mailRepository.ts` | Its three calls to the database |
| `supabase/functions/_shared/textMail.ts` | The words of the seven kinds, in Swedish and English, and the time in Swedish time |
| `supabase/functions/_shared/picturesHandler.ts`, `picturesRepository.ts` | The cleaning also removes the names from `images` |
| `supabase/config.jsonc` | `verify_jwt` false for `mail` |

`mailer.ts` is used as it is.

### The tool

| File | What |
|---|---|
| `PublishPanel.tsx`, `ArchiveSection.tsx` | The questions, with what happens to the contributor's text. `not_yet` is removed |
| `ArticleEditPage.tsx` | The note about who has the text, and what is shown when the contributor has it |
| `HeldTextPage.tsx`, new | Headline, contributor and earlier decisions, and never the text |
| `ArticleListPage.tsx` | The labels |
| `Records.tsx`, `useRecordText.ts` | The two new kinds |
| `DecisionDialog.tsx`, `SubmissionPanel.tsx` | Other words before declining a text that has been public (BR5.4) |
| `MyTextsPage.tsx` | The message, and when a text was taken down |
| `WriteTextPage.tsx`, `WritingParts.tsx` | The same above the form, says that the text has been opened, and "Texten är publicerad igen" |
| `model.ts`, `contributorModel.ts`, `editorialResource.ts`, `contributorResource.ts` | New answers and one new call |
| `texts.ts` | The words in `frontend-components.md`, in both languages |

## Steps

- [ ] **Step 1: Test runner.** Run the first command in `unit-test-instructions.md` and note the result.
- [ ] **Step 2: The queue** [US4.5, US5.3: BR1.1 to BR2.9]. The table, the trigger, `mail_next` with the three limits, the results and the jobs.
- [ ] **Step 3: Taking down, cancelling and archiving** [US5.4: BR3.1 to BR3.7].
- [ ] **Step 4: Going on with the text** [US5.4: BR4.1 to BR4.8]. Saving, publishing again, submitting, the list, and what editors can no longer read.
- [ ] **Step 5: Deleting** [US5.4: BR5.1 to BR5.3], with editors' pictures and the cleaning's list.
- [ ] **Step 6: Database tests** in `supabase/tests/after_the_decision.test.sql`, run in CI.
  - Every new function as visitor, signed in without the right, contributor, another contributor, removed, former editor. Each `editorial_*` function with a text that the contributor holds.
  - The queue: which record gives which e-mail, none for the rest, no access, a new record gives up the old, a finished row has no personal fields, a failed step leaves no e-mail.
  - **That a decision asks `mail` at once:** with a made-up address, the database has noted one call to it. Without an address nothing happens and the decision counts (ID R-01).
  - The limit of 20: with sent, on their way, tried again and unanswered ones, and that an e-mail does not count itself (ID R-02).
  - **The two limits for submitted texts:** the fourth from one person is given up, and another person's is sent. The eleventh waits, and a decision is still sent. Submit, take back and delete ten times: at most 3 e-mails. After 24 hours there is room again.
  - New attempts: 50 minutes, three days, given up without `mail`, rows older than 30 days.
  - Taking down: public, time to come, time just passed, unpublished changes, no access, archived, waiting, twice, old revision.
  - Going on: an editor's save reaches the copy, a save without changes closes nothing, the first change closes and leaves the archive, publishing again, the address is kept.
  - Deleting: editor, administrator, cancelled time, once public, a rare word only in the places `security-design.md` names. The second look for each of the six places a picture can be used.
  - The guard by writing directly. The profile's time after a cancelled time. 1 000 articles in the list within a second.
  - In the files of earlier parts: the tests that said `not_yet`.
- [ ] **Step 7: The server functions** [US4.5, US5.3]. Then their tests: each kind in both languages, line breaks in a headline, no name in the subject, one at a time, when a run stops, nothing personal in the log, `status`, unknown calls, and the cleaning of two storages and of an answer without the new field.
- [ ] **Step 8: Calls from the tool.** The models and resource files, then their tests.
- [ ] **Step 9: The whole chain** in `supabase/tests/contributorWriting.integration.test.ts`, in CI: the 13 points in `cicd-pipeline.md`, and one where a person submits, takes back and deletes over and over while an editor decides about another's text, whose e-mail is sent. Also one call to the real local function: `status` answers false.
- [ ] **Step 10: The editors' pages** [US5.4: BR3.3 to BR3.5, BR4.1, BR4.7, BR4.8, BR5.1, BR5.4]. Then the tests: each question with and without access and unpublished changes, each answer, no answer, who was first, the labels, the page without the text.
- [ ] **Step 11: The contributors' pages** [US5.4: BR3.6]. Then the tests: the message until the text is opened, both kinds, the list, above the form, published meanwhile, a failed call says nothing.
- [ ] **Step 12: Browser tests** in `cypress/e2e/contributor-after.cy.ts`: take down, cancel, archive, publish again, the page without the text, the message, delete. Accessibility and 320 px in both languages. `cypress/support/editorialStub.ts` gets the new answers.
- [ ] **Step 13: Release and monitoring.** `ci.yml`: deploy `mail`, and the two checks in `cicd-pipeline.md`. `monitor.yml`: the check in `monitoring-design.md`.
- [ ] **Step 14: Instructions and records.** In `supabase/README.md`:
  - E-mails about texts: the codes, what waits, starting the job, the three limits and where the numbers stand.
  - Before the merge: look up Resend's daily and monthly number and what Fulcrum sends, and what to lower if it does not fit.
  - After the release: the test person's e-mails arrive within a few minutes, not only within the hour (ID R-01). The statements that remove the test person also remove the rows in the queue.
  - The way back: keep all five migration files. `mail` is left running, since undoing the merge does not remove it, and e-mails are still sent (ID R-04).
  - Then `code-summary.md`, `traceability.json` and `source-manifest.json`.
- [ ] **Step 15: The pages explain the limit for e-mails** [asked for by the product owner]. The two texts in "Nobody Can Use Up the Others' E-mails", in `texts.ts`, `WriteTextPage.tsx` and `InboxPage.tsx`. Then the tests: both pages show them in both languages, Inkommet also when it is empty, and the browser tests cover them for accessibility and at 320 px. Do it together with steps 10 to 12, before step 14.
- [x] **Step 16: Addresses leave the queue in time** [NFR4.18, found in Build and Test on 2026-12-31]. The job that gives up e-mails runs once an hour, so an address could stay up to an hour longer than three days. In `20261231130000_after_the_decision.sql`, which is not released, `3 days` becomes `71 hours` in the two places that have it: `editorial.mail_is_due` and `editorial.retry_mail`. In `after_the_decision.test.sql`: an e-mail just younger than 71 hours still waits, and one of 71 hours is given up, with its address gone. The tests that exist use three days and stay as they are.

## Findings and Where They Are Settled

| Finding | Step |
|---|---|
| ID R-01 (sending at once is never tested) | 6, 14 |
| ID R-02 (the limit with new and unanswered attempts) | 6 |
| ID R-03 (which file is in which storage) | 5, 7 |
| ID R-04 (the way back) | 14. This plan applies instead of "Going Back" in the two designs |
| ID R-05 (four requirements missing in a list) | 13 covers them: NFR7.88, NFR7.89, NFR7.91. Step 7 covers NFR7.92 |
| ND R-01 (deleting reset the limit) | 5, 6, 9 |
| ND R-02 (what counts) | 2, 6 |
| FD R-07 (deleting while there are changes that were not submitted) | Tested with prepared data. A person can only do it after the last part |

## What Is Not Proved Before the Release

- **Real e-mails.** No test sends one. That they arrive, and not among the junk mail, is tried by the test person.
- **What Resend allows** for each day, and how much Fulcrum sends. It is looked up before the merge.
- **The monitor's and the release's new checks** run for the first time on the live site.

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

