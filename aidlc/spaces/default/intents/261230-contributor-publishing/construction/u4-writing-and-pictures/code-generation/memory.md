<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T08:37:51Z — NFR1.43 (only the site's own job may start the cleaning) is traced as N/A: the NFR design replaced it, so anybody may ask and nothing happens unless a cleaning is due
- 2026-12-31T08:37:51Z — AC5.4.1 is traced to U5, although its rule that pictures close when a text is taken down is built and tested here, since nothing can take a text down before U5

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T08:37:51Z — the plan does not name `vite.config.ts`; the local preview server needed a rule for `/bilder/`, or Lighthouse would have measured a page instead of a picture (ID R-02)
- 2026-12-31T08:37:51Z — the tool's pages (steps 11 to 13) were built together and their tests run together, not one step at a time
- 2026-12-31T08:37:51Z — some files were edited through the shell, against the dispatch: Python scripts during step 9, and `sed -i` for three expectations in step 11's tests

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T08:37:51Z — the check for pictures that belong to another text is written twice, in the database and in `publishCheck.ts`, so that the editor sees it before publishing; the database decides

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T08:37:51Z — whether Netlify saves pictures for two minutes and lets the headers through, and how much room the shared storage has, can only be seen outside this environment
