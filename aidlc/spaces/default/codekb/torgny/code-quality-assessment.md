# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The main weaknesses are repeated lists of allowed values, a database that accepts articles the site cannot show, and article publication dates that nothing compares with the clock.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers |
| Handler | `supabase/functions/_shared/articleHandler.test.ts` | Every action, validation, hidden drafts, generic 500 |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/` |
| Database | `supabase/tests/` | Read policies, no public inserts, constraints, search, sample content |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, contributors and shell; axe at 390 and 1440 px; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

Gaps:

- The 80% line floor counts `src/` only, not the shared handler.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- The database tests act only as `anon` and try only inserts. Nothing tests the `authenticated` role, updates or deletes.
- The Cypress repository decides what is published once and cannot change, so a flow that saves and then reads cannot be tested with it. Nothing stands in for a sign-in service.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.

Some tests describe the site as it is and fail when it changes on purpose: `App.test.tsx` asserts that the homepage does not mention "konto" or "prenumerera", `language.test.tsx` that only the language is stored on the device, and the Cypress shell test that no public page has a disabled button.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. Three places are out of date:

- `supabase/README.md` says `author_name` is dropped. It is not.
- `supabase/README.md` says that editors upload photos. Nothing can be uploaded.
- `README.md` describes an older seed with two published articles. There are now eight, and one draft.

## Technical debt

| Issue | Where | Effect |
|---|---|---|
| Future article dates are ignored | `20261214130000_create_articles.sql:56-60`; `articles/index.ts:50-72` | An article with a future date is public at once, and stays first in lists until the date has passed |
| The database accepts what the site rejects | Checks in the migrations against `src/domain/article.ts:200-260` | Empty headlines and unsafe image addresses can be published. One such row fails a whole list or the homepage. |
| Slug length differs | No limit in the database; 200 characters in `articleHandler.ts:209` | A longer slug is listed but cannot be opened |
| Formats and sections are repeated | Database check, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding one means a migration and three code changes. A test fails when they disagree. |
| Unknown values make the mapper throw | `src/domain/article.ts:236,250,257` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. An unknown format is only left out. |
| No history | `articles` | Earlier texts, who changed them and the first publication date cannot be found afterwards |
| Slugs can change | Only a comment says they do not, `20261214130000_create_articles.sql:29` | Shared links break; there are no redirects |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as a correction date |
| HTTP errors are merged | `articleResource.ts:68-85` | Refused access or an invalid request looks like a network problem |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:90-94`, `articleHandler.ts:394-395` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:195-208` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content |
| Contributor language is not marked everywhere | `ArticleView.tsx:130,202` | Screen readers may read a role or biography on an article page in the wrong language |
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews without JavaScript show only defaults; there is no preview image |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `@supabase/supabase-js` in `package.json`, `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and one lint suppression in `cypress/support/commands.ts`.

## Security

- The browser holds only the public anon key. No secrets are in the repository.
- Public roles can only read. Drafts are kept out by the read policy, by each query and by the handler.
- Nothing separates an editor from any other signed-in person. A write policy for `authenticated` would apply to everyone who can create an account, and the hosted sign-up setting is not visible in the repository.
- Input is validated before any query. Image and link addresses are checked when mapped, but an address that starts with `//` passes and points to another site. Article text is rendered as plain text, never as HTML.
- The function accepts calls from any origin and has no rate limit or size limit of its own.
- `netlify.toml` sets no security headers, so nothing stops another site from framing the pages.
