# Code Summary

## What was built

- **The link between languages (US-0705).** When an analysis is published in both Swedish and English, each article links to the other before the text: "Samma analys på engelska" or "The same analysis in Swedish", with the other title. There is no link when only one is published, and it disappears when the other is taken down.
- **Coverage area from the source (US-0706).** A new article made from a Riksdagsmonitor analysis starts with Sweden, both a published analysis and an editorial that Claude writes. An editor can change it. Existing articles keep theirs.

## Files

| File | Change |
|---|---|
| `supabase/migrations/20261220090000_analysis_languages.sql` | New. `editorial.sources.coverage_area`; the analysis's id in the provenance, also on published analyses; the area in `editorial_prepare_analysis` and `draft_finish` |
| `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts` | `get` also answers with `language_version`: address, title and language, or null |
| `src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/i18n/dictionaries.ts` | The link and its texts |
| `supabase/README.md`, `docs/epics/EPIC-07-political-intelligence-and-analysis.md` | How to set a source's area; the decisions, and what Torgny needs from Riksdagsmonitor |
| `aidlc/spaces/default/codekb/torgny/` | Sentences in six files that this work made false |

## Decisions

- The other language is looked up at each request, among published articles only. Nothing is stored that could become out of date or reveal a draft.
- Published analyses get the id in the migration, with the trigger for `updated_at` off in the same block. They count neither as changed nor as updated.

## Tests

| Check | Result |
|---|---|
| Lint and types | Pass |
| Unit tests | 902 pass, 10 of them new |
| Build | Pass |
| Cypress | 124 of 126 pass, including the new test with axe |

The two Cypress tests that fail do not fail because of this work:

- `article.cy.ts:37` expects port 4173. Another project's server had it, so the tests ran on another port.
- `editor.cy.ts`, the test that uses the keyboard alone, fails the same way on this machine with the code from before this work.

## Written but not run

These need Docker, which this machine does not have. CI runs them on a pull request, and it is the first time that the new database code runs at all:

- `supabase/tests/analysis_languages.test.sql`, new
- `supabase/tests/analysis_review.test.sql`, changed
- `supabase/tests/feed.integration.test.ts`, changed: publishes both languages of one analysis and takes one down

## Deviations and things to know

- `makeRow` in `articleHandler.test.ts` made dates that came in the wrong order after a hundred rows. It is corrected; no expectation changed.
- The database test has a copy of the migration's block for published analyses. Both files say so.
- The other language can still appear under "Läs vidare", which was not part of this work.
- The local tests run with a stand-in for a function that Node 22.14 lacks. It is outside the project.
- `main` has moved since it was merged: pull request 23 approves the editorial line and changes EPIC-07. It must be merged in before a pull request is opened.
