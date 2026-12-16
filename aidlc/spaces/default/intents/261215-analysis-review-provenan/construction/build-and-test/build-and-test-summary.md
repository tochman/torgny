# Build and test summary

The build succeeds, and all tests pass, also against a real Supabase in CI.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and tests of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Only editors see or make decisions and marks. Notes and names never reach readers | All others are refused. Neither is in what readers get | `analysis_review.test.sql` and `feed.integration.test.ts` on Supabase, CI run 49700820530 | build-and-test | Met |
| NFR2 | requirements.md | A malformed address is never fetched and never a link. Limits for received content are unchanged | So it is | `AnalysisReferences.test.tsx` and `ArticleSources.test.tsx` in jsdom, `feedHandler.test.ts` in Node | build-and-test | Met |
| NFR3 | requirements.md | No serious or critical axe violations, no horizontal scroll from 320 to 1920 px, Swedish and English | None, in both languages | Cypress in a browser, `analyses.cy.ts` and `article.cy.ts` | build-and-test | Met |
| NFR4 speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,480 ms and 0.001 | Lighthouse in Chrome, CI run 49700820530 | build-and-test | Met |
| NFR4 code | requirements.md | Public pages load no editor code | They do not | `architecture.test.ts` | build-and-test | Met |
| NFR5 | requirements.md | Works with the version that is live before it, and can be rolled back without losing decisions or analyses | Answers keep their fields and get new ones. Rolling back the site leaves the tables as they are | Code read, migrations run on Supabase in CI run 49700820530. Not a rehearsal of the release | build-and-test | Met |
| NFR6 tests | requirements.md | A test for each of FR1 to FR6, existing tests pass | All pass | CI run 49700820530 | build-and-test | Met |
| NFR6 coverage | `vitest.config.ts` | At least 80% of lines | 96.54% | `npm run test:coverage` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** ready for the next stages. Nothing is merged or deployed.

## Known points

- The article page has 20 ms left to its speed limit in CI, the same as before this work. A small addition to the public pages could stop a release.
- To roll back the site, first take down published external analyses. The previous version cannot show an article without a contributor.
- Articles that are already published and linked to an analysis would show "the sources have changed" in the tool after the release. On 2026-12-16 there are none.
- The product owner has to confirm that Riksdagsmonitor allows publication in full. The AI statement has not been checked by a lawyer.
- Riksdagsmonitor's feed went live on 2026-12-16. Its first two analyses were tried in the new code, see `deployment-strategy.md`.
- Tested in Chromium only.
