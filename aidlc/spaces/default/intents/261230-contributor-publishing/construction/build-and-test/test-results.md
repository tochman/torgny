# Test Results: contributor publishing (US-0201)

Run on 2026-12-31, for the third time that day, after loop-back 2.

## Build

`npm run build`: success, here and in CI.

## Results in CI

Run 52984542462, commit `764c524`, pull request #44:

| Job | Result | Numbers |
|---|---|---|
| Lint, type check, unit tests, build | Passed | 1912 tests in 109 files |
| Database tests (pgTAP) | Passed | 1026 tests in 24 files |
| Tests of the whole chain | Passed | 89 tests in 3 files |
| Browser tests (Cypress, Electron) | Passed | 225 of 225 |
| Loading (Lighthouse, mobile) | Passed | Article 2.48 s, home 1.98 s, section 0.75 s. Layout shift 0 |
| Deploy | Skipped, as for every pull request | |

None failed.

## Results on This Computer

macOS, Node 22.24, commit `764c524`, apart from the browser tests. They were run here on `8d53ece`, before the corrections, and were not repeated here. On `764c524` all 225 passed in CI, and `privacy.cy.ts` also passed here.

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | No errors |
| `npm run typecheck` | 0 | No errors |
| `npm run test:coverage` | 0 | 1912 of 1912 |
| `npm run build` | 0 | Built |
| `npm run test:e2e:ci` | 2 | 223 of 225. See "Failures" |

Each part's own commands from `unit-test-instructions.md`, each run once on `764c524`. The tests are also in the full run. The command `npx vitest run`, which is in some of the files, is covered by it, and so are the parts' browser tests.

| Part | Exit code | Tests |
|---|---|---|
| First slice | 0 and 0 | 169 and 542 |
| Getting in | 0 and 0 | 204 and 424 |
| Decisions | 0 and 0 | 170 and 443 |
| Writing and pictures | 0 and 0 | 112 and 565 |
| After the decision | 0 and 0 | 71 and 473 |
| Leaving and personal data | 0, 0 and 0 | 30, 102 and 477 |

## Failures

Two older keyboard tests failed on macOS and passed in CI on Linux. Both are known from earlier work. The team's practice is that CI decides, so they do not count as failures.

| Test | Failed at |
|---|---|
| `editor.cy.ts`: "writes, formats, adds an image, previews and publishes by keyboard alone" | Line 122: a choice in a list did not become `sv` |
| `attitudes.cy.ts`: "is reached from the menu, and changed and saved by keyboard alone" | Line 64: a choice stayed at `neutral` instead of `leaning_positive` |

## Coverage

`npm run test:coverage` checks the floor of 80 % for the whole project.

| | Covered |
|---|---|
| **Lines** | **96.33 %** (5043 of 5235) |
| Statements | 95.04 % |
| Branches | 91.93 % |
| Functions | 95.09 % |

## Times in the Whole Chain

The slowest of each, in milliseconds, from the CI run:

| Action | Calls | Slowest |
|---|---|---|
| Invite | 1 | 13 |
| Choose a password | 1 | 66 |
| Accept the terms | 4 | 4 |
| Save a draft | 1 | 6 |
| 10 people save at once | 10 | 66 |
| Submit | 1 | 11 |
| Add a picture | 8 | 21 |
| Delete a text | 2 | 67 |
| Publish or set a time | 25 | 25 |
| Take down | 13 | 27 |
| The question before a removal | 1 | 57 |
| Remove access | 1 | 12 |
| The list of 1,000 articles | 1 | 127 |
| Two nights at once, with 100 texts | 1 | 155 |

## What Was Corrected in This Stage

Two targets for the nightly deletions had no complete test. Checks were added to `supabase/tests/contributorWriting.integration.test.ts`, and they pass in CI:

- The log line has only the kind, the id and the code (NFR7.119).
- The history of the runs is kept for 90 days (NFR7.118).

## Targets That Were Not Met, and Now Are

| Target | Cause | Correction |
|---|---|---|
| NFR4.31 | The policy does not mention texts that were accepted, never published and then declined | The policy says so, in both languages (`a3f6c3d`) |
| NFR4.18 | The job that gives up e-mails runs once an hour | It gives up after 71 hours (`55d284d`) |

Eleven targets are `Unverified`, since they need the live site. No change to the code can prove them earlier.

**Accepted by the product owner on 2026-12-31** ("Accept failure"): the 11 targets stay open until the release. They are listed in `build-and-test-summary.md`.

## Target Verification Matrix

One row for each target is in `build-and-test-summary.md`, under the same heading. That is the final table.

## Loop-Back Log

### Loop-back 1 — 2026-12-31T13:29:44Z

- **Diagnosis:** Two targets are not met. The privacy policy does not say that a text that was accepted, never published and then declined is always kept for 12 months (NFR4.31, u6-leaving-and-personal-data). The hourly job gives up an e-mail at its first run after three days, so an address can stay up to an hour longer than the policy says (NFR4.18, u5-after-the-decision).
- **Root-cause stage:** code-generation, for u5-after-the-decision and u6-leaving-and-personal-data.
- **Planned fix:** Give up after 71 hours instead of 3 days, in the two places in `20261231130000_after_the_decision.sql`, with a test at the limit. Add one sentence about these texts to the policy, in both languages, with a test.
- **Estimated impact:** Effort: small. Financial cost: none. Risk: low, since neither the migration nor the policy is released.
- **Decided by:** the product owner chose "Retry with fix" on 2026-12-31.
- **Result:** both corrected, reviewed and tested. NFR4.18 and NFR4.31 are met in CI run 52977452088.

### Loop-back 2 — 2026-12-31T14:25:52Z

- **Diagnosis:** The policy's point about declined texts gives 12 months for every declined text. A text that has been published is never deleted by itself, also when it is declined later. The next point says so, but the first can be misunderstood (review finding R-06, u6-leaving-and-personal-data).
- **Root-cause stage:** code-generation, for u6-leaving-and-personal-data.
- **Planned fix:** Add "Det gäller inte texter som har varit publicerade." and "This does not apply to texts that have been published." to that point, with the test.
- **Estimated impact:** Effort: small. Financial cost: none. Risk: low, since the policy is not released.
- **Decided by:** the product owner first chose "Accept failure", and then asked for the fix, on 2026-12-31.
- **Result:** corrected (`764c524`), reviewed and tested in CI run 52984542462. The review found one more unclear point of the same kind, about drafts and returned texts. It is in "Known Limitations" in `build-and-test-summary.md`.
