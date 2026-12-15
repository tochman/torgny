# Code summary: the editor tool

All 27 plan steps are finished. Step 23, the test against a real Supabase, ran in CI after the build was approved, and passed. The code is in draft pull request 10. Nothing is merged or deployed.

## What was built

- **Sign-in (FR1):** `/redaktion` with e-mail and password. One role, editor, which an administrator gives and takes away in Supabase. The database checks the role at every request.
- **Article list (FR2):** every article with its state, a filter and a search in headlines.
- **Writing (FR3, FR4, FR5):** all fields, formatting buttons, image upload, a warning for unsaved text, and a refused save when somebody else has changed the article.
- **Preview (FR6):** the same view as readers get, also for unsaved text.
- **Publishing (FR7):** now or at a chosen Swedish time, update, discard changes, and unpublish. Everything that is missing is listed at once.
- **Contributors (FR8):** list, add and change.
- **Record (FR9):** who did what and when, with a copy of every published version.
- **Article text:** bold, italics, links and lists are shown on the public site.
- **Release check and monitor (NFR9):** both look for the sign-in form. The release check also confirms that a visitor is refused the editorial list.

## Files

- **Created:** `supabase/migrations/20261216090000_editor_tool.sql`, two test files in `supabase/tests/`, everything in `src/editorial/`, `src/resources/editorialClient.ts` and `editorialResource.ts`, `src/lib/backGuard.ts`, `src/styles/editorial.css` and `public.css`, `cypress/e2e/editor.cy.ts` and its stand-in for Supabase, `vitest.integration.config.ts`, `tsconfig.integration.json`.
- **Changed:** `src/main.tsx`, `src/app/App.tsx`, `src/domain/articleBody.ts`, `src/components/ArticleView.tsx`, `src/pages/ArticlePage.tsx`, `netlify.toml`, the CI and monitor workflows, `supabase/README.md`, `config.jsonc` and `seed.sql`, `docs/FEATURES.md`, EPIC-04 and EPIC-06.

## Key decisions

- Drafts are in a part of the database that the API does not expose. `public.articles` only receives a text when it is published or scheduled.
- The browser calls database functions with the editor's own sign-in. There is no service key and no new server function.
- A scheduled article becomes public through the read rule, without a background job.
- Readers do not load the tool's code.

## Found and fixed when the build was checked

- **Missing spacing in the tool:** `editorial.css` refers to `app.css`, and so also followed the line there that leaves out the tool's folder. Classes used only in the tool were missing from the build. That line is now in `public.css`. A browser test covers it.
- **Squeezed author box:** an author without a portrait got a box 96 px wide. This fault was already on the live site, in three articles by Torgnys redaktion. It is fixed with a browser test, and reaches readers with this release.

## Changed after approval

From the security review, during Build and Test on 2026-12-15:

- `editorial.add_editor` refuses an account that is not confirmed, and says when the account was created.
- A save with a value that the database refuses no longer puts the text of the draft in the database log.
- A text full of stars or spaces can no longer freeze the reader's browser.
- No page on the site can be shown inside another site. Before, this covered only `/redaktion` in exactly that spelling.
- `supabase/README.md`: how to avoid giving access to an account that a stranger registered, and how to see who has access.

Also: one database test compared texts in a way that only failed on a real Supabase, and was corrected.

## Tests

These are the results when the build was approved. Later results are in `../build-and-test/test-results.md`.


| Check | Result |
|---|---|
| Lint, type check, build | Pass |
| Unit tests | Pass: 538 tests, 95.8% line coverage (floor 80%) |
| Cypress | Pass: 95 tests |
| Lighthouse | Pass: largest contentful paint at most 2,283 ms (limit 2,500), layout shift at most 0.001 (limit 0.1). Measured before the author box fix |
| Database tests | Pass: 102 new checks, and the earlier ones, in a local stand-in database (PGlite). Run by the developer agent, not repeated |

In an earlier run the same day, the article page measured 2,447 to 2,462 ms. The figures vary between runs, so the margin to the limit is small.

### Not run

- **Sign-in, upload and refusals against real Supabase** (step 23): CI runs them.
- **The new release check, the monitor and the Netlify headers:** they need a deployed site.
- **Firefox and Safari:** only Chromium has been tried.

## Deviations from the plan

- `src/lib/backGuard.ts` is loaded on public pages too. The back button otherwise threw away unsaved text, because the router reacted first.
- The release check only warns if the Netlify headers are missing.
- Fields have length limits, and a time can be at most ten years ahead.

## Left to do

- A separate security review of sign-in and permissions, before the release.
- In Supabase, before anyone uses the tool: close public sign-up and create the first editor account. EPIC-04 already says that sign-up is closed, which is true only after this.
- Story status: ✅ Done when the build is approved, 🚀 Deployed after the release.

## Known points

- Articles entered directly in the database are not in the tool until an administrator runs `editorial.import_articles()`.
- An uploaded image can be seen by anyone with its address, also before the article is published.
- The sign-in is kept in the browser's storage, so a script injected into the site could read it. Part of the security review.
- A rollback must not restore the old read rule, which would show scheduled articles at once. See `supabase/README.md`.
