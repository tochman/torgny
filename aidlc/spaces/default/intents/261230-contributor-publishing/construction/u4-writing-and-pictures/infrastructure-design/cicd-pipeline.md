# From Code to the Live Site: Writing and Pictures (U4)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-04 are the findings from the review of the NFR design, in the order they stand there.

**This part is not released by itself.** It is pushed to the same draft pull request and reaches the live site with the other parts.

## While It Is Built

Only this part's own tests are run, as decided on 2026-12-31. The whole suite is run in Build and Test, after part 6.

| When | What is run |
|---|---|
| After each layer, on this computer | The test files of the files that were changed |
| When results from the database are needed | A push. Only the job for the database is waited for |
| Before the part is approved | The approved check: everything is pushed, and the job for the database is green |

## What Is Added to the Jobs

| Job | What is new |
|---|---|
| Lint, types, unit tests, build | Tests of the pages, the calls, `pictures`, the article view with another address, and link previews |
| Cypress | A file for this part: pictures, preview, list, delete. In both languages and at 320 px |
| Lighthouse | An article whose main picture comes from `/bilder/`. It is run in Build and Test |
| Database tests | A pgTAP file for this part. The files of earlier parts are changed where pictures and deletion were refused |

## The Test of the Whole Chain

It is added to `contributorWriting.integration.test.ts`, against the real local database and storage. The function's own code is run in the test, with the real database and storage behind it.

1. A contributor adds a picture to a draft and opens it. A visitor, another contributor, an editor and a former editor cannot, directly or through `pictures`.
2. The text is submitted. The editor opens the picture. A picture that was taken away before is still closed.
3. The editor takes away one of two pictures and publishes. A visitor opens the one that is left and not the other.
4. The text has a time instead. The visitor cannot open the picture before it, and can after.
5. The contributor tries to replace, move and delete a file: as a draft, submitted and public.
6. A wide rule is added, as a visitor and as a signed-in person. Contributors' pictures stay closed.
7. A returned text with an article is deleted. Nothing with its rare word is left in any table. The cleaning deletes its files, and leaves those that are used.
8. Deleting and submitting at the same moment. Deleting while a profile is connected, 20 times.
9. Limits for a text and for a day, also after a draft is deleted.

## The Release

| Step | Addition |
|---|---|
| Deploy the functions | `pictures`, by name |
| Check after the release | A made-up address under `/bilder/` answers 404, with `X-Torgny-Pictures: none` and `no-store` |
| Check after the release | `contributor_delete` is refused without a sign-in |

**Added to what the test person tries after the release:** add a picture to a draft, look at the preview, submit, take back, and delete the text. When the first text with pictures is published, somebody looks at the headers of a picture once, and that the second request is answered from a saved copy.

## Going Back

The site first, then the functions, and the database and the storage stay. The instructions name all four migration files.

## Assumptions & Open Questions

None.
