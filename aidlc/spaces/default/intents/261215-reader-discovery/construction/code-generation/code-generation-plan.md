# Code generation plan: reader discovery

## Summary

- Builds: related content on article pages, a search page at `/sok`, an About page at `/om-torgny` with a contact section, and removal of the controls that do not work yet
- Touches: one new migration, the `articles` function, `src/` (resources, components, pages, header, menu, footer, texts), tests, the release check and monitor, and five epics in `docs/epics/`
- Tests: about 20 new unit tests, one new database test file, and additions to the Cypress tests

## Design choices

- **Search runs in the database.** Each article gets a stored search index with the fields weighted: headline (A), standfirst (B), topic (C) and body (D). The author's name is in another table, so it is matched when searching.
- **Every word is indexed twice**: as written, and in its base form for the article's language. The first makes "energi" find "energipolitik"; the second makes "elpriser" find "elpriset" (FR2.4).
- **Ranking is by field, strictly.** A hit in the headline scores 16, standfirst 8, topic 4, author 2 and body 1, and the scores are added. A more important field therefore always wins over all the less important ones together. Equal scores are ordered newest first (FR2.2).
- **Search is the `list` action with a search text.** Filters, paging, the total and "Visa fler" then work as on the section pages, with the same code. Contributor hits come from their own action.
- **Related content has its own request**, sent after the article is loaded. It cannot slow down or break the article (FR1.6, NFR3).
- **Relations use the existing list query**: by topic, then by contributor. No new tables or links. The related contributors are taken from the 24 newest articles on the topic.
- **No index on the search column yet.** With a few hundred articles the database reads them all in a few milliseconds. The migration says when to add one.
- **The coming-soon component is deleted, not hidden.** When accounts, following or subscriptions are built, they get real controls.
- **New pages start at the top.** Nothing resets the scroll position today, so a reader who follows a related article would land in the middle of it. The layout now scrolls to the top on a new address, or to the section named in it (`#kontakt`). The browser's back button keeps its own behaviour.

## Steps

### Database

- [x] **Step 1: Check the test runner.** Run the command in `unit-test-instructions.md` on the unchanged code and confirm that it passes.
- [x] **Step 2: Add the migration** `supabase/migrations/20261215150000_reader_discovery.sql`. It only adds, so the live site and function keep working (NFR6).
  - `articles.search_vector`: generated and stored `tsvector` (FR2.2, FR2.4). For each weighted field, the `simple` form and the form for the article's language (`swedish` or `english`).
  - SQL function `public.search_articles(p_query, p_language, p_topic, p_format, p_coverage, p_section, p_limit, p_offset)`: returns one row with `ids uuid[]`, in rank order, and `total bigint` (FR2.2, FR2.6, FR2.8). All words must match, each in the article or in its author's name.
  - SQL function `public.search_contributors(p_query, p_limit)`: returns contributor ids whose name, role or topics match all words, name matches first, then by name (FR2.3).
  - Both split the text into words on everything that is not a letter or a digit, so no symbol reaches the search syntax (FR2.10). Text without any word gives no hits. They are `stable` and `security invoker` (row security still applies), have an empty `search_path`, and filter on `status = 'published'` again (FR2.11, NFR4). Limits are capped inside the functions. Execute is revoked from `public` and granted to `anon` and `authenticated`.
- [x] **Step 3: Write the database tests** in `supabase/tests/reader_discovery.test.sql`, as `anon` unless noted.
  - "elpriser" finds an article with "elpriset"; "energi" finds "energipolitik"; upper case makes no difference; an English article matches inflected English.
  - Order: headline, standfirst, topic, author, body, and newest first when equal. Several words must all match, also when one is the author's name.
  - Each filter, the total, and paging.
  - Drafts are never returned or counted, by either function.
  - `'`, `"`, `\`, `:*`, `&|!()`, `%`, an empty text and only symbols: no error and no hits.
  - Contributors by name, role and topic.
- [x] **Step 4: Try the migration and these tests locally if possible.** This computer has no Docker. Install `@electric-sql/pglite` in a folder outside the project, in the session's scratchpad, and run all migrations and the checks there. If that does not work, record it; CI runs the real database tests before anything is deployed.

### The `articles` function

- [x] **Step 5: Extend the request handler** `supabase/functions/_shared/articleHandler.ts`.
  - `list` accepts `q` (FR2.2). It must be a string of 2 to 100 characters after trimming, otherwise 400. Control characters and broken Unicode become spaces, so the database never rejects the text (FR2.10).
  - New action `search_contributors` with `q`: up to three contributors with their article counts (FR2.3).
  - New action `related` with `slug` (FR1.1 to FR1.4): `{ related: { articles, contributors } }`. Up to three articles, same topic first and then same contributor, without the article itself, its opposing article and duplicates. Up to three other contributors on the same topic. An unknown or unpublished slug gives 404.
- [x] **Step 6: Extend the database access** in `supabase/functions/articles/index.ts`. With `q`, call `search_articles`, fetch the summaries for the ids with the published filter, and put them back in rank order. Add `searchContributors`.
- [x] **Step 7: Update the stand-in data** in `cypress/support/inMemoryRepository.ts` and `cypress/fixtures/site.ts`: simple searching over the same fields, and topics that give the lead article related articles and contributors, one of them sponsored.
- [x] **Step 8: Write and run the handler tests** in `articleHandler.test.ts`: related order, exclusions, no topic, nothing related, unknown slug; search passes on the text with filters and paging; contributors; text that is too short, too long, of the wrong type or only symbols.

### Data loading

- [x] **Step 9: Extend the domain and data loading** in `src/domain/article.ts`, `src/resources/articleResource.ts` and `useArticle.ts`.
  - `RelatedContent` type with its mapper, `getRelated` and `useRelated`.
  - `q` in the list filters and in the feed's key, so that a new search loads a new list.
  - `searchContributors` and `useContributorSearch`.
  - No log message contains the search text (NFR5).
- [x] **Step 10: Write and run their tests**: mapping, a changed search text reloads, a failed request gives an error state, and the search text is not logged.

### Pages and components

- [x] **Step 11: Change the interface texts** in both languages in `src/i18n/dictionaries.ts`: the About texts exactly as in the approved requirements, search, and related content. The related heading is "Läs vidare" / "Read on", and for contributors "Fler som skriver om {topic}" / "More writers on {topic}" (FR1.5). Remove the texts that nothing uses any more.
- [x] **Step 12: Show related content** (FR1, US-0506). New `src/components/RelatedContent.tsx`, shown by `ArticlePage` after the article, in the interface language. It uses `ArticleCard`, and shows nothing while loading, when empty or on failure.
- [x] **Step 13: Build the search page** (FR2, US-0502): `src/pages/SearchPage.tsx` at `/sok`.
  - A search form with a visible label and a button. `q`, `language`, `topic`, `format` and `coverage` live in the address, and each search or filter choice adds a history entry.
  - Reuses `FormatFilter`, `SelectFilter`, `ArticleFeedList` and `EmptyState`. Filter options come from the `filters` action without a page. Share the filter code with `SectionPage` in one place instead of copying it.
  - Contributor hits above the article hits, both shown when both are ready, so the list does not jump. If the contributor search fails, the articles are still shown.
  - The number of article hits is a status message for screen readers (NFR1).
  - Without a text: only the form. Outside 2 to 100 characters: a hint at the field, and no request. No hits: a message, the text kept in the field, and a button that clears the filters if any are chosen. The clear button keeps the search text.
- [x] **Step 14: Build the About page** (FR3, FR4, US-0110): `src/pages/AboutPage.tsx` at `/om-torgny`, with a section `id="kontakt"` and a `mailto:` link. The address is the constant `CONTACT_EMAIL` in `src/app/contact.ts`, for now `kontakt@example.com`.
- [x] **Step 15: Change the header, menu and footer** (FR2.1, FR3.3, FR4.1, FR5).
  - Header: a search link with the icon from 768 px. Subscribe, account and the caption go away.
  - Menu: links to search and Om Torgny. Subscribe, account and the caption go away.
  - Footer: "Om Torgny" links to `/om-torgny` and "Kontakt" to `/om-torgny#kontakt`.
  - Add both routes in `src/app/App.tsx`.
- [x] **Step 16: Remove Följ and the coming-soon component** (FR5): `ContributorCard.tsx`, `ContributorPage.tsx` with its loose divider, and `ComingSoonControl.tsx`.
- [x] **Step 17: Start new pages at the top**: a small hook used by `src/app/Layout.tsx`, as described under Design choices. Changing a filter or a search on the same page does not scroll.
- [x] **Step 18: Write and run the component and page tests**: see the table in `unit-test-instructions.md`. Update the seven test files that assert on the removed controls.
- [x] **Step 19: Extend the Cypress tests**: search from the header by keyboard, filter, reload and go back; a search without hits; from an article to a related one, starting at its top; the About page in both languages and "Kontakt" from the footer; no "Kommer snart" on any page; axe at 390 and 1440 px on the new pages; and no horizontal scroll or overlap at 320, 834, 1280 and 1920 px in both languages (NFR1, NFR2).

### Release setup and documents

- [x] **Step 20: Extend the release check and the monitor** (NFR7): `/sok` and `/om-torgny` in `.github/workflows/ci.yml` and `monitor.yml`, a search, a contributor search and a related request, and the search's response time printed in the release check.
- [x] **Step 21: Stop a release with the placeholder address** (FR4.3): the first step of the deploy job in `ci.yml` fails if `src/app/contact.ts` contains `example.com`, before anything is changed in production.
- [x] **Step 22: Run the full checks**: lint, type check, unit tests with coverage, build, Cypress and Lighthouse. Record any that cannot run on this machine.
- [x] **Step 23: Update the documents.**
  - `supabase/README.md`: the search column, both functions and the new actions, and that a rollback starts with the site and then the function.
  - `docs/epics/`: move the criteria listed in FR6.1 with a reference in both stories, the note on US-1007 (FR6.2), and the answered product decisions in EPIC-01 and EPIC-05 (FR6.3).

## Not in this stage

- Ticking criteria and marking the stories Done and Deployed (FR6.4). Done follows your approval of the tested build, Deployed follows the check on the live site.
- Measuring search on the live site against 1,000 ms (NFR3). It is printed in the release check and judged at the deployment stage.

## Requirements and steps

| Requirement | Story | Steps |
|---|---|---|
| FR1.1 to FR1.6 | US-0506 | 5, 7 to 12, 17 to 19 |
| FR2.1 to FR2.11 | US-0502 | 2 to 11, 13, 15, 18, 19 |
| FR3.1 to FR3.5 | US-0110 | 11, 14, 15, 18, 19 |
| FR4.1 to FR4.3 | US-0110 | 11, 14, 15, 18, 19, 21 |
| FR5.1 to FR5.3 | US-0110, US-0502 | 11, 15, 16, 18, 19 |
| FR6.1 to FR6.3 | All three | 23 |
| FR6.4 | All three | After the approval and the release |
| NFR1, NFR2 | All | 13, 15, 19 |
| NFR3 | US-0506, US-0502 | 12, 20, 22 |
| NFR4 | US-0506, US-0502 | 2, 3, 5, 6 |
| NFR5 | US-0502 | 9, 10 |
| NFR6 | All | 2, 23 |
| NFR7 | All | 3, 8, 10, 18 to 20, 22 |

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
