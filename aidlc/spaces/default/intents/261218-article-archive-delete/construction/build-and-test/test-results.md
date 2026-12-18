# Test Results: archive, restore and permanent delete (US-0612)

Run on 2026-12-18, on this machine (macOS, Node 22.14 with the local zstd shim).

## Build

- `npm run build`: **success**. The site and the link-preview edge function built.

## Checks

| Command | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | No errors |
| `npm run typecheck` | 0 | No errors (app and Cypress) |
| `npm run test:coverage` (full unit suite) | 0 | 58 files, **963 tests passed**, 0 failed, 0 skipped |
| Scoped command from `unit-test-instructions.md` (4 files) | 0 | 115 tests passed (run during Code Generation; included in the full run above) |
| `supabase test db` (pgTAP; includes the new `article_archive.test.sql` with 28 tests, and `editor_tool.test.sql`), in CI on pull request #27 | 0 | **All pass.** Run 50261676639. |

### Database test history (CI)

1. Run 50260745491 failed 1 of 104 in `editor_tool.test.sql`. Test 33, "FR5: there is no rule for listing, replacing or deleting images", expected only the insert rule on storage images. The new delete and select rules are deliberate, and they apply only to files that a permanent delete lists. The fix, commit efbd128, updates that test to expect DELETE, INSERT and SELECT. `article_archive.test.sql` tests what those rules allow.
2. Run 50261676639 passed all database tests.

In the same CI runs, lint, type check, unit tests and build passed, and so did Core Web Vitals. Run 50261676639 also passed the Cypress end-to-end tests (existing specs, in Chrome; no new spec covers archive or delete). Deploy was skipped, because it was a pull request.

## Coverage

The full suite run (`vitest run --coverage src supabase/functions/_shared`) checks the 80% line floor in `vitest.config.ts`:

- Statements 95.5% (3123/3270)
- Branches 91.7% (2478/2702)
- Functions 96.09% (959/998)
- **Lines 96.79% (2778/2870)**: above the 80% floor.

## Where the checks ran

The editor tool's page tests (list, edit page, publish panel) ran in Node with jsdom, a DOM emulator, not in a real browser. No Cypress journey was added for archive or delete.

## Failures

None left. The only failure was test 33 in `editor_tool.test.sql`, in the first CI run, and it is fixed (see above).
