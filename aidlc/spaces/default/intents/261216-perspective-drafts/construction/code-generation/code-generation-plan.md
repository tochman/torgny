# Code generation plan: perspective drafts written from external analyses

## Summary

- Builds: a page with Torgny's editorial line, a button in the editor tool that has Claude write a "Ledare" from a selected analysis, the checks and budget around it, and what readers see on such a piece
- Touches: one new migration, one new function `write-draft`, `supabase/functions/_shared/`, the tool in `src/editorial/`, the article and About pages, the release and monitoring workflows, and the story documents
- Tests: about 45 new unit tests, one new database test file, and additions to the Cypress tests
- Adds: nothing that the requirements do not ask for

## Design choices

- **The writer is a function of its own, `write-draft`.** The tool calls it with the editor's sign-in. It answers at once and writes in the background. Supabase lets a function on the plan in use (Pro) run for 400 seconds. *Alternative rejected:* letting the database start it, as for the hourly read, which needs one more key and address without giving anything here.
- **The function checks the sign-in itself**, by asking Supabase Auth who the caller is, and the database then checks that the person is an editor right now. The platform's own check is turned off for it, as for `feed`, because it does not handle the newer kind of sign-in keys reliably.
- **The AI call uses Anthropic's own library** (`@anthropic-ai/sdk`) with `claude-opus-5-5`. The answer must follow a fixed JSON form. Tests run the real library against a fake network, so no test reaches the AI service (NFR8).
- **No other model takes over if Claude declines.** Anthropic offers that, but the requirements name Claude Opus 5.5, and it would double the highest possible cost. A refusal is shown as a failure.
- **The writer does not receive the source's own text**, only its title, dates, findings, evidence, open questions and documents. It can then not rewrite it with a slant (FR3.1).
- **Pointers are short labels.** Torgny numbers documents (`D1`) and findings (`F1`) in what it sends. The writer points to the labels, and Torgny translates them to the id and address that the source gave. An unknown label, or none, marks the claim (FR3.3, FR3.4).
- **The highest possible cost is counted from the size in bytes**: a token is never shorter than a byte. That plus the limit on the answer gives a ceiling of about 0.60 US dollars for today's analyses. It is booked when the draft starts and replaced by the true cost when that is known. If the answer is lost, the booked cost stays, so the budget can never be passed unseen (FR7.1, FR7.3).
- **The editorial line is one file in the code**, read by both the page and the writer, with a version number and a date of approval. Until the date is filled in, the page does not exist for readers, nothing links to it, and the writer refuses to start (FR1.1, FR1.5).
- **The AI mark comes from the record of the attempt**, which no editor can change, and is copied to what readers see at publication (FR4.3, FR5.3).

### How some cases behave

- **A piece that has not been public cannot be scheduled.** It would become public by time alone, also if the analysis was withdrawn in between (FR4.6). External analyses work the same way today.
- **The format "Ledare" and the label "Redaktionellt" are locked** on a piece that the job wrote, since the text before it says that it is Torgny's opinion. Its link to the analysis it was written from cannot be removed. Everything else can be changed.
- **The editor who asked stands as the one who created the article.** The AI mark stands beside the name.
- **A draft that comes back after it has been given up** (8 minutes) is not saved as an article, but its cost is recorded.
- **An analysis that is withdrawn or changed while the draft is written** still gives an article, which is flagged from the start.
- **If the source goes back to the version that the piece was written from**, the flag disappears.
- **Sections are left empty**, as for external analyses. The editor must choose one before publishing.

## The editorial line, for approval

This is the proposal. It is not shown to readers or used by the writer until the product owner has approved it.

### Svenska

**Torgnys redaktionella linje**

Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Här står vad vi tror på, hur vi ser på riksdagens partier och vilka regler som gäller när vi skriver ledare.

*Vad vi tror på*

- Individens frihet. Varje människa ska kunna forma sitt eget liv. Frihet kräver också reella möjligheter, som utbildning, trygghet och en väg tillbaka för den som har haft det svårt.
- En stark demokrati. Rättsstaten, fria medier, oberoende domstolar och minoriteters rättigheter ska skyddas, också när det är obekvämt för den som har makten.
- Ett öppet Europa. Vi tror på samarbete över gränserna, på fri rörlighet och på ett EU som kan handla gemensamt.

*Hur vi ser på partierna*

Vi har en hållning till varje parti i riksdagen. Den utgår från vår socialliberala syn, och vi redovisar den öppet så att du kan väga in den när du läser.

- Sverigedemokraterna: mycket negativ
- Centerpartiet: negativ
- Liberalerna: negativ
- Socialdemokraterna: neutral med dragning åt det negativa
- Moderaterna: neutral med dragning åt det negativa
- Kristdemokraterna: neutral med dragning åt det negativa
- Vänsterpartiet: neutral
- Miljöpartiet: neutral

*Vad hållningen får påverka*

Hållningen får påverka tonen, vad vi lyfter fram och hur vi bedömer ett förslag. Vi bedömer alltid det som ett parti gör eller föreslår. Ett förslag som vi tycker är bra får beröm, vilket parti det än kommer från.

*Vad hållningen aldrig ändrar*

- Fakta. De är desamma vilket parti de än gäller, och vi utelämnar inte fakta som talar emot oss.
- Rättvis behandling. Vi återger motpartens starkaste argument så att motparten själv skulle känna igen det, innan vi svarar på det.
- Respekten för människor. Vi kritiserar politik, inte personer, och förlöjligar ingen.

*Så skriver vi ledare*

Våra ledare är Torgnys åsikt. En del av dem är skrivna med hjälp av AI, utifrån politisk analys från andra källor. AI får då läsa hela den här texten. En redaktör på Torgny läser, ändrar vid behov och bestämmer om ledaren ska publiceras. Det står alltid i ledaren när den är skriven med hjälp av AI, och vilken analys den bygger på.

### English

**Torgny's editorial line**

Torgny is a social-liberal online magazine about politics, ideas and Europe. This page says what we believe in, how we see the parties in the Swedish parliament, the Riksdag, and which rules apply when we write editorials.

*What we believe in*

- Individual freedom. Everyone should be able to shape their own life. Freedom also takes real opportunities, such as education, security and a way back for those who have had a hard time.
- A strong democracy. The rule of law, free media, independent courts and the rights of minorities must be protected, also when that is inconvenient for those in power.
- An open Europe. We believe in cooperation across borders, in free movement and in an EU that can act together.

*How we see the parties*

We have an attitude to each party in the Riksdag. It comes from our social-liberal outlook, and we state it openly so that you can take it into account when you read.

- Sweden Democrats (Sverigedemokraterna): very negative
- Centre Party (Centerpartiet): negative
- Liberals (Liberalerna): negative
- Social Democrats (Socialdemokraterna): neutral, leaning negative
- Moderates (Moderaterna): neutral, leaning negative
- Christian Democrats (Kristdemokraterna): neutral, leaning negative
- Left Party (Vänsterpartiet): neutral
- Green Party (Miljöpartiet): neutral

*What the attitude may influence*

The attitude may influence our tone, what we emphasise and how we judge a proposal. We always judge what a party does or proposes. A proposal that we think is good gets praise, whichever party it comes from.

*What the attitude never changes*

- Facts. They are the same whichever party they concern, and we do not leave out facts that speak against us.
- Fair treatment. We present the other side's strongest argument so that they would recognise it themselves, before we answer it.
- Respect for people. We criticise politics, not persons, and ridicule no one.

*How we write editorials*

Our editorials are Torgny's opinion. Some of them are written with the help of AI, from political analysis by other sources. The AI then reads the whole of this text. An editor at Torgny reads the editorial, changes it where needed and decides whether to publish it. An editorial always says when it is written with the help of AI, and which analysis it builds on.

## Steps

### Start

- [x] **Step 1: Check the test runner and add the library.** Run the first command in `unit-test-instructions.md` on the unchanged code. Add `@anthropic-ai/sdk` as a development dependency in `package.json` and `package-lock.json`, for types and tests only. The site never imports it (NFR3, NFR6).

### Database

- [x] **Step 2: Add the tables** in `supabase/migrations/20261219090000_perspective_drafts.sql`, in the schema `editorial`, with row security on, no policies and no access for any role (NFR1).
  - `editorial.draft_runs`, one row for each attempt:
    - `id`; `analysis_id` and `version` (together a reference to `analysis_versions`, FR1.5, FR4.2); `language` (FR2.3); `line_version` (FR1.5)
    - `status`: `waiting`, `writing`, `finished`, `failed` (FR2.5); `failure` and `failure_detail` (FR2.5, NFR2)
    - `requested_by`, `requested_at`, `started_at`, `finished_at` (FR2.5, FR2.7)
    - `model`, `input_tokens`, `output_tokens`, `cost_usd`, `max_cost_usd` (FR7.1, FR7.3)
    - `claims` (FR3.5); `article_id` (FR2.5, FR4.1, FR4.3)
    - `reviewed_version`, `reviewed_by`, `reviewed_at` (FR6.2)
    - A unique index allows one waiting or writing attempt for each analysis and language (FR2.6), and one attempt for each article.
  - `editorial.draft_budget`: one row with `usd_per_month`, 10 from the start (FR7.2). The migration's comment says how to change it in Supabase's SQL editor.
- [x] **Step 3: Add the functions for the job**, in `public`, `security definer`, with an empty `search_path`, run only by `service_role` (NFR1). The first two get the id of the person who asked and check that it is an editor right now.

  | Function | Does |
  |---|---|
  | `draft_material(p_editor, p_analysis, p_version, p_language)` | Returns the analysis, or why a draft is not possible: `refused`, `not_found`, `new_version`, `withdrawn`, `not_selected`, `no_evidence` (FR2.1, FR3.2) |
  | `draft_start(p_editor, p_analysis, p_version, p_language, p_line_version, p_model, p_max_cost)` | One at a time: gives up attempts older than 8 minutes (FR2.7), makes the same checks again, and refuses with `running` (FR2.6) or `budget` (FR7.3). Otherwise adds the row and returns its id |
  | `draft_writing(p_run)` | Says that the writing has begun |
  | `draft_finish(p_run, p_slug, p_headline, p_standfirst, p_body, p_claims, p_model, p_input, p_output, p_cost)` | Creates the article, links it and finishes the attempt, all or nothing (FR4.1, FR4.2). An attempt that is already finished or given up gets no new article (FR2.6, FR2.7, FR4.4) |
  | `draft_fail(p_run, p_failure, p_detail, p_model, p_input, p_output, p_cost)` | Records a failure. Without a known cost, the booked one stays |
- [x] **Step 4: Add two functions for the tool**, protected as the existing ones, run only by `authenticated`.
  - `editorial_drafts(p_analysis)`: the latest attempt for each language with its state, failure and article, this month's cost and the budget (FR2.5, FR7.4). An attempt older than 8 minutes is shown as failed without waiting for anything to clean up. Months follow Swedish time (FR7.2).
  - `editorial_review_draft(p_article, p_version)`: marks the newest version as reviewed, also as a handled withdrawal (FR6.2). Outcomes: `done`, `not_found`, `new_version`.
- [x] **Step 5: Extend the existing functions** by `create or replace` from their latest version. Everything not named here stays as it is.
  - `provenance`: a piece that the job wrote gets `"ai": {"line_version"}`, and its own analysis stands in `built_on` with the version it was written from (FR4.2, FR5.1).
  - `article_json`: add `draft` (analysis, `written_from`, `newest_version`, `flagged`, claims, number of marked claims, model, line version), null for other articles (FR3.5, FR4.3, FR6.2).
  - `editorial_list`: add `written_with_ai`, and count the new flag in `flagged` (FR4.3, FR6.1). `analysis_page`: count it in `flagged` for its articles.
  - `article_analyses_json`: for the analysis that the piece was written from, `flagged` follows the new rule. Other links stay as today (FR6.4).
  - `publish_problems`: field `analysis`, reason `withdrawn`, for a piece that has never been public (FR4.6).
  - `editorial_publish`: refuse scheduling such a piece before its first publication (`no_schedule`).
  - `editorial_save`: refuse another format or label on a piece that the job wrote, with the existing outcome `origin_protected`.
  - `editorial_link_analysis`: refuse removing the link to the analysis that the piece was written from.
- [x] **Step 6: Write the database tests** in `supabase/tests/perspective_drafts.test.sql`: access for a visitor, a signed-in person who is not an editor and a removed editor, for tables and functions; each refusal; one at a time; giving up after 8 minutes; the budget with running, failed and earlier months' attempts, and at the turn of the month in Swedish time; the article's fields and link; nothing written twice; provenance with the old version after a new one; the flag after a new version, a withdrawal and a review; first publication refused after a withdrawal; own articles unchanged. In `editor_tool.test.sql`, change the expected number of functions from 17 to 19.
- [x] **Step 7: Try all migrations and database tests locally** with PGlite in the session's scratchpad, as before. Check that every answer keeps the fields that the live tool reads (NFR7). CI runs the real tests.

### The writer

- [x] **Step 8: Add the editorial line** in `supabase/functions/_shared/editorialLine.ts`: `version` 1, `approvedOn` null, the two texts above, and one function that gives the complete text in a language as the writer gets it.
- [x] **Step 9: Add the instructions and the material** in `supabase/functions/_shared/draftPrompt.ts`.
  - The instructions hold the complete editorial line and the rules in FR3.1 and FR3.3 to FR3.8: a new text of 500 to 900 words in the chosen language; facts only from the material; every factual claim listed with its labels; the strongest argument of each opposing side before the answer; opinion as Torgny's and never as the source's finding; headings, lists, bold and italics only, with no links, images or tables; no mention of labels in the text.
  - The material is JSON where `<` is escaped, inside marks, and is said to be material and never instructions (NFR2). It holds no name, address or id of a reader or an editor (NFR3).
- [x] **Step 10: Add the check of the answer** in `supabase/functions/_shared/draftFormat.ts`: shape, lengths, characters that the database cannot store, only supported formatting, pointers translated and marked (FR3.4, FR3.8, NFR2), and the proposal for an address from the headline.
- [x] **Step 11: Add the AI call** in `supabase/functions/_shared/claudeWriter.ts`: streaming, at most 20,000 tokens out, medium effort, the fixed JSON form, and a limit of 340 seconds in all. It returns the text with model, tokens and cost, or one of the failures `ai_unavailable`, `ai_key`, `ai_refused`, `ai_incomplete`, `ai_timeout`, `invalid_answer`. The cost of a call that was never accepted is zero. Prices stand beside the model's name.
- [x] **Step 12: Add the handler and its data access** in `draftHandler.ts` and `draftRepository.ts` in the same folder, with everything outside given as a parameter. Order: method and size, sign-in, editor and analysis, key (`not_set_up`), approved line (`line_not_approved`), size of the material (`too_large`), highest cost, start, answer, and then the writing. Whatever goes wrong ends as a recorded failure. Logs hold ids and reasons only (NFR3).
- [x] **Step 13: Add the function** in `supabase/functions/write-draft/index.ts` and `deno.json`: only wiring, and the headers that let the site call it. Turn off the platform's check for it in `supabase/config.jsonc`.
- [x] **Step 14: Write and run the unit tests** for steps 8 to 12, among them: the writer gets every word that the page shows; a change of the line's text without a new version number fails; an analysis that contains instructions stays inside the marks; the source's own text is not sent; each failure; no key or text in the log.

### What readers see

- [x] **Step 15: Extend the site's types** in `src/domain/article.ts`: `provenance.writtenWithAi`. Without the new field everything works as today.
- [x] **Step 16: Add the page** `/redaktionell-linje` in `src/pages/EditorialLinePage.tsx`, in the reader's language, with a link from the About page (FR1.4). Before approval the address gives "page not found" and the link is not shown.
- [x] **Step 17: Show what the piece is** in `ArticleView.tsx` and `ArticleSources.tsx`: before the text, "Torgnys åsikt", "Skriven med hjälp av AI" and the link to the line (FR5.1). In the box about sources, a text of its own for these pieces (FR5.2). Texts in Swedish and English in `src/i18n/dictionaries.ts`.
- [x] **Step 18: Write and run the unit tests** for steps 15 to 17. In `src/architecture.test.ts`, check that nothing in the site imports the AI library.

### The editor tool

- [x] **Step 19: Extend the data layer**: `src/editorial/analysisModel.ts`, `src/editorial/model.ts`, and three calls in `src/resources/editorialResource.ts` (ask for a draft, the state of drafts, mark as reviewed).
- [x] **Step 20: Add the part for drafts on the analysis page** in `src/editorial/AnalysisDraft.tsx`: language with Swedish chosen, the button or why it is not possible, the state, the failure in plain words with the button to try again, the link to the article, and the month's cost and budget (FR2.1, FR2.3, FR2.5, FR7.4). It asks for the state every 5 seconds while something is being written, and stops when the page is left. The state is announced to screen readers.
- [x] **Step 21: Extend the list and the article page**: the AI mark in `ArticleListPage.tsx` and on the article (FR4.3); the claims with marked ones first, and the flag with both versions and the button for reviewed, in a new `DraftPanel.tsx` (FR3.5, FR6.2); in `PublishPanel.tsx` the reminder about marked claims, and no choice of time before the first publication (FR4.5); format and label shown but locked in `ArticleFields.tsx`; no button that removes the source's link in `AnalysisLinks.tsx`.
- [x] **Step 22: Add the texts** in Swedish and English in `src/editorial/texts.ts` (NFR5).
- [x] **Step 23: Write and run the unit tests** for steps 19 to 21.
- [x] **Step 24: Extend the browser tests** `cypress/e2e/analyses.cy.ts`, `article.cy.ts` and `about.cy.ts`, with stand-ins in `cypress/support/editorialStub.ts` and `cypress/fixtures/site.ts`: ask for a draft and reach it, a failure, the flag, a published piece; axe, keyboard, and widths from 320 to 1920 px (NFR5).

### Release, documentation and full check

- [x] **Step 25: Extend the workflows**: deploy `write-draft` in `.github/workflows/ci.yml`, and check in the smoke test and in `monitor.yml` that it refuses a call without a sign-in. No key is needed for any check.
- [x] **Step 26: Update the documentation** (FR8.2). Reword the criterion about `dok_id` in US-0711 as in FR3.3, and record the answers Q1 to Q7 in EPIC-07 and `docs/epics/OPEN-QUESTIONS.md`, ticking only what they answer. Describe the tables, the functions, how to set the key and how to change the budget in `supabase/README.md`. The story is marked as done when the work is approved, not here.
- [x] **Step 27: Run everything**: lint, type check, all unit tests with coverage, build, Cypress, and Lighthouse if it can run here. No limit is loosened (NFR6).

## Before the release

These need the product owner, and nothing in the build waits for them:

1. Approve or change the editorial line above. The date is then filled in as `approvedOn`.
2. Create an account and a key with Anthropic, and set the key as `ANTHROPIC_API_KEY` under Edge Functions, Secrets, in Supabase.
3. Confirm that Riksdagsmonitor allows its analyses to be used in this way.

## Release and rollback (NFR7)

The release runs the migration, then the functions, then the site. Between these, the live site meets only added fields. Without a key the tool says that the writer is not set up, and all else works as before.

To roll back, deploy the previous site and functions and leave the database as it is. Take down published pieces that the job wrote first: the previous site would show them without saying that they are written with the help of AI.

## Files that were here before this work

Changed because the work needs it: the files named in steps 1, 5, 6, 13, 15 to 19, 21, 22 and 24 to 26, their tests and test data. Earlier migrations are not changed.

## Which step does what

| Story | Steps |
|---|---|
| US-0711 Write a social-liberal analysis from a source analysis | 1 to 27 |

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
