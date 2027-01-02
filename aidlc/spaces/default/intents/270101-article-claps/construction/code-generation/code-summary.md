# Code summary: clapping for an article (US-0311)

## Files

| File | Change |
|---|---|
| `supabase/migrations/20270102090000_article_claps.sql` | New: three tables, three functions for the server, two for editors, and the hourly job that deletes the counts for addresses |
| `supabase/functions/claps/`, `_shared/clapsHandler.ts`, `_shared/clapsRepository.ts`, `supabase/config.jsonc` | New: the function `claps`, which checks every call and hashes the address |
| `src/components/ArticleClaps.tsx` | New: the icon, the total and the bubble. In `src/pages/ArticlePage.tsx`, between the article and "Spara artikeln" |
| `src/lib/clapMemory.ts`, `src/resources/clapsResource.ts`, `src/resources/supabaseClient.ts` | New: what the browser remembers, and the calls. A second client sends calls that go on when the reader leaves the page |
| `src/editorial/ClapsSection.tsx`, `ArticleEditPage.tsx`, `model.ts`, `texts.ts`, `src/resources/editorialResource.ts` | The editor's switch |
| `src/i18n/dictionaries.ts`, `src/i18n/language.ts`, `src/styles/app.css` | The words in both languages, a comment, and the icon's movement |
| `src/domain/privacyPolicy.ts` | Version 4, marked as not approved |
| `.github/workflows/ci.yml`, `monitor.yml` | The release stops without the key, deploys `claps` and checks it. The monitor asks it too |
| `supabase/README.md` | How the key is made, what each error means, how claps are checked and removed, and rollback |
| `cypress/support/`, `scripts/articles-stub-server.ts` | The stand-ins answer `claps` |
| Tests | New: `article_claps.test.sql`, `clapsHandler.test.ts`, `clapMemory.test.ts`, `clapsResource.test.ts`, `ArticleClaps.test.tsx`, `ClapsSection.test.tsx`, `article-claps.cy.ts`. Changed: see below |

No new packages.

## Key decisions

- The claps belong to the public row of the article, which stays when the article is taken down or archived. The switch belongs to the editor's working version.
- An hour's count for an address is deleted by the first run after it is 23 hours old, so none is ever 24 hours old.
- The number is written in the browser's memory when it is sent, and the last confirmed one is put back if the call fails. Claps that are sent while the reader leaves are therefore remembered.
- "Ångra" waits for a call that is under way, takes the claps back on the server, and then forgets the code.
- An editor cannot change the switch for a text that its writer still has, as for the editor's other functions.

## Deviations from the plan and the mockups

- `contributor_writing.test.sql` was also changed. It lists every function that an editor must not be able to use on a writer's text.
- `readToTheEnd` in `article.cy.ts` scrolls a little further than before. The row with claps moved what is loaded near the end just below the small screen, and Cypress' frame ignores the margin that loads it early in a browser. What the tests require is unchanged.
- `privacy.cy.ts` and `session.test.tsx` were changed for the new version of the policy, and for the new call on the editor's page.
- One text is not in the mockups: "Inställningen för applåder kunde inte hämtas." / "The setting for claps could not be loaded."
- The check after a release also tries `claps_take_back` and `editorial_set_claps` without sign-in.

## Tests

| Check | Result |
|---|---|
| Unit tests: this work's own, and the files that it touches | 402 of 402, in 15 files. 86 of them are in the five new files |
| Browser tests: claps 8, article 40, shell 12, reading list 8, privacy 5 | all passed |
| Browser tests: the editor tool | 17 of 18. "Publishes by keyboard alone" fails at line 122, where an arrow key should change a closed list. It has failed on macOS since earlier work, and passed in CI then |
| The new database tests, in a local PostgreSQL 17 with stand-ins for Supabase's own parts | 42 of 42 |
| `editor_tool` and `contributor_writing`, in the same way | 104 of 104 and 76 of 76 |
| 30 calls at once from one address, each with 50 claps, in the same way | 20 saved, 10 refused, 1,000 claps in all |
| Types and lint | clean |

`leaving.test.sql` failed 1 of 72 once in that local database, and passed the three times after. Its test 24 compares rows without an order.

## Not run

- The database tests in real Supabase. There is no Docker on this computer, so GitHub runs them with the pull request.
- Lighthouse (NFR2), the full unit suite with its coverage (NFR7), and the other browser tests. Build and Test, and GitHub, do that.
- The function `claps` in Supabase. Its logic is tested, but not the small file that starts it, and not that Supabase passes on the reader's address (A1). The release checks both after the functions are deployed and before the site is, so a site with claps that do not work is never released.
- The new steps in `ci.yml` and `monitor.yml`. Only their form has been checked.
- A screen reader, Firefox, and Safari.

## Before the release

1. Done on 2027-01-02: the product owner approved version 4 of the privacy policy, and `PRIVACY_APPROVED` is `true`. If the release is later than that day, `appliesFrom` is changed.
2. Done on 2027-01-02, at the product owner's request: `CLAP_ADDRESS_KEY` is set in Supabase.
