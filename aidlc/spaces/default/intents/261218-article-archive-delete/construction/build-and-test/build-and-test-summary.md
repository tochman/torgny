# Build and Test Summary: archive, restore and permanent delete (US-0612)

## Status

- **Build:** success.
- **Lint and type check:** pass.
- **Unit and component tests (Vitest):** 963 of 963 pass, with 96.79% line coverage.
- **Database tests (pgTAP):** pass in CI on pull request #27. That covers the 28 new tests and the updated `editor_tool.test.sql`. This machine has no Docker, so they ran in CI.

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
| T5-db-tests | unit-test-instructions.md, "Database tests"; Testing Contract (FR1–FR5, NFR1 tested in the database) | `supabase test db` passes, including `article_archive.test.sql` and `editor_tool.test.sql` | All pass (second run; the first run failed 1 of 104 in `editor_tool.test.sql`, fixed) | CI on pull request #27, run 50261676639, job "Database tests (pgTAP)" | build-and-test (via CI on a pull request) | Met |
| T6-ci-before-merge | Testing Contract CI obligation | Selected tests run in CI before merge | Not applicable | The plan runs no CI Pipeline (ci-pipeline is SKIP) | n/a | N/A |

The editor-tool behaviour was checked in jsdom, not in a real browser.

## Readiness

- **Build-ready:** yes.
- **Test-ready:** yes. Vitest is green locally and in CI, and the pgTAP tests pass in CI.
- **Deployment-ready:** yes. Merging pull request #27 into `main` deploys the migration and the site.

## Known limitations

- The database tests can run only in CI, never on this machine.
- Locally, Vitest needs the zstd shim because of the Node version on this machine.
- No real-browser (Cypress) journey covers archive or delete.
