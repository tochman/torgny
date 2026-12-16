# Code summary: perspective drafts written from external analyses

All 27 steps of the plan are built. Nothing is committed or released, and no draft has been written by the real AI service yet.

## What was built

- **Asking for a draft.** On a selected analysis an editor chooses a language and asks for a draft. Claude Opus 5.5 writes it in the background. The page shows how it goes, why it failed, and this month's cost and budget.
- **The draft.** It becomes a "Ledare" by Torgny's editorial desk, linked to the analysis. The editor sees every factual claim with what it points to, and the ones without support first.
- **The editorial line.** The text, with the attitude to each party, is in one file that both the page for readers and the writer use. It is not approved yet, so the page does not exist for readers and no draft can be started.
- **What readers see.** Before the text: "Torgnys åsikt", "Skriven med hjälp av AI" and a link to the editorial line. The box about sources shows the analysis. An editor cannot remove this.
- **When the source changes.** Pieces that the job wrote are flagged at a new version or a withdrawal, until an editor marks them as reviewed. A piece cannot be published for the first time when its analysis is withdrawn.
- **The budget.** 10 US dollars per calendar month. The highest possible cost is booked before a draft starts.

## Files

- Created: `supabase/migrations/20261219090000_perspective_drafts.sql`, `supabase/tests/perspective_drafts.test.sql`, the function `supabase/functions/write-draft/`, seven new modules in `supabase/functions/_shared/`, `src/pages/EditorialLinePage.tsx`, `src/domain/editorialLine.ts`, `src/editorial/AnalysisDraft.tsx` and `src/editorial/DraftPanel.tsx`, with tests
- Changed: the files listed in the plan
- Added library: `@anthropic-ai/sdk`, for types and tests. The site does not contain it

## Key decisions

- The function checks the sign-in itself, and the database checks again that the person is an editor.
- The writer gets the findings, evidence and documents, but not the source's own text.
- No other AI model takes over if Claude declines. The attempt is shown as failed.
- A piece that has not been public cannot be scheduled, as for external analyses.

## Deviations from the plan

- Two more reasons for a failed attempt: the text could not be saved, and the attempt was given up after 8 minutes.
- Labels such as "(D1)" that the writer leaves in the text are removed instead of failing the draft.
- The specialists' own summaries are not sent to the writer. Their findings and evidence are.
- "The writer is not set up" and "the editorial line is not approved" are shown when the editor presses the button, not before.
- Two existing texts in the tool now say "the article" instead of "the analysis", so that they fit these pieces too.

## Test coverage

| Check | Result |
|---|---|
| Lint and type check | Passed |
| Unit tests | 840 passed in 54 files. 96.67% of lines (floor 80%) |
| Build | Passed |
| Cypress | 125 passed in 9 files |
| Lighthouse | Passed with unchanged limits. The article page took about 2,478 ms for its largest content, with a limit of 2,500. The code before this work measured the same |
| Database tests | 373 passed in 8 files, in a local stand-in. 63 of them are new |

The database tests ran in PGlite, which is Postgres 19 and not 17, with stand-ins for what Supabase adds.

## Not run here

- `supabase test db` on Postgres 17 and the integration tests need Docker, which is not on this computer. CI runs them before a release.
- The function has not been run in Deno, which is not installed. Its logic is covered by the unit tests.
- The AI service has never been called. That the true cost, the answer's form and the quality of the text are good can only be seen with the first real draft.

## To know before the release

- The product owner approves the editorial line, sets the key `ANTHROPIC_API_KEY` in Supabase, and confirms that Riksdagsmonitor allows this use.
- The monitoring reports a fault if it happens to run after the merge but before the new function is deployed.
- The About page says that editorial pieces are "written or commissioned by Torgny's editors". That is approved wording and was not changed. The product owner may want it to mention AI.
- To roll back to the previous site, first take down published pieces that the job wrote, since it would show them without the text about AI.
