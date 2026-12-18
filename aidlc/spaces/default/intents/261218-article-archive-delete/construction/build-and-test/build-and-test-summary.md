# Build and Test Summary: archive, restore and permanent delete (US-0612)

## Status

- **Build:** success.
- **Lint and type check:** pass.
- **Unit and component tests (Vitest):** 963 of 963 pass, with 96.79% line coverage.
- **Database tests (pgTAP):** written (28 new tests, plus the updated `editor_tool.test.sql`) but **not run**. They need Docker, which this machine does not have. They run in CI on a pull request.

## Test types

- Unit and component tests (Vitest with jsdom): client data access, the article list, the edit page and the publish panel.
- Database tests (pgTAP): archive, restore, delete, refusals, the record, images, addresses and the administrator right.
- Minimal test strategy: no extra integration, performance or security instruction files.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1-build | build-instructions.md | `npm run build` succeeds | Exit 0 | test-results.md, Build | build-and-test | Met |
| T2-lint-types | unit-test-instructions.md | `eslint` and `tsc` report no errors | Exit 0 for both | test-results.md, Checks | build-and-test | Met |
| T3-unit-tests | Testing Contract (Minimal): one test per requirement; existing suite green | All Vitest tests pass | 963/963 pass | `npm run test:coverage`, test-results.md | build-and-test | Met |
| T4-coverage-floor | `vitest.config.ts` thresholds (80% lines, whole project) | ≥ 80% lines | 96.79% lines | `npm run test:coverage` coverage summary | build-and-test | Met |
| T5-db-tests | unit-test-instructions.md, "Database tests"; Testing Contract (FR1–FR5, NFR1 tested in the database) | `supabase test db` passes, including `article_archive.test.sql` and `editor_tool.test.sql` | Not run (no Docker here) | CI run on a pull request (pending) | build-and-test (via CI on a pull request) | Unverified |
| T6-ci-before-merge | Testing Contract CI obligation | Selected tests run in CI before merge | Not applicable | The plan runs no CI Pipeline (ci-pipeline is SKIP) | n/a | N/A |

The editor-tool behaviour was checked in jsdom, not in a real browser.

## Readiness

- **Build-ready:** yes.
- **Test-ready:** the Vitest suite is green. The database tests still have to run in CI.
- **Deployment-ready:** not yet. T5 is Unverified until CI runs the database tests, and the migration only reaches production through a push to `main`, which deploys.

## Known limitations

- The database tests can run only in CI. The way to run them without deploying is a pull request: CI runs `supabase test db` on a pull request and deploys only on a push to `main`.
- Locally, Vitest needs the zstd shim because of the Node version on this machine.
- No real-browser (Cypress) journey covers archive or delete.
