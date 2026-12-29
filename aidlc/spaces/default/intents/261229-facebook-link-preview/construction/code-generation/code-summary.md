# Code summary: the preview of links shared on Facebook (US-0002)

## What changed

| File | Change |
|---|---|
| `src/preview/edge.ts` | A request with a `Range` header is passed on as a copy without it, so the whole page is fetched and gets its preview. Other requests go on as before. `/torgny-wordmark.svg` no longer passes the function, so it can still be fetched in parts |
| `src/preview/linkPreview.ts` | Every preview has a `twitter:image`, the same address as `og:image` |
| `src/preview/edge.test.ts` | Regression test (an article and the front page), a test for when the article cannot be fetched, and the logo among the excluded addresses |
| `src/preview/linkPreview.test.ts` | `twitter:image` equals `og:image` |
| `.github/workflows/ci.yml` | After a deployment, the front page and the newest article are also asked for with `Range`. Status 200, a title, an image and the same image for X are required |
| `.github/workflows/monitor.yml` | The scheduled preview check asks with `Range` and requires status 200, the title and a `twitter:image` |
| `docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md` | US-0002's last criterion says which links are fetched again and that X is checked by hand |

## Decisions

- The header is removed only when it is there. That keeps the change away from ordinary readers.
- A 206 answer is not accepted as a page, because it may hold only a part of the file.

## Test results

- This work's tests: 62 passed in 3 files (59 before the change). Types, lint, formatting and the function's bundle pass.
- With the old behaviour put back, the regression tests fail with "expected 206 to be 200". The fix was then restored.
- The two live checks were run against a local server: they pass with the fix, and fail with their own message for the old behaviour, a missing title, a missing image and a missing `twitter:image`. The check after a deployment also fails when the two images differ; the scheduled check does not compare them.

## Not run in this step

- The full test suite and its coverage: run in Build and Test.
- The live checks against the real site: they need the deployment. Only they can show whether Netlify honours the removed header, because the local server is not Netlify.
- The checks by hand in Facebook's Sharing Debugger and on X: after the deployment.

## Deviations from the plan

None.
