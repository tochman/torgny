# Code plan: writing and pictures (U4 of US-0201)

## Summary

- Builds: a contributor adds their own pictures, which nobody else can open before the text is public, sees a preview and a complete list of texts, and can delete a draft
- Touches: a fourth new migration with a closed storage for pictures, a new server function `pictures`, the address `/bilder/` in `netlify.toml`, the contributors' pages, the article page, the public part that shows pictures, `ci.yml`, `monitor.yml` and `supabase/README.md`
- Tests: about 60 new unit and page tests, 1 new database test file, about 10 new tests of the whole chain in CI, and about 7 new browser tests. Only this part's own tests are run

No new packages and no new secrets. Order: test-after, one layer at a time. Nothing is deployed: this part is pushed to the same draft pull request.

It implements US2.2 to US2.5 and the pictures in US3.1, US4.1 and US5.4. It also corrects two things from part 3: a contributor who got the wrong profile can get another, and nothing a contributor writes is sent to the AI service. "BR" is a rule in this part's `rules.md`. "FD", "NR", "ND" and "ID" are the reviews of its functional design, quality requirements, NFR design and infrastructure design, numbered in the order the findings stand. Where the documents differ, the later one applies: infrastructure design, NFR design, requirements, functional design. In the code, this part's rules are called "pictures BR…".

## Design

### Database: `supabase/migrations/20261231120000_contributor_pictures.sql`

The earlier files are not changed. Functions that change are replaced in the new one.

**Storage and tables**

| What | Why |
|---|---|
| The storage `contributor-pictures`: not open, 5 MB, JPEG and WebP | ADR-004, NFR1.39 |
| Its rules, line by line as in "The Rules for the Storage" in `infrastructure-specification.md`, with the limiting ones for visitors and for signed-in people | ND R-01, NFR3.6 |
| `editorial.picture_cleanings`: began, succeeded, number of files | NFR7.66 |
| The nightly job `pictures-clean`, 03:41 UTC | BR6.5 |

**New closed functions**

| Function | What |
|---|---|
| `editorial.pictures_in(body, lead image)` | The addresses under `/bilder/` that a version uses as pictures. The only place that knows it |
| `editorial.may_open_picture(name)` | Contributor or editor (BR2.2, BR2.3). No for a name of the wrong form, never an error |
| `editorial.may_add_picture(name)` | Own draft or returned text, terms accepted, limits (BR1.3, NFR1.40) |
| `editorial.once_public(article)` | NFR1.45 |
| `editorial.delete_text(id)` | Deletes everything about a text, in the order in `security-design.md`. Decides nothing: the caller does. U6 uses it too |

**New functions that are called from outside**

| Function | Who | Answers |
|---|---|---|
| `contributor_picture_room(p_contributor, p_id)` | Contributor | `ok`, `text_full`, `day_full`, `state_changed`, `terms_required`, `not_found` |
| `contributor_delete(p_contributor, p_id, p_revision)` | Contributor | `deleted`, `conflict`, `state_changed`, `once_public`, `not_found` |
| `public_picture(p_text, p_picture)` | The function `pictures` only | Yes or no (BR2.4) |
| `pictures_to_delete()`, `pictures_deleted(…)`, `pictures_late()` | The function `pictures` only | At most 1 000 names, or nothing if a run succeeded in the last 20 hours or began in the last hour. The result. Yes or no |

**Changed functions**

| Function | Change |
|---|---|
| `contributor_submit` | Pictures of the text that exist, and those the article already has from editors, are allowed. Problems: `image_alt_missing`, `image_not_allowed`, at the text or the main picture (BR3.1, BR3.2) |
| `contributor_texts`, `contributor_text` | `article_address`, `delete_on`, `once_public` |
| `tool_me` | `byline` for a contributor (NFR4.17) |
| The check before publication | A picture under `/bilder/` that belongs to another text is a problem, `image_belongs_elsewhere` (BR2.6) |
| `editorial_save_contributor` | A portrait under `/bilder/` is refused |
| `editorial.refuse_contributor_change` | Lets the one allowed deletion through (NFR1.46) |
| `commons_caller` | Gives an article only when it is Torgny's own (BR7.1) |
| `editorial_access` | Whether the person's profile can be exchanged (BR7.2) |

### Server function: `pictures`

| File | What |
|---|---|
| `supabase/functions/pictures/index.ts`, `deno.json` | Entry, as for `access` |
| `supabase/functions/_shared/picturesHandler.ts` | `GET /{text}/{picture}`, `clean` and `late`, with the headers in `infrastructure-specification.md` |
| `supabase/functions/_shared/picturesRepository.ts` | Its calls to the database and the storage |
| `supabase/config.jsonc` | `verify_jwt` false for it |

### The site

| File | What |
|---|---|
| `netlify.toml` | `/bilder/*` to the function, with status 200, before the rule for the page. With the region that link previews already use |
| `src/preview/edge.ts` | Leaves out `/bilder/*` |
| `src/preview/linkPreview.ts` | A picture under `/bilder/` is linked to directly, without size and kind (NFR2.9) |
| `src/components/pictureAddress.ts`, new | A context whose default gives the same address back |
| `src/components/TreatedImage.tsx` | Asks it which file to show. Shape, colour and remembered style follow the stored address (ND R-03) |
| `src/components/ArticleView.tsx` | A writer without an address is shown as plain text (NFR7.61) |

### The tool

| File | What |
|---|---|
| `PrivatePictures.tsx`, new | Gives the context above local copies for `/bilder/`, fetched once with the sign-in and released with the page. "Bilden kunde inte hämtas." |
| `ImageUpload.tsx` | Is told where to store. Shows a private picture. Words for each refusal |
| `BodyField.tsx` | "Bild" for contributors, without Wikimedia Commons |
| `WriteTextPage.tsx`, `WritingParts.tsx` | Main picture, preview, delete, once public. Saves a new text before its first picture (BR1.4) |
| `DeleteTextDialog.tsx`, new | The question |
| `ArticlePreview.tsx` | Can be given a writer by name only |
| `MyTextsPage.tsx` | Language, day of deletion, time, link to the site, and the message after a deletion |
| `ArticleEditPage.tsx`, `VersionsDialog.tsx` | Contributors' pictures are shown |
| `publishCheck.ts` | A picture that belongs to another text |
| `ProfileDialog.tsx`, `ContributorDialog.tsx`, `AccessSection.tsx` | "Fel profil? Välj en annan" |
| `contributorModel.ts`, `model.ts`, `contributorResource.ts`, `accessResource.ts`, `editorialResource.ts` | New calls and answers |
| `texts.ts` | The words in `frontend-components.md` and the two for the limits, in both languages |

## Steps

- [x] **Step 1: Test runner.** Run the first command in `unit-test-instructions.md` and note the result.
- [x] **Step 2: Storage, rules and who may open** [US2.3, US4.1, US5.4: BR1.3, BR2.1 to BR2.5].
- [x] **Step 3: Submitting and publishing with pictures** [US3.1: BR2.6, BR3.1 to BR3.3].
- [x] **Step 4: Deleting, the list and the cleaning** [US2.2, US2.5: BR4.1 to BR4.4, BR6.1 to BR6.5].
- [x] **Step 5: Corrections to part 3** [BR7.1, BR7.2], and `byline` in `tool_me` [US2.4].
- [x] **Step 6: Database tests** in `supabase/tests/contributor_pictures.test.sql`, run in CI.
  - Every new function as visitor, signed in without the right, contributor, another contributor, removed, former editor.
  - Who may open: each row in "Who can open a picture that the text uses", for used, removed and never used pictures, and in a kept version.
  - Adding: each state, wrong name, both limits, also after a draft is deleted. Replacing, moving and deleting as the owner.
  - The limiting rules: a wide rule is added, as visitor and signed in, in this storage and in another.
  - Submitting: no description, another text's picture, another site, a file that is not there, one from an editor.
  - Once public: published, set time to come, set time passed without anybody opening it, first time filled in.
  - Deleting: each state, old revision, twice, a rare word in no table, a step that fails, the guard by writing directly.
  - The cleaning: used, not used, young, old, text gone, only in a kept version, only as a link, a run last hour, late before the first success.
  - `commons_caller` for a waiting and an accepted text. The profile that can and cannot be exchanged.
  - 200 texts within a second. In the files of earlier parts: the tests that said that pictures and deletion are refused.
- [x] **Step 7: The server function** [US2.3]. Then its tests: shown, every refusal alike, headers, a file that is a web page, faults, `clean`, `late`, nothing about the picture in the log.
- [x] **Step 8: The site** [US2.3, US5.1]. Then the tests: the same address by default, another file with the same shape, no address for the writer, link previews, the address left out. Also the contributor's name, label and language in lists and on the article page (AC5.1.1, AC5.1.2, from part 3's review).
- [x] **Step 9: Calls from the tool.** The models and resource files, then their tests.
- [x] **Step 10: The whole chain** in `supabase/tests/contributorWriting.integration.test.ts`, in CI: the nine points in `cicd-pipeline.md`. Also one call to the real local function without a key: 404 with `X-Torgny-Pictures: none` (ID R-03).
- [x] **Step 11: Pictures in the tool** [US2.3, US4.1]. Then the tests: each refusal keeps what was there, a new text is saved first, no answer, a picture that cannot be fetched, both previews, released with the page.
- [x] **Step 12: Preview, list and deleting** [US2.2, US2.4, US2.5]. Then the tests: unsaved changes are shown, no new address, each state in the list, the question answered with no and yes, each answer, no answer.
- [x] **Step 13: Profiles** [BR7.2]. Then the tests: another profile before a text is accepted, and not after.
- [x] **Step 14: Browser tests** in `cypress/e2e/contributor-pictures.cy.ts`: main picture, picture in the text, refused file, preview, submit without a description, list, delete. Accessibility and 320 px in both languages. `cypress/support/editorialStub.ts` gets the new answers.
- [x] **Step 15: Release and monitoring.**
  - `ci.yml`: deploy `pictures`, the checks in `cicd-pipeline.md`, and the check of the newest article's preview picture also accepts WebP when it comes from `/bilder/` (ID R-01).
  - `monitor.yml`: the two checks in `monitoring-design.md`.
  - `scripts/articles-stub-server.ts` and the local setup for Lighthouse: a real picture at the test article's `/bilder/` address (ID R-02). Lighthouse itself is run in Build and Test.
- [x] **Step 16: Instructions and records.** In `supabase/README.md`: the lines for faults, starting the cleaning, what is tried after the release, that going back keeps all four migration files, and that room in the shared storage is looked up before the release. Then `code-summary.md`, `traceability.json` and `source-manifest.json`.

## Findings and Where They Are Settled

| Finding | Step |
|---|---|
| ID R-01 (WebP after a release) | 15 |
| ID R-02 (Lighthouse without a picture) | 15 |
| ID R-03 (the real function in CI) | 10 |
| ID R-04 (the list of requirements for the monitor, and `monitor.yml`) | 15 |
| ND R-01 (whom the limiting rules apply to) | 2, 6 |
| ND R-02 (headers) | 7, 8 |
| ND R-03 (shape and colour) | 8 |
| ND R-04 (starting the cleaning again and again) | 4, 6 |
| Part 3's code review: the wrong profile | 5, 13 |
| Part 3's code review: the AI service | 5, 6 |
| Part 3's code review: few tests of name, label and language | 8 |

## What Is Not Proved Before the Release

- **Saved copies at Netlify.** That a picture is saved near the readers for 2 minutes, and that the headers get through, can only be seen on the live site.
- **Fulcrum's rules for the storage.** The limiting rules are tested against a made-up wide rule, not against Fulcrum's own.
- **Room in the shared storage** is looked up before the release.
- **What was open before:** Fulcrum's access rules, the live settings and the e-mail limit.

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
