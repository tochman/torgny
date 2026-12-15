# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The main weaknesses are repeated lists of allowed values, one bad row failing a whole page, and article publication dates that nothing compares with the clock.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers |
| Handler | `supabase/functions/_shared/articleHandler.test.ts` | Every action, validation, hidden drafts, generic 500 |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/` |
| Database | `supabase/tests/` | Read policies, no public writes, constraints, sample content |
| Browser | `cypress/e2e/` | Homepage, article, section, contributors and shell; axe at 390 and 1440 px; no sideways scroll at 320, 834 and 1920 px; header fit at six widths in both languages |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

Gaps:

- The 80% line floor counts `src/` only, not the shared handler.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- Nothing tests text resizing.

Seven test files assert on coming-soon controls: `App.test.tsx`, `components.test.tsx`, `HomePage.test.tsx`, `ContributorPage.test.tsx`, and the Cypress specs `shell`, `home` and `contributor`.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. Two places are out of date:

- `supabase/README.md` says `author_name` is dropped. It is not.
- `README.md` describes an older seed with two published articles.

## Technical debt

| Issue | Where | Effect |
|---|---|---|
| Future article dates are ignored | `20261214130000_create_articles.sql:56-60`; `articles/index.ts:50-67` | An article with a future date is public at once |
| Formats and sections are repeated | Database check, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding one means a migration and three code changes. A test now fails when they disagree. |
| Unknown values make the mapper throw | `src/domain/article.ts:215,229,236`, `articleResource.ts:81-94` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. An unknown format is only left out. |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:90-94`, `articleHandler.ts:341-343` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:151-164` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql` trigger | Cannot be shown as a correction date |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter |
| Contributor language is not marked everywhere | `ArticleView.tsx:130,202`; only `ContributorPage` marks it | Screen readers may read a role or biography on an article page in the wrong language |
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews without JavaScript show only defaults; there is no preview image |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `@supabase/supabase-js` in `package.json`, `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts`, texts `home.adSponsor` and `control.followSoon` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and one lint suppression in `cypress/support/commands.ts`.

## Security

- The browser holds only the public anon key. No secrets are in the repository.
- Public roles can only read, and tests cover this. Drafts are kept out by the read policy, by each query and by the handler.
- Input is validated before any query. Image and link addresses are checked when mapped. Article text is rendered as plain text, never as HTML.
- The function accepts calls from any origin and has no rate limit of its own.
