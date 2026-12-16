# Build and test summary

The build succeeds, and all tests pass, also against a real Supabase in CI. What Claude really writes, and what it costs, is not tested.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and tests of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

CI means run 49770831796.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | Only editors ask for and see drafts, claims, flags and costs. The job has no direct access to the tables | All others are refused | `perspective_drafts.test.sql` and `feed.integration.test.ts` on Supabase in CI, `draftHandler.test.ts` in Node | build-and-test | Met |
| NFR2 | requirements.md | An analysis is sent as material, never as instructions. A faulty answer is not saved as an article | So it is | `draftPrompt.test.ts`, `draftFormat.test.ts` and `draftHandler.test.ts` in Node | build-and-test | Met |
| NFR3 | requirements.md | Only the analysis and the editorial line are sent. The key and article texts are never in the browser, the repository or the logs | So it is | `draftPrompt.test.ts`, `draftHandler.test.ts` and `architecture.test.ts` in Node, code read | build-and-test | Met |
| NFR4 | requirements.md | A failure of the AI service is shown within 10 minutes, and analyses work as usual | The call stops after 340 seconds, and an attempt counts as failed after 8 minutes | `claudeWriter.test.ts` with a stand-in network, `perspective_drafts.test.sql` on Supabase in CI | build-and-test | Met |
| NFR5 | requirements.md | No serious or critical axe violations, no horizontal scroll from 320 to 1920 px, Swedish and English | None, in both languages | Cypress in a browser, `analyses.cy.ts`, `article.cy.ts` and `about.cy.ts`. The page with the editorial line was tested in Cypress in a copy where the line was marked as approved | build-and-test | Met |
| NFR6 speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,479 ms and 0.001 | Lighthouse in Chrome in CI | build-and-test | Met |
| NFR6 code | requirements.md | Public pages load no editor code | They do not | `architecture.test.ts` | build-and-test | Met |
| NFR7 | requirements.md | Works with the version that is live before it, and can be rolled back without losing articles or analyses. Without a key the tool says that the writer is not set up | Answers keep their fields and get new ones. Rolling back the site leaves the tables as they are. The real function answers "not set up" | Code read, migrations and `feed.integration.test.ts` on Supabase in CI. Not a rehearsal of the release | build-and-test | Met |
| NFR8 tests | requirements.md | A test for each requirement in FR1 to FR7 that code can show, existing tests pass, no test calls the AI service | So it is | CI | build-and-test | Met |
| NFR8 coverage | `vitest.config.ts` | At least 80% of lines | 96.76% | `npm run test:coverage` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** ready for the next stages. Nothing is merged or deployed.

## Known points

- No draft has been written by the real AI service. Whether the text is fair and well written (FR3.6, FR3.7), and the true cost, can only be judged from the first real ones.
- Before the first draft, the product owner approves the editorial line, sets `ANTHROPIC_API_KEY` in Supabase, and confirms that Riksdagsmonitor allows this use.
- The homepage now shows the newest editorial by itself. A published piece that Claude wrote will therefore appear there. The AI mark is on the article page, not on the homepage card or in a shared link's preview. The requirements ask for it on the article only.
- The article page has 21 ms left to its speed limit in CI. A small addition to the public pages could stop a release.
- To roll back the site, first take down published pieces that Claude wrote. The previous version would show them without the text about AI.
- The AI statement has not been checked by a lawyer.
- Tested in Chromium only.
