# Test results

Run on 2026-12-15, locally with Node 22 and in CI run 49577127645 on draft pull request 10, commit d822c3f. Nothing was deployed.

**Outcome: everything passes.** This includes the first run of the tool against a real Supabase.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom, locally and in CI | 542 in 36 files | 542 | 0 | 0 |
| The command in `unit-test-instructions.md` | jsdom, locally | 357 in 20 files | 357 | 0 | 0 |
| Cypress | a real browser engine, locally and in CI | 95 in 8 files | 95 | 0 | 0 |
| Database tests (pgTAP) | Supabase in CI, and PGlite locally | 174 in 5 files | 174 | 0 | 0 |
| The tool with sign-in, database and file storage | Supabase in CI | 3 | 3 | 0 | 0 |
| Lighthouse | Chrome, mobile, in CI | 3 pages | 3 pages | 0 | 0 |

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines.

| Lines | Statements | Branches | Functions |
|---|---|---|---|
| 95.79% | 94.26% | 91.05% | 94.45% |

## Page speed

Median of three runs in CI. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,846 ms | 0 |
| An article | 2,479 ms | 0 |
| `/eu` | 754 ms | 0.001 |

The article page passes with 21 ms to spare. It measured 2,328 ms before this work. The reason has not been investigated. The script that readers load grew by about 2.3 kB compressed.

## Security review

A separate reviewer read the code and attacked the database in a local stand-in, as a visitor, an ordinary account, a removed editor and an editor. Nobody but a current editor could read or change editorial content. `npm audit` found no known vulnerabilities.

| Finding | Severity | Outcome |
|---|---|---|
| M1 A stranger can register an editor's address while sign-up is open, and be made an editor by mistake | Medium | Fixed in `add_editor` and `supabase/README.md`. Sign-up must also be closed and the list of users checked before release |
| L1 An editor who changed their address cannot be removed by the old one | Low | `supabase/README.md` shows how |
| L2 A published text full of stars could freeze the reader's browser | Low | Fixed, with a test |
| L3 The protection against being shown inside another site could be bypassed | Low | Fixed for the whole site |
| L4 The id of a hidden opposing article can be read | Low | Accepted: nothing but the id. Written down in `supabase/README.md` |
| L5 A refused value could put a draft in the database log | Low | Fixed, with a test |
| L6 Package installation in the deploy job can read the Supabase secrets. Existed before | Low | Open, for Deployment Pipeline |

The fixes were not reviewed a second time by the reviewer. They are covered by tests, except L1, L3 and L4.

## Failed on the way

- **CI run 49574616714:** a database test compared two texts with different sorting rules. The fault was in the test.
- **Commit 9ec092f** had a test that expected the old error code. It was corrected in d822c3f.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| The release check for `/redaktion`, the monitor and the headers | Need a deployed site | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
