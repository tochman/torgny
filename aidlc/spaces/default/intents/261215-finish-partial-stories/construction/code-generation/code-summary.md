# Code summary: finish the partly live stories

All 21 plan steps are built. The code is in pull request 6. Nothing is merged or deployed.

## What was built

- **Origin labels (FR1):** `ArticleLabels.tsx` shows the origin beside the format label on cards and article pages. Sponsored has its own prominent label.
- **Five more formats (FR2):** in the database, the function and the site. An unknown format no longer breaks a page.
- **Sverige page and filters (FR3):** `/sverige` beside EU, and filters for coverage area, topic and language that combine and live in the address.
- **Profile language (FR4):** each contributor has a stored language, Swedish for all existing ones.
- **Ad placement and period (FR5):** enforced by the database policy and checked again in the function.
- **Moved criteria (FR6.1):** in seven epic files, with a reference in both stories.

## Files created or changed

- **Created:** `supabase/migrations/20261215120000_finish_partial_stories.sql`, `supabase/tests/finish_partial_stories.test.sql`, `src/components/ArticleLabels.tsx`, `src/components/SelectFilter.tsx`.
- **Changed:** the `articles` function and its handler; `src/domain`, `src/resources`, `src/i18n`, `src/hooks`, `src/components`, `src/pages` and `src/app` with their tests; `src/test/factories.ts`; the Cypress tests and their data; `.github/workflows/ci.yml`; `supabase/README.md`; EPIC-01, 02, 04, 05, 06, 08 and 09.

## Key decisions

- The filter options come from a database function, because reading them through the API stops at its row limit.
- Seven menu items fit at 1280 px with smaller gaps and without the tagline between 1280 and 1439 px. The menu button still appears only below 1280 px.
- Format chips scroll sideways in one row below 1280 px, so the list does not jump when they load.
- Names that were not in the requirements: the filters "Område / Ämne / Språk" ("Area / Topic / Language"), the plural "lägesrapporter", the Sverige page description and the "no matches" texts.

- **Phone header (step 21, found by CI):** the gap between the language switch and the menu button is 4 px on phones instead of 10. The header then fits a 320 px screen where the scrollbar takes 15 px.

## Tests

| Check | Result |
|---|---|
| Lint and type check | Pass |
| Unit tests | Pass: 218 tests, 97.97% line coverage (floor 80%) |
| Production build | Pass |
| Cypress | Pass: 57 of 57, locally and in CI after step 21, including accessibility at 390 and 1440 px |
| Lighthouse | Pass: largest contentful paint at most 2,133 ms (limit 2,500), layout shift at most 0.001 (limit 0.1) |

`ArticleLabels.tsx` and `components.test.tsx` were reformatted after Cypress, Lighthouse and the build. Lint, type check and unit tests passed again afterwards.

The unit tests do not start on this machine's Node 22.14.0, because jsdom 31 needs 22.22.2 or later. They ran with a temporary workaround that is now removed.

### Written but not executed as intended

- **Database tests:** they need Docker, which is not used on this machine. They passed on Supabase in CI, 36 of 36.
- **The function against a real Supabase API:** only its outgoing requests were checked.
- **The check after deploy in `ci.yml`:** it runs only after a release.

## Deviations from the plan

- `AdCard` and `ContributorCard` also got minimum heights, so they match a news card that grows beside them.
- Two phrases in `supabase/README.md` that claimed sample content in "every format" were corrected.

## Left to do

- **FR6.2 and FR6.3:** ticking criteria and changing story status follow the project's story lifecycle rule: ✅ Done once this build is approved, 🚀 Deployed after the release.
- **Release rule:** give no article a new format until the new site is live. To roll back, take the site first and then the function.

## Known points

- In English, an editorial's article page shows "Editorial" twice, as format and as origin. Both names are from the approved requirements.
- The link to the other side on an article page does not show that article's origin.
- The author box on the article page marks role and biography with the interface language. FR4.2 covers only the profile page.
- `supabase/README.md` still says that `author_name` was dropped, which is wrong but out of scope.
