# Code summary: editorial review and provenance of external analyses

All 24 steps of the plan are built. Nothing is committed or released.

## What was built

- **Decisions (US-0704).** On an analysis's page an editor records held, selected, rejected or needs further review, with a note. A decision applies to one version, and the history is kept. The list shows the decision and can be filtered by it.
- **Publishing (US-0704).** A selected analysis becomes an article that shows the text exactly as received. The editor chooses section, topic, coverage area and picture. The database refuses to publish one that is not selected, has a newer version or is withdrawn.
- **References (US-0703).** An analysis with a malformed reference is received instead of refused. Editors see which references lack an address or have an unusable one, and can mark one as unavailable.
- **What readers see (US-0703).** An external analysis says before the text that it is written with AI by its source and chosen by an editor at Torgny, and lists dates, version and references after it. Torgny's own articles list the analyses they build on.
- **Lists, search and homepage.** The source's name stands as author. An external analysis is never picked as the lead story.

## Files

- Created: `supabase/migrations/20261218090000_analysis_review.sql`, `supabase/tests/analysis_review.test.sql`, `src/components/ArticleSources.tsx`, and `AnalysisDecision.tsx`, `AnalysisPublishing.tsx` and `AnalysisReferences.tsx` in `src/editorial/`, with tests
- Moved: the parser for analysis text to `src/domain/analysisText.ts`, and its view to `src/components/AnalysisText.tsx`
- Changed: the files listed in the plan, and those under "Deviations" below

## Key decisions

- The database copies the text of an analysis. The tool never sends it, and saving refuses a change to it.
- Readers see a copy of the sources made at publication, in `public.articles.provenance`. It has no notes and no editors' names.
- An external analysis cannot be scheduled, since it could become public after a withdrawal.

## Deviations from the plan

- `ArticleCard.tsx`, `ArticleView.tsx` and `ArticleListPage.tsx`: one very long word in a headline made the page scroll sideways at 320 px. Fixed.
- `isSafeAddress` is in `src/domain/article.ts`, so that the parser is not needed where only addresses are checked. `articleBody.ts` exports one more function.
- A sponsored article that is linked to an analysis is not called Torgny's own. It has its own text.
- The text above the links in the tool said that only editors see them. That is no longer true, so it was changed.
- `source_analyses.test.sql`, `home.cy.ts` and `section.cy.ts` were adjusted to the new fields, the new rule for the lead story and the new test article.

## Test coverage

| Check | Result |
|---|---|
| Lint and type check | Passed |
| Unit tests | 710 passed in 46 files. 96.5% of lines (floor 80%) |
| Build | Passed |
| Cypress | 109 passed in 9 files |
| Lighthouse | Passed with unchanged limits. The article page took up to 2,479 ms for its largest content, with a limit of 2,500. The previous commit measured the same |
| Database tests | 310 passed in 7 files, in a local stand-in |
| New list query | Read by the live Supabase API without a syntax error. The column itself comes with the release |

The database tests ran in PGlite, which is Postgres 19 and not 17, with stand-ins for sign-in, storage, Vault, `pg_cron` and `pg_net`.

## Tests written but not executed here

- `supabase test db` on Postgres 17, and the integration tests `editorTool.integration.test.ts` and `feed.integration.test.ts`: they need Docker, which is not on this computer. CI runs them before a release.
- A check of the functions with Deno, which is not installed.

## To know before the release

- Articles that are already published and linked to an analysis will show "the sources have changed" in the tool. Readers see the sources when the article is published again.
- To roll back to the previous site, first take down published external analyses, since it cannot show an article without a contributor.
- Two assumptions remain for the product owner: that Riksdagsmonitor allows publication in full, and that the AI statement is enough under the AI Act.
