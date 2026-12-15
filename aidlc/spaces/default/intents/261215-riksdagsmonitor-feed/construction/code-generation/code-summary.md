# Code summary: analyses from Riksdagsmonitor

All 22 steps of the plan are built. Nothing is committed, deployed or set up in production.

## What was built

**Receiving (US-0710)**

| File | Does |
|---|---|
| `supabase/migrations/20261217090000_source_analyses.sql` | Five tables, the database functions, and the hourly call. Its header says how to add a source and set a secret |
| `supabase/functions/feed/` | The new function. It only connects the logic to its surroundings |
| `supabase/functions/_shared/feedHandler.ts` | Checks notifications, reads the feeds, fetches and stores |
| `supabase/functions/_shared/feedFormat.ts` | Checks the format of what is fetched |
| `supabase/functions/_shared/feedRepository.ts` | The function's database calls |
| `supabase/config.jsonc` | Turns off the platform's own key check for `feed` |

**The editor tool (US-0701)**, in `src/editorial/`

| File | Does |
|---|---|
| `AnalysesPage.tsx` | The list at `/redaktion/analyser`, with failed fetches and the last read |
| `AnalysisPage.tsx`, `AnalysisText.tsx`, `analysisText.ts` | The reading page and its text |
| `AnalysisLinks.tsx` | The panel on an article's page: link, remove, mark as handled |
| `AnalysisParts.tsx`, `analysisModel.ts` | Shared parts, types and answer checks |

Changed: `EditorialApp.tsx`, `ArticleListPage.tsx`, `ArticleEditPage.tsx`, `model.ts`, `paths.ts`, `texts.ts`, `src/resources/editorialResource.ts`, test data and stand-ins, `ci.yml`, `monitor.yml` and EPIC-07. The public pages and the `articles` function are unchanged.

## Decisions made while building

- Links between articles and analyses are saved at once, apart from the article. What is being written is not touched.
- If a change gets no clear answer, the panel says so and loads the current state again.
- A seventh reason for a failure, "not stored", was added for when the database refuses an analysis that was fetched.
- The release writes the function's address to the database every time. If that fails, the release stops.

## Tests

| Check | Result on 2026-12-15 |
|---|---|
| Lint, type check, build | Pass |
| Unit tests | 645 of 645 pass. Line coverage 96.39%, the floor is 80% |
| Cypress | 102 of 102 pass, 7 of them new |
| Database tests with PGlite | All six files pass, 61 of the checks are new |
| Riksdagsmonitor's own code against Torgny's, on this computer | All 520 files that it makes pass Torgny's format check. Its signed notifications are accepted, and refused with another secret |

### Written but not run

- `supabase/tests/feed.integration.test.ts`, and the database tests against a real Supabase: they need Docker, which is not available here. CI runs them on the pull request.
- `supabase/functions/feed/index.ts` has not been run or type-checked: Deno is not installed here. The integration test calls it.
- The new release and monitoring steps run for the first time at release.
- Lighthouse runs in CI.

## Deviations from the plan

- About 60 new database checks instead of about 45, an extra file `AnalysisParts.tsx`, and the extra failure reason above.

## To know before the release

- **The address step depends on the access token.** It uses Supabase's management API with the token the release already has. If that token may not run database queries, the release stops after the database and functions are updated, but before the site is.
- **`feed` has no other guard than its own checks**, since a source has no Supabase key. The tests show that nothing is fetched, and the database is not asked, before they pass.
- **The monitor may report a fault once** if it runs between the push to `main` and the moment the function is deployed.
- **Riksdagsmonitor's feed is not live yet** (404 on 2026-12-15). Until it is, the list says that the source has never been read.
- **Votes:** the feed does not list them, so that part of US-0710 is only met through the documents.
- Scrolling a wide table with the arrow keys could not be tested in Cypress, and should be tried once by hand.
