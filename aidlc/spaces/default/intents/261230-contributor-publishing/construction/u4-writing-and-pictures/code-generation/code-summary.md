# Code Summary: Writing and Pictures (U4)

A contributor adds their own pictures, sees a preview with what is not saved yet, has a complete list of texts, and can delete a draft that has never been public. Nobody but the contributor, and the editors while they hold the text, can open a picture before the text is public. Nothing has been released.

- Branch: `us-0201-contributor-publishing`, last commit `709ed86`
- Draft pull request: https://github.com/tochman/torgny/pull/44

**The full test suite was not run on this computer. It is left to Build and Test**, as the product owner decided. GitHub runs it on every push.

## Files Created

| Part | Files |
|---|---|
| Database | `supabase/migrations/20261231120000_contributor_pictures.sql` |
| Database tests | `supabase/tests/contributor_pictures.test.sql` |
| The function | `supabase/functions/pictures/index.ts` and `deno.json`; `picturesHandler.ts` and `picturesRepository.ts` in `supabase/functions/_shared/`, each with a test |
| The site | `src/components/pictureAddress.ts` |
| The tool | in `src/editorial/`: `PrivatePictures.tsx` and `DeleteTextDialog.tsx`, each with a test |
| Browser test | `cypress/e2e/contributor-pictures.cy.ts` |

## Files Changed

| Part | Files |
|---|---|
| The contributors' pages | in `src/editorial/`: `WriteTextPage.tsx` and `MyTextsPage.tsx` with their tests, `WritingParts.tsx`, `ContributorPages.tsx` |
| Pictures and preview in the tool | in `src/editorial/`: `BodyField.tsx` and `ArticlePreview.tsx` with their tests, `ImageUpload.tsx`, `VersionsDialog.tsx`, `EditorPages.tsx` |
| Before publication, and profiles | in `src/editorial/`: `publishCheck.ts` and `AccessSection.tsx` with their tests, `PublishPanel.tsx`, `ContributorDialog.tsx` |
| Shared in the tool | in `src/editorial/`: `contributorModel.ts`, `texts.ts`, `session.tsx` with its test, `sessionContext.ts`, `TermsToAccept.test.tsx` |
| Calls from the tool | in `src/resources/`: `contributorResource.ts` and `editorialResource.ts` with their tests, `accessResource.test.ts` |
| The site | `src/components/ArticleView.tsx` with its test, `TreatedImage.tsx`, `components.test.tsx`; `src/preview/edge.ts` and `linkPreview.ts` with their tests; `netlify.toml` |
| Other tests | `src/test/editorialFactories.ts`, `src/test/editorialRender.tsx`, `cypress/support/editorialStub.ts`, and in `supabase/tests/`: `contributorWriting.integration.test.ts`, `contributor_writing.test.sql`, `contributor_entry.test.sql`, `contributor_decisions.test.sql`, `editor_tool.test.sql` |
| Release, monitoring and instructions | `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`, `supabase/config.jsonc`, `supabase/README.md`, `scripts/articles-stub-server.ts`, `vite.config.ts` |

Nothing was deleted. All 67 files are in `source-manifest.json`.

## Main Decisions

- **The database decides each time who may open a picture.** The storage's rules and the function `pictures` ask the same database functions. Knowing an address gives no right.
- **Every refusal is the same**, so nobody can find out whether a picture exists.
- **Limiting rules protect the new storage.** Even a wide rule from another product in the shared storage does not open it.
- **The tool shows local copies.** It fetches a picture with the person's sign-in, once for each page, and lets it go when the page closes. The article view is only told where the file is, and loads nothing from the tool.
- **A new text is saved before its first picture**, and the page says so. If the save fails, nothing is uploaded.
- **Deleting is one step in the database.** The files are closed at once, since their text is gone, and are deleted the next night.
- **A deletion without an answer is looked up** before the page says anything.

## Tests and Results

GitHub, run 52932769402, commit `709ed86`:

| Job | Result | Numbers |
|---|---|---|
| Database tests (pgTAP) | Passed | 880 pgTAP tests in 22 files, 58 of them in the new file; 51 tests of the whole chain in 3 files, 7 of them new |
| Lint, type check, unit tests, build | Passed | 1745 tests in 102 files, 96.19% of the lines |
| Core Web Vitals (Lighthouse, mobile) | Passed | Limits unchanged. The article that is measured now has its pictures at `/bilder/` |
| End-to-end tests (Cypress) | Passed | 213 tests |
| Deploy | Runs only on `main` | |

On this computer:

| Command | Result |
|---|---|
| This part's own list of tests | 515 tests in 21 files passed |
| `contributor-pictures.cy.ts` | 8 of 8 passed |
| `contributor-writing.cy.ts` | 11 of 11 passed |
| `contributor-decisions.cy.ts` | 8 of 8 passed |
| `contributor-entry.cy.ts` | 7 of 7 passed |
| Lint and types | Clean |

Times in the whole chain on GitHub: add a picture 17 to 31 ms, show a picture 9, delete a text 5, the list 4. These are single measurements and not the 95 of 100 calls that NFR7.50 and NFR7.51 speak of.

What failed on the way:

- **The browser tests on GitHub failed** in runs 52930251820 and 52931491981 (20 tests), since the stand-in for the server lacked the new answers. They pass here with the last commit.
- **An older test proved nothing.** The one that said contributors have no picture button looked for a name that no button has. It now looks for the button itself, which this part adds.

## Written but Not Run

- **The new checks after a release** in `ci.yml`, and the two in `monitor.yml`. They run only against the live site. Only their syntax was checked.
- **The function `pictures` on Supabase's own servers, and the rule in `netlify.toml`.** The function has been called in the local Supabase on GitHub.
- **What the README says to try after the release.**

## Deviations from the Plan

1. **`vite.config.ts` is not in the plan.** The local preview server needed a rule for `/bilder/`, or Lighthouse would have got a page instead of a picture (ID R-02).
2. **`contributor_save` also stores the main picture**, its description and who took it. The plan's table does not name that function, but US2.3 needs it.
3. **Steps 11 to 13 were built together**, and their tests were run together.
4. **`pictures` answers HEAD as it does GET.**
5. **One statement was removed from `contributor_writing.test.sql`**: it said that deletion is refused, which it no longer always is. The new file tests every state.
6. **The hint about blank lines** that only contributors had is gone. They have a preview now, so the ordinary hint is right for them too.
7. **"Bilden kunde inte laddas upp. Försök igen."** is kept for an upload that fails. The design had other words.
8. **If the newer version is loaded from the question about deleting**, the page first asks whether unsaved changes may be replaced, as it does elsewhere.
9. **`contributor-entry.cy.ts` was also run**, since the stand-in it uses was changed.

NFR1.43 is not built: the NFR design replaced it. Anybody may ask for the cleaning, and it does nothing unless one is due.

The test of hidden information in a file uses a made-up mark at the end of the file, and a browser that makes WebP. A file with a real position, and a browser that can only make JPEG, have not been tried. The picture is drawn again in both cases.

## Open Before the Release

- **`TERMS_APPROVED` is still `false`.** Nothing may be merged before the terms are approved: the release would stop, and every release after it.
- **Room in the storage** that is shared with Fulcrum must be looked up. One text can have 50 pictures of at most 5 MB.
- **Saved copies at Netlify**, that pictures are saved for two minutes and that the headers get through, can only be seen on the live site.
- **Fulcrum's own rules for the storage** have not been tested. The test uses a made-up wide rule.
- **What was open after U3 still is**: the settings in the live Supabase project, what a contributor's account can do in Fulcrum, that the real e-mails arrive, and the privacy policy.
- **The parts that remain** (U5 and U6): taking down a published text, and e-mail about decisions. Until U5, a text that has been published can be corrected, and a picture taken out of it, but the text cannot be taken down.
