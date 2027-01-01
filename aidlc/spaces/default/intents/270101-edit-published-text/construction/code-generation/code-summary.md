# Code summary: changing a published text (US-0211)

## Files

| File | Change |
|---|---|
| `supabase/migrations/20270101090000_published_changes.sql` | New: two tables, five functions for writers and four for editors, and what taking down, removing access, the nights, the pictures and the queue of e-mails do with a change |
| `supabase/functions/_shared/textMail.ts` | The three e-mails about changes |
| `src/editorial/ChangeTextPage.tsx`, `KeptChange.tsx`, `DeleteChangeDialog.tsx` | New: the writer's page for the change, and a change that is left when the text is taken down |
| `src/editorial/ReviewChangePage.tsx` | New: the editor's page, with the explanation, the differences, the question about a correction and the decision |
| `src/editorial/changeModel.ts`, `Comparison.tsx`, `TextFields.tsx` | New: shared by the two pages. The comparison and the fields were moved out of files that had them |
| Other files in `src/editorial/` | The list, the text's page, Inkommet, the history, the question before an access is removed, and the words in both languages |
| `src/resources/contributorResource.ts`, `accessResource.ts` | The calls for changes |
| `docs/guide/guide.html`, `capture.cy.ts`, `shots/`, `public/guide/skriva-for-torgny.pdf` | A new page 20 on how a published text is changed, and the limits. 24 pages, 6.1 MB |
| `docs/guide/script.md`, `subtitles-en.md`, `voice/`, `public/guide/film-4.*`, `src/components/guideFiles.ts` | Malin's new passage in film 4, its subtitles and its length, 50 seconds |
| `.github/workflows/ci.yml`, `supabase/README.md` | The check after a release also tries the nine new functions without sign-in. The database file is described |
| Tests | New: `published_changes.test.sql`, `published-changes.cy.ts`, and a test beside each of the two new pages. Changed: the tests beside the changed files, and four older database tests |

No new packages.

## Key decisions

- Readers' text is touched in one place only: when an editor publishes the change. The correction is saved in the same step, so both are published or neither.
- A change that waits when the text is taken down goes back to the writer, who can read, copy and delete it.

## Deviations from the plan and the mockups

- The limits under the headline and the standfirst are the real ones, 300 and 2,000 characters. The mockup said 200 and 500.
- An editor who leaves adjustments unsaved is asked about them before the decision.
- An editor who adjusts a change can upload a main picture, but not choose one from Wikimedia Commons.
- The e-mail about a published change has the article's address.
- The history of changes is also shown on the article's page in the tool.
- Words that the mockups lacked were written in the same style, in both languages.
- A picture that is replaced within a change is deleted by the ordinary cleaning at night.
- The guidebook got a page of its own about changes, because the chapter's only page was full. Chapters 10 and 11 begin one page later.
- Two things were added that the plan did not name: the check after a release, and the description in `supabase/README.md`.

## Tests

| Check | Result |
|---|---|
| This work's unit tests | 923 of 923, in 53 files |
| The guidebook's tests, after the new page | 9 of 9 |
| Browser tests: changes 12, writing 11, after the decision 6, leaving 6, decisions 8, pictures 8 | all passed. After the decision and decisions ran before a last small change of a button's style |
| The new database tests, in a local PostgreSQL 17 with stand-ins for Supabase's own parts | 59 of 59 |
| The same after Step 20, with rows compared in the same way as on GitHub | 59 of 59 |
| The other 24 files with database tests, in the same way | 23 passed. `perspective_drafts.test.sql` fails there on unchanged code too, because a stand-in writes numbers differently |
| Types and lint | clean |

The changed pages of the guidebook and pictures from the whole of film 4 have been looked at. The product owner was asked to listen to the new passage.

## Corrected after the first run on GitHub

`published_changes.test.sql` stopped there, because it compared PostgreSQL's own table names with ordinary text without saying which sorting rules apply. It now does, with `collate "default"` on two columns. Only the test changed.

## Not run

- The database tests in real Supabase, with its storage, schedule and e-mail queue. There is no Docker on this computer, so GitHub runs them with the pull request.
- Two people who decide or save at exactly the same time, real e-mails, a screen reader, and Firefox.
- The full unit suite with coverage, and the other browser tests. Build and Test does that.

The product owner approved the tool, the e-mails, the guidebook and film 4 with Malin's passage on 2027-01-01. The story's criteria are ticked in `docs/epics/EPIC-02-contributor-publishing.md` when all tests have passed.
