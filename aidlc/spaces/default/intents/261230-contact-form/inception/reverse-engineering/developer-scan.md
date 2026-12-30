# Developer Scan: contact form (US-1013)

Focused scan of `torgny` at d07cfd8 on 2026-12-30. Facts only; no design. Nothing was run. "RLS" is row level security.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**: the files under `analyzed.paths` in `scope-draft-torgny.md`. In short:
  - the contact section, the privacy policy, their texts and tests
  - the public client and resource layer, and the public form parts
  - all four edge functions' entry files, and the handlers and repositories for drafts and the feed, and the handler for Commons
  - `supabase/config.jsonc`, `supabase/README.md`, `ci.yml`, `monitor.yml`, `netlify.toml`
  - the Cypress tests and stubs that touch the page, and EPIC-10
- **Skimmed only**: the migrations `20261216090000`, `20261217090000`, `20261219090000`, `20261223090000`, `20261224090000` and `20261228090000` (the parts on tables, access, jobs and budget), `articleHandler.ts`, `editor_tool.test.sql`, `source_analyses.test.sql`, the handler and integration tests, `src/editorial/ui.tsx`, `src/preview/`, the other epics
- **Left out**: `node_modules/`, `dist/`, `coverage/`, `.lighthouseci/`, `.netlify/`, `.thadeus/`, `.claude/`, AI-DLC records, and `.env` files

### Packages Found

- `torgny`: one npm package, TypeScript: public site, editor tool, tests
- `supabase/functions/{articles,feed,write-draft,commons-images}`: four Deno functions, each with its own `deno.json`

### Build System

- **Type**: npm, Vite 8, TypeScript 6; Supabase CLI and Netlify CLI in CI
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`, `vitest.config.ts`, `supabase/config.jsonc`, `netlify.toml`
- **Build Dependencies**: `src/` and the functions share code only through `supabase/functions/_shared/`, in two named exceptions

### APIs Discovered

- Edge functions: 4 (`POST /functions/v1/<name>`). Database functions through `/rest/v1/rpc`: 33 `editorial_*`, and those for readers and for the functions. None takes in anything from a visitor.

### Frameworks & Libraries

- React 19.3.1, React Router 7.18.7, `@supabase/functions-js` 2.120.0 on public pages. No library for forms, captcha or e-mail.

### 1. The contact section today

- `src/app/contact.ts:5` holds the address and `:11-14` the company. The deploy looks for a placeholder address in this one file (`ci.yml:141-146`).
- `AboutPage.tsx:77-128` is the section `#kontakt`, focused from the footer's link. It has the company (`:87-89`), the address as a `mailto:` link (`:90-96`) and seven reasons (`:14-22`, `:97-127`): six `mailto:` links with a subject, and "Skriv en artikel", which leads to `/skribenter`.
- The texts are `contact.*` in `dictionaries.ts:256-279` and `:531-555`, approved wording. `contact.address` ("Välj vad det gäller, så fylls ämnesraden i") becomes untrue with a form. The tip's explanation (`:261`, `:537`) holds the only sentence that denies source protection and anonymity, and US-1013 still needs that to be clear.
- These `mailto:` links are outside the section and stay: `ReportError.tsx:22`, `ContributorsPage.tsx:42`, `TextPage.tsx:5-9` (in the policy).

Tests that hold the present behaviour, and so fail on purpose:

| Test | Holds |
|---|---|
| `AboutPage.test.tsx:161-170` | Exactly two paragraphs in the section, and the address as a `mailto:` link |
| `AboutPage.test.tsx:172-187` | Seven list items with exact texts, subjects and links |
| `AboutPage.test.tsx:189-196` | The words "konto"/"account", "anonym" and "källskydd" only in one approved sentence, which is there once. "You need no account" fails. |
| `about.cy.ts:25-77` | `mailto:` on the address and the tip, seven items, no alert when the backend is down |
| `shell.cy.ts:81-103` | No disabled button on `/om-torgny`, so a send button cannot be `disabled` while the page is at rest |

`about.cy.ts:96-126` (axe, widths from 320 px) and `App.test.tsx:241-263` (focus on the section) must keep passing.

### 2. From the browser to a function, and forms

- Only `src/resources/` may import Supabase (`architecture.test.ts:18-56`). A public call is `getSupabaseClient().functions.invoke(name, { body })` with the anon key in two headers (`supabaseClient.ts:39-43`).
- The public client has no time limit. The tool's has 60 seconds (`editorialClient.ts:11-15`). `invoke` in `functions-js` 2.120.0 takes a `timeout`.
- `articleResource.ts:78-95` tells only 404 apart. Every other status is `network`, so an invalid field or a reached limit would look like a lost connection.
- `SearchForm.tsx` is the only public form: visible label, hint as `role="status"`, `aria-describedby`, `aria-invalid`, focus on the field after an error. `SelectFilter.tsx` is a labelled native select. There is no public text area and no form with several fields.
- The tool's `Field`, `ProblemList` and `Message` (`src/editorial/ui.tsx:56-142`) do what a longer form needs, but public code may not import them (`architecture.test.ts:58-99`).

### 3. The server functions

- Shape: `index.ts` wires Deno, CORS, client, secrets and log. The logic is in `_shared/<name>Handler.ts` with everything passed in, tested in Vitest. The repository calls `rpc` and throws only `database error <code>` (`draftRepository.ts:9-14`).
- No function is public and writing. The closest is `write-draft` without its sign-in: body limit (`draftHandler.ts:107-122`), strict reading (`:124-135`), `not_set_up` without a key (`:160-161`), work after the answer (`write-draft/index.ts:60`), a failure that is stored, and logged if it cannot be stored (`draftHandler.ts:199-206`).
- An outgoing call with a 10-second limit and no redirects is in `feedHandler.ts:236-261`. A check for one line without control characters is in `commonsHandler.ts:93-97`; a name or subject that goes into an e-mail header needs that kind of check.
- `articles` is the worse model: it reads the body without a size limit and never writes (`articles/index.ts:284-309`).
- `verify_jwt` is off for three functions (`config.jsonc:470-487`) and on for `articles`. The anon key is in the site's code, so the check is no protection against spam.

### 4. The database

- Tables that readers must not reach are in the schema `editorial`: RLS on, no policies, no rights for any role, `service_role` included. A function writes through a `public.*` function with the owner's rights, an empty `search_path`, execution revoked from `public, anon, authenticated` and granted to `service_role` (`20261224090000_commons_images.sql:535-551`).
- `editor_tool.test.sql` checks RLS and rights on every table in `editorial` by itself. It does not check a new function in `public` that is not named `editorial_*`, so that needs a test of its own; `commons_images.test.sql` (17 tests) is a short model.
- One scheduled job exists, `feed-read` (`20261217090000_source_analyses.sql:345`). Nothing in the database is deleted because of its age.
- There is no limit for each visitor. The precedents are a budget under a row lock (`20261219090000_perspective_drafts.sql:223-266`) and advisory locks (`:349`).
- No table holds data about readers. `editorial.article_reports` never says who reported, by rule (`20261228090000_article_corrections.sql:38`).
- The newest migration is `20261229090000_article_dates.sql`. A new one must sort after it: `20261230090000_...` is the next in the pattern. In pgTAP `now()` stands still, so rows must be given an old date to try deletion.

### 5. Release and operation

- Each function is deployed by a line of its own (`ci.yml:195-206`). A new one also needs an entry in `config.jsonc` if the key check is to be off.
- Secrets for functions are set by hand in the Supabase dashboard and take effect without a release (`supabase/README.md:125`). The deploy neither sets nor checks them.
- The order is database, functions, site (`supabase/README.md:287`). The form and the policy are both in the site, so they go live together.
- The smoke test and the monitor try `feed` and `write-draft` with `{}` and expect a refusal (`ci.yml:365-387`, `monitor.yml:161-187`). A check of a form in the same way stores and sends nothing.
- The only thing that reaches a person by itself is the monitor's GitHub issue, twice a day at most.
- The Cypress stub and the Lighthouse stub answer only for `articles` (`commands.ts:34`, `articles-stub-server.ts:47`). Lighthouse does not open `/om-torgny`.
- The content security policy is only `frame-ancestors 'none'` (`netlify.toml:39-43`), so nothing there stops the call.

### 6. The privacy policy

`src/domain/privacyPolicy.ts`, version 1 from 2026-12-29 (`:23-24`).

| Statement (Swedish / English line) | With a saved message and Resend |
|---|---|
| "När du mejlar oss" (54-61 / 116-123) | Only e-mail is described. Storing in Supabase and sending with Resend are missing. |
| 12 months "efter vår sista kontakt", or as long as a published text is up (58 / 120) | The story counts 12 months for the saved copy. The two rules differ, and the mailbox still has its own copy. |
| No source protection "för det du mejlar" (60 / 122) | Does not cover the form |
| Recipients and grounds for transfer (76 / 138) | Resend is missing |
| Supabase runs the database, logs for 7 days (39 / 101) | It would also keep messages. Any use of the IP address against spam is missing. |
| No cookies of its own (50 / 112) | True only if the spam protection sets none |
| No automated decisions (80 / 142) | To be judged for automatic stopping of messages |

To change it (`:3-9`): the product owner's approval, both languages, `version`, `appliesFrom` set to the day of publication, and `PrivacyPage.test.tsx` (headings and binding statements `:9-57`, version text `:32, :55`). `privacy.cy.ts:20-28` expects nine headings and "Version 1".

Other texts that say nothing is stored: EPIC-10 `:259` (the story's own note), EPIC-06 `:129` and `ReportError.tsx:6-9`. The last two are about reports on articles and stay true.

### Test Coverage

- **Test Directories**: beside the code in `src/` and `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest 5, Testing Library, pgTAP, Cypress 15 with axe, Lighthouse CI
- **Coverage Config**: 80% of lines, for `src/**` only (`vitest.config.ts:11-19`). The handlers' tests run but do not count.

### Code Quality Indicators

- **Linting**: `eslint.config.js`; strict TypeScript. `tsconfig.app.json:25` covers `src` and `_shared`, not the functions' `index.ts`.
- **CI/CD**: `ci.yml`, `monitor.yml`
- **Documentation**: `supabase/README.md` has a paragraph for each migration and function, and comments give requirement ids

### Technical Debt Signals

- The body reader is written three times (`draftHandler.ts:107`, `commonsHandler.ts:75`, `readBytes` in `feedHandler.ts`), and the CORS block in three entry files.
- The deploy does not notice a missing function secret.
- Nothing helps an administrator find or delete one person's data (US-1005 is planned).

### 7. Risks and tight spots

- **Things outside the code**: the Resend account and agreement, DNS for auctum.se and the secret must be there before launch (EPIC-10 `:258`). The mailbox is at one.com on the same domain, so its mail and Resend's must both pass the domain's checks. Not verified; it cannot be seen here.
- **Saved but not sent**: a function that ends between the two steps leaves a message that nobody sees, since messages are read only in the mailbox.
- **Answer before or after sending**: with work after the answer, the page can say that the message is saved but not that it was sent. The story asks that the visitor sees whether it was sent.
- **Public repository** (`supabase/README.md:128`): rules against spam can be read, and no real message or address may be in tests.
- **Logs**: database errors and errors from the mail service can quote a message, so only codes may be logged.
- **Checks on this Mac**: there is no Docker, so pgTAP and the integration tests run only in CI on a pull request.

## Handoff Summary

- **Intent-relevant finding**: nothing in Torgny is both public and writing. `write-draft` with `draftHandler.ts:107-230` and the closed schema `editorial` give the pattern for checking, storing and recording a failure. Limits for each visitor, sending, deletion by age and notice of a single failure have no precedent.
- **Risks / follow-up**:
  - The policy must have a new approved version live no later than the form, with Resend, storage and the 12 months (`privacyPolicy.ts:54-61, 76` and `:116-123, 138`).
  - The approved contact texts change, and so do the tests in the table under point 1.
  - The visitor must be told an invalid field, a reached limit and a failed sending apart, which `articleResource.ts:84-88` does not do.
  - To settle in the requirements: whether the IP address is used against spam; what "deleted after 12 months" means for the copy in the mailbox; who is told, and how, when a message could not be sent; what the form does when the key is missing.
