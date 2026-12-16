# Build and test summary

The build succeeds, and all tests pass, also against a real Supabase in CI. No draft has yet been written by the real AI service with attitudes from the database.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and tests of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

CI means run 49802062388.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Only editors can read the attitudes, and only an editor with the right can change them. No role has direct access to the tables | All others are refused | `party_attitudes.test.sql` and `editor_tool.test.sql` on Supabase in CI | build-and-test | Met |
| NFR2 | requirements.md | The attitudes are never written to a log, also when a save is refused | A save is checked before it is stored, and no error repeats what was sent | `party_attitudes.test.sql` on Supabase in CI, `editorialResource.test.ts` in jsdom, code read | build-and-test | Met |
| NFR3 | requirements.md | No serious or critical axe violations, no horizontal scroll from 320 to 1920 px, Swedish and English | None, in both languages | `attitudes.cy.ts` in a browser | build-and-test | Met |
| NFR4 speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,479 ms and 0.001 | Lighthouse in Chrome in CI | build-and-test | Met |
| NFR4 code | requirements.md | Public pages load no editor code | They do not. The scale is only in the tool's own file | `architecture.test.ts`, and a search in the built files | build-and-test | Met |
| NFR5 | requirements.md | Works with the site and functions that are live when it runs, and can be rolled back without losing articles, drafts or saved attitudes | Answers keep their fields and get new ones. A draft can still be started the old way. Rolling back the site leaves the tables as they are | A trial of the migration on a database with drafts (9 of 9 checks, PGlite), migrations on Supabase in CI, code read. Not a rehearsal of the release | build-and-test | Met |
| NFR6 tests | requirements.md | A test for each requirement in FR1 to FR5 that code can show, existing tests pass, only invented attitudes, no test calls the AI service | So it is | CI, `cross-unit-traceability.md` | build-and-test | Met |
| NFR6 coverage | `vitest.config.ts` | At least 80% of lines | 96.97% | `npm run test:coverage` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** ready for the next stages. Nothing is merged or deployed.

## Known points

- After the release no draft can be written until the product owner has been given the right to change the attitudes and has saved all eight.
- The attitudes that applied until now can still be found in the Git history and in older documents. The product owner has decided that the repository stays public.
- If the functions are rolled back, the older writer uses the attitudes in its own code, not those saved in the tool.
- The article page has 21 ms left to its speed limit in CI, as before this work. A small addition to the public pages could stop a release.
- Tested in Chromium only.
