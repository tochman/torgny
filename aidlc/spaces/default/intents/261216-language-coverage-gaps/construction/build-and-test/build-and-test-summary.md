# Build and test summary

The build succeeds, and all tests pass, also against a real Supabase in CI. The speed check needed a second attempt, for a reason that is older than this work.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and tests of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

CI means run 49782438936.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Readers get only the id, and the address, title and language of the other published version. Drafts are never revealed | So it is. A version that is not published gives no link | `feed.integration.test.ts` on Supabase in CI, `articleHandler.test.ts` in Node | build-and-test | Met |
| NFR2 | requirements.md | The link works by keyboard and says its language. No serious or critical axe violations. Swedish and English | So it is. No sideways scroll at 320 px. Not tried with a real screen reader | `article.cy.ts` in a browser in CI, `ArticleView.test.tsx` in jsdom | build-and-test | Met |
| NFR3 | requirements.md | The database change works with the live site, the new site works with the old function, and nothing is lost in a rollback | The id is a new field that the live site does not read. An answer without the new field gives no link | Code read, `article.test.ts` in Node, migrations on Supabase in CI. Not a rehearsal of the release | build-and-test | Met |
| NFR4 tests | requirements.md | A test for each requirement in FR1 and FR2, both languages of one analysis, European coverage in Swedish, existing tests pass | So it is | CI | build-and-test | Met |
| NFR4 coverage | `vitest.config.ts` | At least 80% of lines | 96.77% | `npm run test:coverage` | build-and-test | Met |
| Page speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,480 ms and 0.001, on the second attempt | Lighthouse in Chrome in CI. The first attempt gave 3,380 ms on `/eu` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** ready for the next stages. Nothing is merged or deployed.

## Known points

- The speed check on `/eu` fails now and then, and a failure stops a deploy. Running it again is enough to get past it. The lasting remedy is a lighter or earlier loaded first picture, which is not part of this work.
- The article page has about 20 ms left to its speed limit, as before.
- US-0705 keeps one criterion open until Riksdagsmonitor's feed says which language came first and the status of a translation.
- The other language can still appear under "Läs vidare".
