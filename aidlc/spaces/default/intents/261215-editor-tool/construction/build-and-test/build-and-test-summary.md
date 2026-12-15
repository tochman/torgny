# Build and test summary

The build succeeds, and all unit, browser and database tests pass, also against a real Supabase in CI. The security review found nothing critical or high.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and one test of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 access | requirements.md | A visitor, a person who is not an editor and a removed editor can read and change nothing | All refused | `editor_tool.test.sql` and `editorTool.integration.test.ts` on Supabase, CI run 49577127645 | build-and-test | Met |
| NFR1 review | requirements.md | A separate security review, with no serious finding open | Nothing critical or high. The medium finding is fixed in the code | `test-results.md` | build-and-test | Met |
| NFR2 code | requirements.md | Public pages do not load the tool | They do not | Cypress in a browser, `architecture.test.ts` | build-and-test | Met |
| NFR2 speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,479 ms and 0.001 | CI run 49577127645 | build-and-test | Met |
| NFR3 | requirements.md | No serious or critical axe violations; an article can be written and published by keyboard | None; the keyboard test passes | Cypress in a browser, `editor.cy.ts` | build-and-test | Met |
| NFR4 | requirements.md | No horizontal scroll from 320 to 1920 px | None at 320, 834, 1280 and 1920 px | Cypress in a browser, `editor.cy.ts` | build-and-test | Met |
| NFR5 | requirements.md | Swedish and English | Both | Cypress in a browser, `editor.cy.ts` | build-and-test | Met |
| NFR6 | requirements.md | Search engines are asked not to index `/redaktion` | The page asks for it | `session.test.tsx`, `editor.cy.ts` | build-and-test | Met |
| NFR7 | requirements.md | Works with the site that is live before the release, and can be rolled back | The migration adds, and changes one read rule. No article row changed | PGlite run and code review, not a rehearsal | build-and-test | Met |
| NFR8 | requirements.md | Only e-mail address, name and sign-in data are stored. Passwords are never logged | So it is | `editorialResource.test.ts`, security review | build-and-test | Met |
| NFR9 tests | requirements.md | A test for each requirement in FR1 to FR9, and existing tests pass | All pass | CI run 49577127645 | build-and-test | Met |
| NFR9 coverage | `vitest.config.ts` | At least 80% of lines | 95.79% | `npm run test:coverage` | build-and-test | Met |
| NFR9 monitoring | requirements.md | The monitor checks that the sign-in page is shown | The check is in place. The same command found the form on a local server | `monitor.yml` | build-and-test | Met |
| CI before merge | Testing Contract | Tests run in CI before merge | Not applicable: the plan runs no CI Pipeline. The project's own CI runs on every pull request | - | - | N/A |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** not ready until public sign-up is closed in Supabase, the list of users is checked, and the first editor account exists.

## Known points

- The article page has 21 ms left to its speed limit. A small addition to the public pages could stop a release.
- Sign-up in the live Supabase is still open. `config.jsonc` only closes it locally.
- Tested in Chromium only.
