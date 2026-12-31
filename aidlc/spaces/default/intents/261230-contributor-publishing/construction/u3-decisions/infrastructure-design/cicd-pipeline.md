# From Code to the Live Site: Decisions (U3)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-07 are the findings from the review of the NFR design, in the order they stand there.

**This part is not released by itself.** It is pushed to the same draft pull request and reaches the live site with the other parts.

## While It Is Built

The product owner decided on 2026-12-31 that only a part's own tests are run while it is built. The whole suite is run in Build and Test, after part 6.

| When | What is run |
|---|---|
| After each layer, on this computer | The test files of the files that were changed |
| When results from the database are needed | A push. Only the job for the database is waited for |
| Before the part is approved | The approved check: everything is pushed, and the job for the database is green |

A push starts all four jobs by itself. The other three are read if they are done, and are not waited for.

## What Is Added to the Jobs

| Job | What is new |
|---|---|
| Lint, types, unit tests, build | Tests of the pages and the calls |
| Cypress | A file for this part: return, decline, take back, somebody was first, a profile. In both languages and at 320 px |
| Lighthouse | Nothing |
| Database tests | A pgTAP file for this part. The first slice's file is changed where everything about a contributor's article was refused |

## The Test of the Whole Chain

It is added to `contributorWriting.integration.test.ts`, against the real local database, through the tool's own calls.

1. A contributor submits, an editor changes and returns, the contributor sees the comment and the changes, and submits again. The article keeps its address.
2. The profile is written, and a visitor cannot see it in any public answer. The text is published, and the visitor sees the text and the profile.
3. The text gets a time instead. The visitor sees neither before it, and both after.
4. Two editors decide at the same moment: return and publish, publish and publish, publish and set a time.
5. A contributor takes back while an editor publishes.
6. Two texts by one contributor get their times at the same moment. The profile has the earlier one.
7. A profile is connected while another text by the same person is published, 20 times, without an error.

## The Release

| Step | Addition |
|---|---|
| Check after the release | The new functions are refused without a sign-in |
| Check after the release | `bart-ketling` still opens, as a page and from the function. It is already checked |

**Added to what the test person and an editor try after the release:** return a text, submit it again, and decline it. Nothing is published in this test, since a text that has been public cannot be deleted by everybody.

## Going Back

As in the first slice: the site first, then the functions, and the database stays. The instructions name all three migration files.

## Assumptions & Open Questions

None.
