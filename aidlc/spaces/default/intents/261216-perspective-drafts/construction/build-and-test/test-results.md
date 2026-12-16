# Test results

Run on 2026-12-16: on this computer with Node 22, and in CI on draft pull request 22, run 49770831796. Both tested this work together with main, including the link previews and the editorial on the homepage, which were merged while this was built. Nothing was deployed.

**Outcome: everything passes**, also against a real Supabase. The AI service has not been called.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom and Node, locally and in CI | 892 in 56 files | 892 | 0 | 0 |
| Cypress | A real browser engine, locally and in CI | 125 in 9 files | 125 | 0 | 0 |
| Database tests (pgTAP) | Supabase with Postgres 17 in CI, and PGlite locally | 373 in 8 files | 373 | 0 | 0 |
| The whole chain | Supabase in CI | 9 in 2 files | 9 | 0 | 0 |
| Lighthouse | Chrome, mobile, locally and in CI | 3 pages | 3 pages | 0 | 0 |
| `npm audit` | Locally | - | No known vulnerabilities | - | - |

The full unit run includes the files in `unit-test-instructions.md`. One local browser run stopped before its first test because the site had not been built. It passed after the build.

## Added in this stage

No test ran the new function outside Node. `feed.integration.test.ts` now:

- calls the real `write-draft` function, which starts in Supabase's own runtime, refuses a call without a sign-in, and tells a signed-in editor that the writer is not set up
- follows a draft from the request, through the real database, to an article that an editor publishes and a reader gets with the AI mark and its source. A stand-in takes the AI service's place, and the function's logic runs in Node there

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines: 96.76% of lines, 91.84% of branches.

## Page speed

Median of three runs in CI. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,882 ms | 0 |
| An article | 2,479 ms | 0 |
| `/eu` | 753 ms | 0.001 |

The article page passes with 21 ms to spare, about the same as before this work.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| A draft by the real AI service | No key is set, and the editorial line is not approved. No automatic test may call it (NFR8) | The first real draft, after the release |
| The release itself | Needs a release | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
