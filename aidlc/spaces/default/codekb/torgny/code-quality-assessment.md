# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The main weaknesses are repeated lists of allowed values, one bad row failing a whole page, and publication dates that nothing compares with the clock.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, resource layer, hooks, language, pages, components, image and motion helpers |
| Handler | `supabase/functions/_shared/articleHandler.test.ts` | Every action, validation, hidden drafts, generic 500 |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/` |
| Database | `supabase/tests/` | Read policies, no public writes, constraints, sample content |
| Browser | `cypress/e2e/` | Homepage, article, section, contributors and shell; axe at 390 and 1440 px; no sideways scroll at 320, 834 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on three pages |

Gaps:

- The 80% line floor counts `src/` only, not the shared handler.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy.
- Nothing tests text resizing.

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
| Future dates are ignored | Read policies; `articles/index.ts:53,100` | An article or ad with a future date is public at once |
| Ads have no placement or period | `20261215090000_content_model.sql:107-123` | An ad runs until someone changes its status |
| Formats and sections are repeated | Database check, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding one means a migration and three code changes that must agree |
| Unknown values make the mapper throw | `src/domain/article.ts:270,304`, `articleResource.ts:77-83` | One bad row fails a whole list or the homepage |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:90-94`, `articleHandler.ts:272-274` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:133-146` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql` trigger | Cannot be shown as a correction date |
| `topic` is free text | `articles.topic` | Spelling variants would split a topic filter |
| Contributor texts have no language | `contributors` table | English pages show Swedish biographies without marking them |
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews without JavaScript show only defaults; there is no preview image |
| Retry button is repeated | Five files | Changes must be made five times |
| Unused code | `@supabase/supabase-js` in `package.json`, `arrowMotion`, text `home.adSponsor` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`.

## Security

- The browser holds only the public anon key. No secrets are in the repository.
- Public roles can only read, and tests cover this.
- Input is validated before any query. Image and link addresses are checked when mapped. Article text is rendered as plain text, never as HTML.
- The function accepts calls from any origin and has no rate limit of its own.
