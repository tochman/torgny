# Code Generation Plan: review and redesign the editor tool (US-0613)

Builds the approved mockup (https://claude.ai/artifact/GFMZYsAavkwALb1YG4QQU2, approved 2026-12-18) into `src/editorial/`. No database change, no new dependency, no change to the public site. Branch: `us-0613-editor-redesign`.

## Steps

1. **Shared page parts** (`src/editorial/ui.tsx`) [FR4.1, FR5.1]
   - A list page layout: title, count, primary action, filter bar, list.
   - One `StateBadge` for an article's state, the same colours everywhere.
   - One `Collapsible` section: its heading is a `<button aria-expanded>`, with a one-line summary under the title.
   - Reuse the existing `Button`, `Dialog` and `Message` and keep their behaviour.
2. **Menu** (`src/editorial/EditorialApp.tsx`) [FR1.1–FR1.3]
   - "Articles" stays marked (`aria-current="page"`) on an article page.
   - A "+ New article" button in the top bar goes to `articlePath(NEW_ARTICLE)`.
3. **Article list** (`ArticleListPage.tsx`) [FR2.1–FR2.6]
   - Keep the headline search and the state filter.
   - Add language, format and contributor filters and a "Needs attention" toggle, all in the page address.
   - Attention labels are built from the list's existing fields:
     - `hasChanges` → unpublished changes
     - `state` scheduled with `publishedAt` → scheduled, with its time
     - `writtenWithAi` while not yet published → AI draft not reviewed
     - `flagged` → source analysis flagged
   - Sorted by `changedAt`, newest first, with the time shown.
   - An empty result offers "Clear filters".
4. **Back to the list keeps the view** [FR1.4]
   - The article and analysis pages' back links return to the list's last address, search and filters included.
5. **Article editor** (`ArticleEditPage.tsx`) [FR3.1–FR3.7]
   - Headline and text in the wide column.
   - The side column order:
     1. Publishing: always open, sticky on wide screens, holding the state, Save, Publish or Schedule, and Preview.
     2. Details, as a `Collapsible` (format, language, contributor, image, address).
     3. AI draft: `DraftPanel` inside a `Collapsible`.
     4. Source analysis: `AnalysisLinks` and the received text inside a `Collapsible`.
     5. History: the record, inside a `Collapsible`.
     6. Archive and delete, in their own section at the bottom.
   - AI draft and Source analysis start closed, with a summary line.
   - Open and closed sections are remembered in `localStorage` under one key for each section.
6. **Other lists** (`AnalysesPage.tsx`, `ContributorsPage.tsx`, `AttitudesPage.tsx`) [FR4.1, FR4.2]
   - The same list page layout.
   - Contributors gets a name search that lives in the page address.
7. **Texts** (`texts.ts`) [FR5.2, NFR4]
   - Every new label in Swedish and English.
8. **Tests** [NFR2]
   - Update the existing page tests to the new layout without dropping anything they check.
   - Add one test for each new behaviour:
     - the list filters and the attention labels
     - the "New article" button
     - opening and closing a section, and remembering it
     - the contributor search
   - Cypress journeys that use changed selectors get updated.

## Not done

Measuring before and after (dropped). A phone layout. Any database change.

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
