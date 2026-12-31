# Code plan: leaving and personal data (U6 of US-0201)

## Summary

- **What is new now: one correction, Step 18.** The policy's point about declined texts says that it is only about texts that have never been published. Everything else below is already built, reviewed and tested
- Builds: removing a contributor's access and giving it back, deletion every night of what is too old, permanent deletion of texts that have been public, the new privacy policy, and steps for requests about personal data
- Touches: a sixth new migration, the server function `access`, the list of contributors, the article page, Mina texter, the privacy policy, `ci.yml`, `monitor.yml` and `supabase/README.md`
- Tests: about 60 new unit and page tests, 1 new database test file, 14 new tests of the whole chain in CI, and about 9 new browser tests. Only this part's own tests are run

No new packages and no new secrets. Order: test-after, one layer at a time. Nothing is deployed: this part is pushed to the same draft pull request.

It implements US6.1, US6.2, US6.3 and US6.4, and FR11 and FR12. "BR" is a rule in this part's `rules.md`. "FD", "NR", "ND" and "ID" are the reviews of its functional design, quality requirements, NFR design and infrastructure design, numbered in the order the findings stand. Where the documents differ, the later one applies: this plan, infrastructure design, NFR design, requirements, functional design. In the code, this part's rules are called "leaving BR…".

## Settled Here

| Finding | What applies |
|---|---|
| ID R-01: the night cannot take back a waiting text, since every record must have a person | `review_records.actor` may be empty for `access_removed`, and only for that kind. Pages then say "Tillgången togs bort [tid], eftersom inbjudan inte användes" without a name. Tested: invited again, one waiting text, 12 months pass, the night runs |
| ID R-02: Fulcrum's tables are not compared with the live ones | A step for a person before the merge: a question that only reads the names of tables and columns, and what links to accounts, and what the answer should be. It stands in `supabase/README.md`, also for later changes in Fulcrum |
| ID R-03: going back brings back the old policy | The way back keeps the new policy and the terms, as it keeps the six migration files |
| ID R-04: the monitor cannot see which version of the policy is live | The monitor looks only at whether the page is there. A person looks at the version once, after the release |

## Design

### Database: `supabase/migrations/20261231140000_leaving.sql`

The earlier files are not changed. Functions that change are replaced in the new one.

**Tables, columns and jobs**

| What | Why |
|---|---|
| `editorial.contributors.erased_at`. `name`, `email` and `message_language` may be empty, but only when it is set | BR3.5, NFR4.23 |
| `editorial.contributors.account_done_at` | NFR7.100, ND R-04 |
| `editorial.review_records`: the kind `access_removed`, and `actor` may be empty for it | BR1.4, ID R-01 |
| `editorial.outgoing_mail.unanswered_at` | BR6.2, NFR9.11 |
| `editorial.cleaning_runs`: `id`, `step`, `began_at`, `succeeded_at`, `deleted` | `entities.md`, NFR7.118 |
| The jobs `texts-clean` 02:41, `people-clean` 02:51 and `accounts-clean` 03:01 UTC | BR3.10 |

**New closed functions and procedures**

| Name | What |
|---|---|
| `editorial.text_fate(text, at)` | Nothing, delete, or give to the editors, at a given time. The question, the night and the monitor all use it, so they cannot disagree |
| `editorial.remove_access(person, editor, at)` | The removal. Used by the button and by the night. Locks in the order in `functional-spec.md`, takes back waiting texts, stops links, gives up e-mails |
| `editorial.clean_text(id)`, `editorial.erase_person(id)` | One text or one person. Locks, looks again, then does it or nothing |
| `editorial.clean_texts()`, `editorial.clean_people()` | Procedures that save after each one. No search path and no owner's rights, and nobody else may run them (ND R-08) |
| `editorial.account_use(account)` | `delete`, `keep` or `uncertain`. The only place that reads Fulcrum's tables. Anything missing there means `uncertain` (ND R-05) |

**New functions that are called from outside**

| Function | Who | Answers |
|---|---|---|
| `editorial_removal_preview(p_contributor)` | Editor | The numbers and days in BR1.2, and whether the terms have been accepted |
| `editorial_remove_access(p_contributor)` | Editor | `removed`, `state_changed`, `not_found` |
| `editorial_restore_access(p_contributor)` | Editor | `active`, `must_be_invited`, `is_editor`, `state_changed`, `not_found` |
| `editorial_declined_text(p_id)` | Editor | The text as it was declined, only if it is in the list of articles |
| `access_accounts_to_delete()`, `access_account_check(p_contributor)`, `access_account_done(p_contributor)` | The function `access` only | The accounts, at most 20. `delete`, `keep` or `uncertain`. Nothing |
| `access_status()` | The function `access` only | Late, and uncertain account |

**Changed functions**

| Function | Change |
|---|---|
| `access_sent` | Takes the lock that counts these e-mails before it changes any link (BR6.1) |
| `access_invite`, `editorial_access` | An address of a removed person: the day, whether the terms were accepted, and whether unpublished texts remain. Erased people are left out |
| `contributor_accept_terms` | "Made for Torgny" is judged from any id that Torgny has written on the account (ND R-04) |
| `editorial_connect_profile`, `connect_profile` | A profile that only an erased person has is free, and moves in one step |
| `editorial.set_visible_from` | Worked out from every article that has the profile as byline (ND R-07) |
| `editorial.refuse_contributor_change` | The byline question in `security-design.md`, and the deletions in the table "What the guard lets be deleted" (ND R-02) |
| `editorial.may_be_deleted`, `editorial_delete` | A contributor's text that has been public need not be archived. The page also sends who had the text (BR4.1, BR4.2) |
| `editorial.contributor_state`, `editorial.article_json`, `editorial_list` | `left` and `editors_from`, and whether the text can be deleted for good |
| `editorial.may_open_picture` | Pictures in a declined text that was once accepted (NFR1.60) |
| `mail_next`, `editorial.mail_counts` | An attempt without an answer counts for 24 hours, whatever a later one answers |

### Server function

`accessHandler.ts` and `accessRepository.ts` get `status` and `clean`. `clean` answers first and then takes one account at a time: asks once more, deletes it through the sign-in service, and tells the database. "Not found" counts as deleted. One that fails does not stop the others. The log has ids and codes only.

### The tool

| File | What |
|---|---|
| `AccessSection.tsx`, `InviteDialog.tsx` | The two buttons, the days, and the button in the answer for a removed person |
| `RemoveAccessDialog.tsx`, new | The question for an active person and for an invited one |
| `DeleteForGood.tsx`, new, out of `ArchiveSection.tsx` | The question and the button that four pages share |
| `DeclinedTextPage.tsx`, new | A declined text, to read |
| `HeldTextPage.tsx`, `ArticleEditPage.tsx`, `SubmissionPanel.tsx`, `ArticleListPage.tsx` | The wording and the label for `left`, and deletion for good |
| `Records.tsx`, `useRecordText.ts`, `MyTextsPage.tsx` | The new kind of record, with and without a name |
| `ContributorPages.tsx`, `WriteTextPage.tsx` | Any answer "no access" leads to the page that says so, with the texts gone |
| `model.ts`, `contributorModel.ts`, `editorialResource.ts`, `texts.ts` | The calls and the words in `frontend-components.md`, in both languages |

### The privacy policy: `src/domain/privacyPolicy.ts`

Version 3, `PRIVACY_APPROVED = false` until the product owner has approved it, and the page loaded when it is opened. **These are the words to approve.** Sections that are not named here stay as they are.

**Det som sparas i din webbläsare** gets one more point: "Din inloggning, om du skriver för Torgny eller arbetar i redaktionen, tills du loggar ut."

**När du skriver till oss** begins: "Det här gäller mejl och kontaktformuläret."

**När du skriver för Torgny**

- En redaktör bjuder in dig och skriver in ditt namn, din mejladress, språket för mejlen och din profil. Utan namn och mejladress kan du inte skriva för Torgny.
- Du får ett konto med din mejladress och ett lösenord. Tjänsten Fulcrum använder samma inloggning, så har du redan ett konto där är det samma konto.
- Vi sparar dina texter och bilder, när du skickade in dem, redaktörernas beslut och kommentarer, och vilka villkor du har godkänt och när. Redaktörerna ser inte ett utkast förrän du skickar in det.
- Vi mejlar dig inbjudan, länkar för lösenord och besked om dina texter. När du skickar in en text får Torgnys brevlåda ett mejl med ditt namn och textens rubrik.
- När din första text publiceras visar vi ditt namn och en profil som presenterar dig. En bild av dig är frivillig.
- Vi kan använda AI-tjänsten Anthropic … (today's words)
- Rättslig grund: avtalet med dig, alltså villkoren för skribenter. Innan du har godkänt dem, och för att spara besluten om dina texter, är grunden vårt berättigade intresse av att ge ut magasinet.

**Så länge sparar vi det du skriver** (new section)

- Utkast och texter som du har fått tillbaka: tills du tar bort dem, eller 30 dagar efter att din tillgång har tagits bort.
- Texter som vi har tackat nej till och som aldrig har varit publicerade: 12 månader efter beslutet, eller 30 dagar efter att din tillgång har tagits bort om det är tidigare. Hade vi först godkänt texten gäller alltid 12 månader. (Steps 17 and 18)
- Andra texter som har godkänts, och alla som har varit publicerade, tas inte bort av sig själva. (Step 17) De finns kvar tills en administratör tar bort dem. Ändringar som du inte har skickat in tas bort 30 dagar efter att din tillgång har tagits bort.
- Bilder: högst två dygn efter att texten har tagits bort eller bilden inte längre används.
- Namn, mejladress, beslut och kommentarer: 12 månader efter att din tillgång har tagits bort. Kontot tas bort samtidigt, om det gjordes för Torgny och inte används till något annat.
- En inbjudan som inte används: 12 månader efter att den senast skickades. Har du skrivit för Torgny tidigare kan det ta 12 månader till.
- Uppgifter om en länk för att logga in: 30 dagar efter att den slutade gälla. Den senaste inbjudan sparas lika länge som ditt namn.
- Mejl om dina texter: din mejladress sparas i högst tre dagar i kön för utskick, och Resend sparar mejlet i upp till 30 dagar. Mejlen i Torgnys brevlåda tar vi bort senast efter 12 månader.
- Publicerade texter finns kvar med ditt namn och din profil. Uppgiften om vilka villkor du har godkänt finns också kvar, men efter 12 månader utan namn och mejladress.
- Det som har tagits bort kan finnas i säkerhetskopior hos Supabase i upp till 7 dagar.

**Vilka får uppgifterna?** The first sentence becomes: "Våra leverantörer: Netlify (webbplatsen), Supabase (databasen, kontona och bilderna, som finns i Stockholm), Resend (skickar meddelanden från kontaktformuläret, inbjudningar, länkar för lösenord och besked om texter), one.com (mejlen) och Anthropic (AI-hjälp till redaktionen)." The rest stays.

**Dina rättigheter** gets, after the first sentence: "Skriver du för Torgny kan du också få ut det du har lämnat till oss i en fil."

The English version says the same, sentence by sentence. The rest of the wording follows what articles 13, 14 and 20 of the data protection regulation ask for: purposes, legal basis, recipients, transfers, times, rights, what is needed and where data comes from.

A test reads the times in the migration and in the policy and compares them.

## Steps

- [ ] **Step 1: Test runner.** Run the first command in `unit-test-instructions.md` and note the result.
- [ ] **Step 2: Removing and giving back** [US6.1: BR1.1 to BR2.6]. Columns, `text_fate`, `remove_access`, the preview, both functions, the list and the invitation.
- [ ] **Step 3: What is deleted at night** [US6.2: BR3.1 to BR3.11]. The functions for one, the procedures, the jobs, `account_use`, the table of runs, and the answers for `access`.
- [ ] **Step 4: Bylines, and deleting for good** [US6.2: BR3.7, BR4.1 to BR4.4]. The guard, the profile that moves, declined texts and their pictures.
- [ ] **Step 5: Two faults in earlier parts** [BR6.1, BR6.2]. The newest link for a password, and unanswered e-mails.
- [ ] **Step 6: Database tests** in `supabase/tests/leaving.test.sql`, run in CI.
  - Every new function as visitor, signed in without the right, contributor, another contributor, removed, former editor, and an editor who is not an administrator. The procedures are refused for all of them.
  - The table "A text when its writer loses access" line by line, one minute before and after each time. The question gives the same numbers as the night.
  - Given back, no invitation sent, and the night runs: nothing is deleted (ND R-01). An editor removes an old invitation: 30 days begin then (ND R-03).
  - The guard: every allowed deletion, and a refusal for every other state, also by writing directly (ND R-02).
  - The byline after the profile has moved: save, publish, correct, take down, publish again. A hidden and a scheduled profile that move (ND R-07).
  - Erasing: a rare word in the name, the address, a comment and a headline is in no table. An erased row with a name is refused.
  - Accounts: tables that look like Fulcrum's, with a row in each, none, a column missing and no schema. An editor's, a former editor's, another person's, an earlier person's id (ND R-04).
  - Late and uncertain. An unanswered e-mail counts for 24 hours.
- [ ] **Step 7: `access`** [US6.2: BR3.8, BR3.11]. Then its tests: both answers, the order, not found, one that fails, a changed answer the second time, no more than 20, nothing personal in the log, unknown calls.
- [ ] **Step 8: Calls from the tool.** The models and `editorialResource.ts`, then their tests.
- [ ] **Step 9: The whole chain** in `supabase/tests/contributorWriting.integration.test.ts`, in CI: the 14 points in `cicd-pipeline.md`, and an unused new invitation with a waiting text (ID R-01). Times are moved in the rows.
- [ ] **Step 10: The list of contributors** [US6.1: BR1.2, BR2.1 to BR2.6]. Then the tests: each line in the question, no numbers, each answer, no answer, giving back in both places, focus after a removal.
- [ ] **Step 11: The article page and the list** [US6.2: BR4.1 to BR4.4]. Then the tests: each row in the table under W6 in `functional-spec.md`, as editor and as administrator, a conflict, and today's tests of the archive section, which still pass.
- [ ] **Step 12: The contributors' pages** [US6.1: BR1.3]. Then the tests: "no access" while reading, saving, submitting and adding a picture takes the text off the screen. The row after the access was given back.
- [ ] **Step 13: The policy** [US6.3: BR5.1 to BR5.4]. Then the tests: the times, both languages have the same parts, no "om du vill, en presentation", and the public pages do not load the text. The comment about a lawyer in `contributorTerms.ts` is corrected.
- [ ] **Step 14: Browser tests** in `cypress/e2e/contributor-leaving.cy.ts` and `privacy.cy.ts`: remove, give back, a known address, a declined text, delete for good, "no access" while writing, and the policy. Accessibility and 320 px in both languages.
- [ ] **Step 15: Release and monitoring.** `ci.yml`: the check that the policy is approved, beside the one for the terms, `status` from `access`, and that the functions which delete are refused without the server's key. `monitor.yml`: late, and uncertain account.
- [ ] **Step 16: Instructions and records** [US6.4: BR5.5 to BR5.7]. In `supabase/README.md`:
  - People who leave: what happens when, each alert, stopping and starting the nights, an uncertain account, the question about Fulcrum's tables (ID R-02).
  - A request about personal data: who is asking, find, hand over, correct, delete early, what is never touched, a published text, and the mailbox. With the questions to the database written out.
  - Before the merge: approve both texts and set their day, compare Fulcrum's tables, Resend's numbers, the room in the storage, and how many days of backups Supabase keeps.
  - After the release: the missing trial steps in `cicd-pipeline.md`, and look at the version of the policy.
  - Every month: delete e-mails about texts that are older than 11 months from Torgny's mailbox, so that none is there for more than 12 months, as the policy says.
  - The way back: keep all six migration files, the new policy and the terms (ID R-03).
  - Then `code-summary.md`, `traceability.json` and `source-manifest.json`.
- [ ] **Step 17: The policy on texts that were accepted and then declined** [NFR4.31, found in Build and Test on 2026-12-31]. Two points in `src/domain/privacyPolicy.ts`, in both languages. The version stays 3, since it has never been published, and `PRIVACY_APPROVED` stays `false`. What the database does is not changed.

  | Now | Becomes |
  |---|---|
  | Texter som vi har tackat nej till: 12 månader efter beslutet, eller 30 dagar efter att din tillgång har tagits bort om det är tidigare. | The same, and then: **Hade vi först godkänt texten, men aldrig publicerat den, gäller alltid 12 månader.** |
  | Texter som har godkänts eller varit publicerade tas inte bort av sig själva. | **Andra texter som har godkänts, och alla som har varit publicerade, tas inte bort av sig själva.** The rest of the point is the same |
  | Texts that we have declined: 12 months after the decision, or 30 days after your access has been removed if that is earlier. | The same, and then: **If we had first accepted the text but never published it, it is always 12 months.** |
  | Texts that have been accepted or published are not deleted automatically. | **Other texts that have been accepted, and all that have been published, are not deleted automatically.** The rest of the point is the same |

  Then the tests in `src/pages/PrivacyPage.test.tsx`: the new words, and that the time in the new sentence is the one that the database uses.
- [x] **Step 18: The policy on declined texts that have been published** [review finding R-06, asked for by the product owner on 2026-12-31]. A text that has been published is never deleted by itself, also when it is declined later. One point in `src/domain/privacyPolicy.ts` changes, in both languages. The version stays 3 and `PRIVACY_APPROVED` stays `false`. What the database does is not changed.

  | Language | The whole point becomes |
  |---|---|
  | Swedish | Texter som vi har tackat nej till och som aldrig har varit publicerade: 12 månader efter beslutet, eller 30 dagar efter att din tillgång har tagits bort om det är tidigare. Hade vi först godkänt texten gäller alltid 12 månader. |
  | English | Texts that we have declined and that have never been published: 12 months after the decision, or 30 days after your access has been removed if that is earlier. If we had first accepted the text, it is always 12 months. |

  Then the tests in `src/pages/PrivacyPage.test.tsx`: the new words, and that the point is limited to texts that have never been published and has the time that the database uses. "Known Limits" in `code-summary.md` is corrected about the e-mail queue (R-03).

## What Is Not Proved Before the Release

- **Fulcrum's real tables.** CI has copies. A person compares the names before the merge. If they are wrong later, no account is deleted and the monitor says so.
- **The first real deletion** comes at the earliest 30 days after the first removal. The question in the instructions shows beforehand what the night would delete.
- **The mailbox at one.com** is cleaned by hand every month. Nothing reminds you.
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
