# Code summary: related content, search and the About page

All 23 plan steps are built. The code is in draft pull request 8. Nothing is merged or deployed.

## What was built

- **Related content (FR1, US-0506):** "Läs vidare" / "Read on" under each article, with up to three articles and up to three other contributors on the topic. It is left out when there is nothing to show or the request fails.
- **Search (FR2, US-0502):** `/sok` searches articles and contributors, with filters for format, area, topic and language. The search and its filters are in the page address.
- **About page (FR3, FR4, US-0110):** `/om-torgny` with the approved texts in both languages and a contact section. "Om Torgny" and "Kontakt" in the footer are now links.
- **Removed (FR5):** the subscribe, account and Följ buttons, and every "Kommer snart" / "Coming soon".
- **New pages start at the top.** Back and forward return to where the reader was.
- **Release check and monitor (NFR7):** both cover the new pages and requests.
- **Moved criteria and decisions (FR6.1–FR6.3):** in EPIC-01, 05, 08 and 10.

## Files

- **Created:** `supabase/migrations/20261215150000_reader_discovery.sql`, `supabase/tests/reader_discovery.test.sql`, `src/app/contact.ts`, `src/pages/SearchPage.tsx`, `src/pages/AboutPage.tsx`, `src/components/RelatedContent.tsx`, `SearchForm.tsx`, `ArticleFilters.tsx` and `ContributorLink.tsx`, `src/hooks/useArticleFilters.ts` and `useScrollToNewPage.ts`, three unit test files, `cypress/e2e/about.cy.ts` and `search.cy.ts`.
- **Changed:** the `articles` function and its handler; `src/app`, `src/components`, `src/domain`, `src/i18n`, `src/pages` and `src/resources` with their tests; the Cypress tests and their data; `.github/workflows/ci.yml` and `monitor.yml`; `supabase/README.md`; `docs/FEATURES.md` and EPIC-01, 05, 08 and 10.
- **Deleted:** `src/components/ComingSoonControl.tsx`.

## Key decisions

- The database does the searching and ranking. A more important field always outranks all less important ones together.
- There is no search index yet. With 500 long articles, a one-word search took 81 ms in a local test. The migration says when and how to add one.
- The search text is not written to the function log or the browser console.

## Changed after approval

Both changes were asked for by the product owner on 2026-12-15, before the release.

- **Related content loads later:** it is loaded when the reader comes within 600 px of the end of the article, through the new hook `src/hooks/useNearScreen.ts`. Before, it competed with the article's main image and the page missed its speed limit in CI.
- **Contact address:** `torgny-magasin@auctum.se` replaces the placeholder.

## Tests

These are the results when the build was approved. Later results are in `../build-and-test/test-results.md`.

| Check | Result |
|---|---|
| Lint and type check | Pass (run again after the build was handed over) |
| Unit tests | Pass: 278 tests (run again after the build was handed over), 98.8% line coverage (floor 80%) |
| Production build | Pass, with placeholder values |
| Cypress | Pass: 80 tests, including accessibility at 390 and 1440 px |
| Lighthouse, existing pages | Pass: largest contentful paint at most 2,406 ms (limit 2,500), layout shift 0 (limit 0.1) |
| Lighthouse, new pages | Pass: at most 754 ms, layout shift at most 0.010. Measured once with a temporary setup; CI does not measure them |
| Migration and database tests | Pass: 34 of 34 new checks, in a local stand-in database (PGlite) |

The existing pages were measured before the last edit, which only changed the size of the About title.

### Not run

- **The database tests on real Supabase:** they need Docker, which is not on this machine. CI runs them.
- **The function in Deno against a real database:** only type checked. The release check is the first real test.
- **Search time on the live site (NFR3, at most 1,000 ms):** the release check prints it, but does not fail if it is slower.

## Deviations from the plan

- A third database function, `search_words`, decides what counts as a word, so "och/eller" and "COVID-19" are found by their parts.
- The function refuses a search text together with a contributor filter. The site never sends both.
- The search page has its own "no hits" texts and a "Rensa filtren" button. These and the other small search texts were not in the approved requirements.
- The About title is smaller on phones than other page titles, so that the page does not jump while loading.

## Left to do

- **Story status (FR6.4):** ✅ Done when this build is approved, 🚀 Deployed after the release.

## Known points

- The search text is part of the page address, so the web host's access logs may contain it.
- The article page has about 130 ms left to its speed limit, the same as without this work.
- Screen readers are not told the language of a related contributor's role.
