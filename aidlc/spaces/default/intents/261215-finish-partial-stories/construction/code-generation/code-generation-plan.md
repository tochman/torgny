# Code generation plan: finish the partly live stories

## Summary

- Builds: origin labels, five new formats, a Sverige page with combined filters, a language on profiles, and ad placement with an active period
- Touches: one new migration, the `articles` function, `src/` (domain, resources, components, pages, menu, texts), tests, and seven stories plus their receiving stories in `docs/epics/`
- Tests: about 15 new unit tests, one new database test file, and additions to the Cypress tests

## Design choices

- **One name per filter everywhere.** The address, the request and the code use `format`, `coverage`, `topic` and `language`.
- **Filter options come from their own request.** A new function action, `filters`, takes only the page (a section or a coverage area). The options therefore cannot depend on the chosen filters (FR3.4), and they stay on screen while the list reloads.
- **The database works out the options.** Reading the values through the API would stop at its 1000-row limit, so a small read-only SQL function returns the distinct values.
- **A chosen value that no article has** (for example from an old link) is shown as the current choice but is not offered as an option. The control then never says "Alla" while a filter is active.
- **`SectionPage` also serves `/sverige`.** It takes `'sverige'` beside the five sections. `SECTIONS` itself is unchanged, because Sverige is a coverage area and not a section.
- **The link to the other side of an opposing pair** on the article page is a link and not a card, so it gets no origin label.

## Steps

### Database

- [ ] **Step 1: Check the test runner.** Run the command in `unit-test-instructions.md` on the unchanged code and confirm that it passes.
- [ ] **Step 2: Add the migration** `supabase/migrations/20261215120000_finish_partial_stories.sql`. It only adds or widens, so the live site and function keep working (NFR3).
  - `articles.format`: replace `articles_format_check` with one that also allows `daily_briefing`, `explainer`, `interview`, `column` and `series` (FR2.1, US-0105).
  - `contributors.language`: text, not null, default `'sv'`, check `sv` or `en` (FR4.1, US-0205). The default sets existing contributors to Swedish.
  - `ads.placement`: text, not null, default `'homepage'`, check that allows only `'homepage'` (FR5.1, US-0901).
  - `ads.starts_at`: timestamptz, not null, default `now()`. Existing ads get `coalesce(published_at, created_at)`, so the sample ad keeps running (FR5.2, FR5.5).
  - `ads.ends_at`: timestamptz, optional, check that it is later than `starts_at` (FR5.2).
  - Policy `ads_public_read`: published, `starts_at <= now()`, and `ends_at` empty or `now() < ends_at` (FR5.3, NFR4).
  - SQL function `public.article_filter_options(p_section text, p_coverage text)`: returns `formats`, `coverage_areas`, `topics` and `languages` as distinct values of published articles (FR3.4). It is `stable`, `security invoker` (row security still applies) and has an empty `search_path`. Execute is revoked from `public` and granted to `anon` and `authenticated`.
- [ ] **Step 3: Write the database tests** in `supabase/tests/finish_partial_stories.test.sql`.
  - Each new format is accepted and an unknown one is rejected.
  - The contributor language defaults to `sv` and rejects other values.
  - As `anon`: an ad starting exactly now is visible. A future ad, an ad ending exactly now and a draft are not.
  - An end time that is not later than the start is rejected, and so is an unknown placement.
  - The sample ad is visible.
  - As `anon`: the filter options leave out values that only drafts have, and respect section and coverage area.

### The `articles` function

- [ ] **Step 4: Extend the request handler** `supabase/functions/_shared/articleHandler.ts`.
  - Add the five formats, plus the lists of coverage areas, languages and ad placements.
  - Add `origin` to `ArticleSummaryRow` (FR1.2) and `language` to `ContributorRow` (FR4.1).
  - `list` accepts `coverage`, `topic` and `language`, combined with the existing filters (FR3.3). Unknown coverage areas and languages get a 400, like unknown formats today.
  - A topic longer than 200 characters, or with control characters, returns an empty page without asking the database, so no address can cause an error (FR3.7).
  - New action `filters` with an optional `section` and `coverage`. It returns `{ filters: { formats, coverage_areas, topics, languages } }` (FR3.4).
  - Replace `newestPublishedAd()` with `newestActiveAd(placement, now)` and use it for the homepage slot (FR5.4).
- [ ] **Step 5: Extend the database access** in `supabase/functions/articles/index.ts`: the new columns, the new list filters, the call to `article_filter_options`, and an ad query that checks status, placement and period again beside the policy (NFR4).
- [ ] **Step 6: Update the stand-in data** for tests: `cypress/support/inMemoryRepository.ts` and `cypress/fixtures/site.ts`. Add one external analysis and one sponsored article about Sweden in new formats, and the new ad and contributor fields.
- [ ] **Step 7: Write and run the handler tests** in `articleHandler.test.ts`: combined filters with the right total, the `filters` action, invalid values, an unusable topic, `origin` in summaries, contributor language, and which ad the homepage gets.

### Domain and data loading

- [ ] **Step 8: Extend the domain model** `src/domain/article.ts`.
  - Add the five formats (FR2.1).
  - `format` becomes optional on `Article` and `ArticleSummary`. An unknown format maps to "no format" instead of failing the page (FR2.2).
  - Add `origin` to `ArticleSummary`, `language` to `Contributor`, a `FilterOptions` type with its mapper, and `isCoverageArea`. The mapper drops option values the site does not know, except topics.
- [ ] **Step 9: Extend the data loading** in `src/resources/articleResource.ts` and `useArticle.ts`: the new list filters (also in the feed's key), `getFilterOptions` and `useFilterOptions`.
- [ ] **Step 10: Write and run their tests.** Update `src/test/factories.ts`. Replace the test that expects an unknown format to fail, and check that one unknown format leaves the other articles in the list. Check that the format lists in the site, the function and the migration are the same.

### Pages and components

- [ ] **Step 11: Add the interface texts** in both languages to `src/i18n/dictionaries.ts`: format names (singular and plural), origin names, the Sverige page, filter names, and the empty result. Names are the ones in the approved requirements.
- [ ] **Step 12: Show the origin** (FR1, US-0101).
  - New `src/components/ArticleLabels.tsx`: the format label, if the format is known, followed by the origin label. It is marked with the interface language.
  - `ContentLabel` gets a `sponsored` variant, white on black and the same size as the format label (FR1.3). Contributor and external analysis use the existing outline variant.
  - Use it in `ArticleCard`, `LeadStory`, `BigQuestionCard`, `NewsCard` and `ArticleView`. Only the article page shows "Redaktionellt".
  - In `OpposingViewsCard`, each side shows its own origin: in the byline, or as the label when sponsored. Fixed card heights become minimum heights where the extra text would be cut off.
- [ ] **Step 13: Build the filters and the Sverige page** (FR3, US-0501, US-0102).
  - `SectionPage` reads and writes all four filters in the address, adds a history entry for each choice and keeps existing `?format=` links working.
  - `FormatFilter` shows the available formats as chips, as today. New `src/components/SelectFilter.tsx` is a labelled native select for coverage area, topic and language.
  - The Sverige page has no coverage area filter and ignores `?coverage=`.
  - With only a format chosen, the empty result keeps today's text. With other filters, it says that nothing matches. Both have one button that clears all filters and then moves focus to the page heading (FR3.6).
  - Space is reserved while the options load, so the list does not jump (NFR6). If the options cannot be loaded, the list still works and the error is logged.
- [ ] **Step 14: Add Sverige to the menu and routes**: `src/app/navigation.ts` (directly after EU) and `src/app/App.tsx`. Make seven items fit in `SiteHeader.tsx` at 1280 px in both languages: first a smaller gap and no tagline below 1440 px, and only if that is not enough, the menu button up to 1440 px (NFR2).
- [ ] **Step 15: Mark the profile's language** (FR4.2, US-0205): `lang` on role, biography and topics in `ContributorPage.tsx`, and `og:locale` in the page's metadata. The locale table moves from `ArticlePage.tsx` to `useDocumentMeta.ts`, so both pages share it.
- [ ] **Step 16: Write and run the component and page tests**: labels per origin and for an unknown format, combined filters in the address, ignored unknown values, an unknown topic, clearing filters, the Sverige page, menu order, and the profile's language.
- [ ] **Step 17: Extend the Cypress tests**: the Sverige page, combined filters with reload and back button, filters by keyboard, axe at 390 and 1440 px, and no horizontal scroll or overlapping header items at 320, 834, 1280 and 1920 px in both languages.

### Release setup and documents

- [ ] **Step 18: Extend the check after deploy** in `.github/workflows/ci.yml` with `/sverige`, the `filters` action and a filtered list.
- [ ] **Step 19: Run the full checks**: lint, type check, unit tests with coverage, build, Cypress, Lighthouse and the database tests. Record any that cannot run on this machine.
- [ ] **Step 20: Update the documents.**
  - `supabase/README.md`: new columns, formats, filters and the `filters` action. Also the release rule that no article gets a new format until the new site is live, and that a rollback starts with the site and then the function (NFR3).
  - `docs/epics/`: move the criteria listed in FR6.1, with a reference in both stories.
- [x] **Step 21: Make the phone header fit beside a visible scrollbar (NFR2).** Found by CI. Smaller gap between the language switch and the menu button in `src/app/SiteHeader.tsx`, and a 305 px case in the header test in `cypress/e2e/shell.cy.ts`.

## Not in this stage

Ticking criteria and changing the status of the seven stories (FR6.2, FR6.3) waits until the release has been checked on the live site, as the requirements say.

## Requirements and steps

| Requirement | Story | Steps |
|---|---|---|
| FR1.1 to FR1.4 | US-0101 | 4, 5, 8, 11, 12, 16 |
| FR2.1 to FR2.3 | US-0105 | 2, 3, 4, 8, 10, 11, 13 |
| FR3.1 to FR3.8 | US-0501, US-0102 | 2 to 5, 7 to 9, 11, 13, 14, 16, 17 |
| FR4.1, FR4.2 | US-0205 | 2 to 5, 8, 15, 16 |
| FR5.1 to FR5.5 | US-0901 | 2 to 7 |
| FR6.1 | All that move criteria | 20 |
| FR6.2, FR6.3 | All seven | After the release |
| NFR1, NFR2 | All | 12 to 14, 17 |
| NFR3, NFR4 | All | 2, 3, 5, 18, 20 |
| NFR5, NFR6 | All | 3, 7, 10, 16, 17, 19 |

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
