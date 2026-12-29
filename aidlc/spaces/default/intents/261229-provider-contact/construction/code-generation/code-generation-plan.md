# Code plan: who runs Torgny, and how to get in touch (US-1007)

## Summary

- Builds: a larger contact section on the About page, with the company's details and seven reasons to write, in Swedish and English
- Touches: `src/pages/AboutPage.tsx`, `src/app/contact.ts`, `src/i18n/dictionaries.ts`, `src/domain/privacyPolicy.ts` (same published text), their tests, and three documents
- Tests: about 4 new unit tests, the About page's existing tests updated, and 1 new browser test

No new packages, no change to the database and no new page. Order: test-after. Existing tests stay green.

## Design

- **The company stands in one place.** `src/app/contact.ts` gets `COMPANY`, one line for each language: `Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered` and `Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden`. The contact section and `privacyPolicy.ts` both use it. The policy's published text, version and date stay exactly as they are; `PrivacyPage.test.tsx` already writes the sentence out and stays unchanged (NFR1).
- **The section stays in `AboutPage.tsx`**, with the same id `kontakt`, `tabIndex`, label, heading and test id, so the footer link and the focus work as today. It holds: the company sentence; the sentence with the address as a plain `mailto:` link (`about-contact-link` is kept) and the instruction; and a list of the seven routes.
- **The routes** are a small array in `AboutPage.tsx`, in the order of "Wording": `question`, `tip`, `write`, `error`, `privacy`, `complaint`, `illegal`. Each is a list item with a link and, except for `question`, a text after it, like the list of labels above it. Test ids: `contact-<route>`.
  - Every link but `write` is `mailto:` + `CONTACT_EMAIL` + `?subject=` + `encodeURIComponent(subject)`. There is no body.
  - `write` is a `Link` to `/skribenter`.
  - `privacy` also has a `Link` to `PRIVACY_PATH` in its text, test id `contact-privacy-policy`.
- **Texts** are in `src/i18n/dictionaries.ts`, copied word for word from "Wording" in `requirements.md`, under the comment about approved wording. New keys `contact.*`; `about.contactTitle` stays; `about.contactText` is removed, since nothing else uses it.
- **Source protection:** the About page's test forbids "källskydd" and "anonym" today. It shall instead require the exact approved sentence, and then check that the forbidden words are nowhere else on the page (FR2.6).
- Long words and the address may break (`wrap-anywhere`), so that nothing scrolls sideways at 320 px.

## Steps

- [x] **Step 1: Check the test runner.** Run the unit commands in `unit-test-instructions.md` before the change, and note that they are green.
- [x] **Step 2: The company's details in one place** (`src/app/contact.ts`, `src/domain/privacyPolicy.ts`) [US-1007: NFR1]
- [x] **Step 3: The contact section and its texts** (`src/pages/AboutPage.tsx`, `src/i18n/dictionaries.ts`) [US-1007: FR1.1, FR1.2, FR2.1 to FR2.6, FR3.1, FR3.2]
- [x] **Step 4: Unit tests** (`src/pages/AboutPage.test.tsx`; `src/pages/PrivacyPage.test.tsx` stays as it is) [FR1, FR2, NFR1]
  - In both languages, with the approved texts written out again: the company sentence; the seven links in order with their texts; each e-mail link's address and decoded subject; `/skribenter` and `/integritetspolicy`; the address as text; no VAT number, phone number or responsible publisher; the sentence on source protection, and the forbidden words nowhere else.
  - The existing check of the four content labels looks only in its own section.
- [x] **Step 5: Browser test** (`cypress/e2e/about.cy.ts`) [FR3.1, FR3.2, NFR2]
  - From "Kontakt" in the footer, the company and the seven routes are shown in both languages, also when the content service fails. The existing checks of accessibility, widths and focus on the About page cover the larger section; the accessibility check is run in English too.
- [x] **Step 6: Documents** (`docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md` under "Outstanding product and legal decisions", `docs/epics/OPEN-QUESTIONS.md`, `docs/legal/ansvarig-utgivare.md`) [FR4.1]
  - Tick the questions on which legal entity runs Torgny (Auctum Solutions AB, decided 2026-12-29, US-1002) and, in EPIC-10, on contact addresses (one address, read by the person at Auctum Solutions AB who is responsible for Torgny, decided 2026-12-29), in the way the domain question is ticked. The story's status and criteria are set by the conductor.
- [x] **Step 7: Check the whole.** Types, lint and this work's tests, run at the same time.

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
