# Code plan: write to Torgny with a contact form (US-1013)

## Summary

- Builds: a contact form on the About page, a server function that saves the message and sends it with Resend, new attempts every hour, deletion after 12 months, and version 2 of the privacy policy
- Touches: a new migration, a new function `contact` with its shared code, `src/pages/AboutPage.tsx`, a new form component, the texts, the privacy policy, `ci.yml`, `monitor.yml` and `supabase/README.md`
- Tests: about 15 new unit tests, 1 new database test file, the About and privacy tests updated, and 2 new browser tests

No new packages. Order: test-after. Existing tests stay green, except those that hold the e-mail links and version 1 of the policy, which are changed to the approved texts.

## Design

**Database** (`supabase/migrations/20261230090000_contact_messages.sql`)

- Table `editorial.contact_messages`, closed like the other tables in the schema: RLS on, no policies, no rights for any role.

| Column | Why |
|---|---|
| `id` uuid, key | Identifies the message, also to Resend (FR3.4) |
| `reason` text, one of `question`, `tip`, `error`, `privacy`, `complaint`, `illegal` | FR1.2, FR3.1 |
| `message` text, 1 to 5,000 characters | FR3.1 |
| `name` text or null, at most 100 characters | FR1.3, FR3.1 |
| `email` text or null, at most 254 characters | FR1.3, FR3.1 |
| `language` text, `sv` or `en` | FR3.3 |
| `received_at` timestamptz | FR3.3, FR4.2, FR5.1 |
| `tried_at` timestamptz | When sending was last tried (FR3.4) |
| `sent_at` timestamptz or null | FR3.4, FR3.5 |
| `failure` text or null, a short code | FR3.4, NFR2 |

- Functions in `public`, with the owner's rights and an empty `search_path`, for `service_role` only (NFR1):
  - `contact_save(...)`: takes an advisory lock, so that simultaneous calls are counted right. The same reason, message and address within 24 hours gives `repeated` and saves nothing (FR2.4). This is checked before the limits. 20 in the last hour or 50 in the last 24 hours gives `limit` (FR4.2). Otherwise it saves with `tried_at = now()` and gives `saved` with the row.
  - `contact_due()`: claims at most 20 unsent messages, last tried more than 50 minutes ago and received in the last three days, with `for update skip locked`. It sets `tried_at` and returns the rows. A message whose function stopped before sending is therefore also tried again.
  - `contact_result(p_id, p_failure)`: null means sent; otherwise the code is kept.
  - `contact_waiting()`: whether an unsent message is older than two hours. It stays true after the three days, until someone has dealt with the message.
- Two jobs: `contact-retry` at minute 37 each hour runs `editorial.start_contact_retry()`, which calls the function only when something is due. Its address is `feed_address` with `/feed` at the end replaced by `/contact`, so the release needs no new step. `contact-delete`, each night, deletes messages received more than 12 months ago (FR5.1).

**Function `contact`** (`supabase/functions/contact/`, `_shared/contactMessage.ts`, `contactHandler.ts`, `contactRepository.ts`), after the model of `write-draft`

- `verify_jwt` is off in `config.jsonc`, since the database calls it too. POST with one of three actions:
  - `send`: reads at most 40,000 bytes, checks strictly, refuses a filled hidden field or a time under 3,000 ms, saves, and answers `{ outcome: 'received' }` for `saved` and `repeated`, or `{ outcome: 'limit' }`. The e-mail is sent after the answer with `EdgeRuntime.waitUntil`.
  - `retry`: sends what `contact_due()` returns, after the answer. It needs no key: it can only send messages that are due anyway, and each at most once an hour.
  - `status`: `{ waiting: true | false }` and nothing else.
  - Anything else: 400 `{ error: 'invalid' }`. A refused robot: 400 `{ error: 'refused' }`. A database failure: 500 `{ error: 'internal' }`.
- **Sending:** POST to `https://api.resend.com/emails` with `from`, `to`, `subject`, `text` and, only with an address, `reply_to`. `Idempotency-Key: contact-<id>`, 10 seconds' limit, no redirects. The text is made only from the saved row, so that a new attempt is identical. Failures are codes: `no_key`, `http_<status>`, `unreachable`. Resend's answer is never read into a log.
- **Checks** are in `contactMessage.ts`, which the form also uses, in the way the site already uses other files in `_shared`. They trim, turn line breaks into `\n`, count characters as the database does, and refuse control characters other than line break and tab. A name or address may have no line break, and an address none of `<`, `>`, `,`, `;`, quotes or spaces.

**Page**

- `src/components/ContactForm.tsx` and `src/resources/contactResource.ts` (`invoke('contact')` with a time limit of 15 seconds, NFR4). Results: `received`, `limit`, `failed`.
- Labels, a native select, a text area and inputs in the style of `SearchForm`. `noValidate`, with our own texts at each field, `aria-invalid`, `aria-describedby`, and focus on the first wrong field. `autocomplete` is `name` and `email`.
- The hidden field is outside the screen, `aria-hidden`, not in the tab order and with `autocomplete="off"`.
- The button is never `disabled`; while sending it says "Skickar …" and further presses do nothing.
- The confirmation replaces the form, has `role="status"` and gets focus. An error has `role="alert"` and leaves the fields as they were.
- Test ids: `contact-form`, `contact-reason`, `contact-message`, `contact-name`, `contact-email`, `contact-submit`, `contact-error`, `contact-done`, `contact-write`, `contact-privacy-policy`.
- `AboutPage.tsx` keeps the section's id, focus and heading. Texts are copied word for word from "Wording" in `requirements.md`, and unused `contact.*` texts are removed.

## Steps

- [x] **Step 1: Check the test runner.** Run the unit command for the files that exist, before the change, and note the result.
- [x] **Step 2: Table, functions and jobs** (`supabase/migrations/20261230090000_contact_messages.sql`) [US-1013: FR2.4, FR3.4, FR3.5, FR4.2, FR5.1, NFR1]
- [x] **Step 3: Database tests** (`supabase/tests/contact_messages.test.sql`), run only in CI [the same]
  - No rights for `anon` or `authenticated` on the table or the functions; save and repeat; both limits; due, claimed and sent; waiting; both jobs exist, and the deletion takes a message of 12 months and a day but not one of 11 months.
- [x] **Step 4: The function** (`supabase/functions/contact/`, `_shared/contact*.ts`, `supabase/config.jsonc`) [FR3.1 to FR3.4, FR4.1, FR4.3, NFR2]
- [x] **Step 5: The function's unit tests** (`_shared/contactMessage.test.ts`, `contactHandler.test.ts`, `contactRepository.test.ts`)
- [x] **Step 6: The form and the page** (`ContactForm.tsx`, `contactResource.ts`, `AboutPage.tsx`, `dictionaries.ts`) [FR1, FR2, NFR3, NFR4]
- [x] **Step 7: Version 2 of the policy** (`src/domain/privacyPolicy.ts`, `PrivacyPage.test.tsx`, `cypress/e2e/privacy.cy.ts`) [FR6.1]
  - `appliesFrom` is 2026-12-30, and is set to the day of publication before the merge.
- [x] **Step 8: Unit tests for the page** (`ContactForm.test.tsx`, `contactResource.test.ts`, `AboutPage.test.tsx`) [FR1, FR2]
  - The approved texts are written out in both languages. The words on source protection and anonymity stand only in the approved sentence.
- [x] **Step 9: Browser tests** (`cypress/e2e/about.cy.ts`) [FR2.1, FR2.3, NFR3]
  - A message is sent with only the keyboard and confirmed; a failure keeps the text and shows the address. The accessibility check also covers the form with errors shown, and the widths from 320 px.
- [x] **Step 10: Release and monitoring** (`.github/workflows/ci.yml`, `monitor.yml`) [FR3.5]
  - A deploy line for `contact`. The release's check calls `status` and requires an answer with `waiting`. The monitor fails, with the text "a contact message has waited more than two hours", when `waiting` is true, and also when the function does not answer.
- [x] **Step 11: Documents** (`supabase/README.md`) [FR5.2]
  - The migration, the function, the secret `RESEND_API_KEY` (shared with Fulcrum), what to do when the alert comes, and how to find and delete a person's messages.
- [x] **Step 12: Check the whole.** Types, lint and this work's tests, run at the same time.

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
