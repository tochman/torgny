# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The editor tool and the feed added strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, page metadata that exists only in the browser, and a content function whose entry file meets real conditions only in production.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, and the editor tool |
| Handlers | `supabase/functions/_shared/*.test.ts` | Articles: every action, validation, hidden drafts, generic 500. Feed: the handler and the format |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the editor tool |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool and the feed: who may do what, saving, publishing, scheduling, the record, and received analyses |
| Integration | `supabase/tests/*.integration.test.ts` | The tool's own code against a local Supabase with sign-in and storage, and an analysis all the way from a fake source to the tool |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, contributors, shell, the editor tool and analyses; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration tests. All four must pass before a deploy. The database jobs need Docker locally.

Gaps:

- The 80% line floor counts `src/` only, not the shared handlers.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy. Both entry files are linted, but `tsconfig.app.json` leaves them out of the type check. The integration test does call the real `feed` function in the local stack, once it is refused; the same could be done for `articles`.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- The smoke test and the monitor look for `id="root"` in a page, never at its title or meta tags.
- Cypress and Lighthouse run against `vite preview`. The rules in `netlify.toml`, and any code that would run at Netlify, are first met in production.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or what can be published.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.

Some tests describe the product as it is and fail when it changes on purpose:

- `App.test.tsx` asserts that the homepage does not mention "konto" or "prenumerera".
- `language.test.tsx` asserts that only the language is stored on the device.
- The Cypress shell test asserts that no public page has a disabled button.
- `editor_tool.test.sql:96-100` asserts that the tool has fourteen functions.
- `ArticlePage.test.tsx:74`, `article.cy.ts:33` and the tests of the other pages assert titles in the form `{name} – Torgny`. `article.cy.ts:34` asserts that the canonical address has the test server's own origin.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. `supabase/README.md` explains the tool, how to add an editor, how to recover a text, and release and rollback. These places are out of date:

- `supabase/README.md` says `author_name` is dropped. It is not. It does not mention the function `feed`; how to add a source is described in the migration `20261217090000_source_analyses.sql`.
- `README.md` describes an older seed with two published articles. There are now eight, and one draft. It also says that a release deploys only `articles`.

## Technical debt

| Issue | Where | Effect |
|---|---|---|
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews show only the defaults in `index.html`; there is no preview image, type or site name |
| Every address answers 200 | `netlify.toml:13-16` | An unknown article looks like a page to anything that does not run JavaScript. The smoke test and the monitor depend on it. |
| Image size and type are not stored | `articles.lead_image_url`, `contributors.portrait_url` | Nothing can state the dimensions of an image without reading the file |
| Descriptions are cut in the middle of a word | `ArticlePage.tsx:14-18` | Cosmetic. The cut counts UTF-16 units, so it can also split an emoji. A contributor's description is not shortened at all. |
| The tables accept what the site rejects | Checks in the migrations against `src/domain/article.ts:200-260` | The tool checks before it publishes. A row entered directly can still have an empty headline or an unsafe image address, and one such row fails a whole list or the homepage. |
| Slug length differs | No limit in the tables; 200 characters in `articleHandler.ts:209` and in the tool | A longer slug that is entered directly is listed but cannot be opened |
| Allowed values are repeated | Checks in `public.articles` and `editorial.articles`, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding a format or section means a migration for two tables and three code changes. Tests fail when they disagree. |
| Unknown values make the mappers throw | `src/domain/article.ts:236,250,257`, `src/editorial/model.ts` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. In the tool, so does an unknown state or format. On the site an unknown format is only left out. |
| Drafts have no history | `editorial.articles` | Only published versions are copied. An earlier draft cannot be found again. |
| The record belongs to articles only | `editorial.article_events`, `20261216090000_editor_tool.sql:79-92` | Links to analyses keep their own record in `article_analyses`. Nothing else that happens in the editorial work can be recorded. |
| Migration dates are ahead of time | `20261217090000_source_analyses.sql`, made 2026-12-15 | A new migration named after today's date would sort before it. `supabase db push` then refuses it or applies it out of order (platform knowledge). |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as a correction date |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:394-395` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:195-208` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `editorial_analyses` | Fine at today's size. Analyses add rows every day, so that list needs paging first. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content |
| Contributor language is not marked everywhere | `ArticleView.tsx:193,269` | Screen readers may read a role or biography on an article page in the wrong language |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`.

## Security

- The browser holds only the public anon key and, for an editor, their own session. No secrets are in the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Editorial content is in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor is refused at once. The tests call every function as a visitor, a stranger and a removed editor.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for names that start with `editorial_` or `feed_`, but not for other functions in `public`.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Article text is rendered as plain text, never as HTML, and links are limited to safe addresses.
- React does all escaping. There is no helper for putting a headline or a biography into HTML by other means, and the database allows any characters in them.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The editor tool refuses such an address.
- The function `articles` accepts calls from any origin and has no rate limit or size limit of its own.
- `netlify.toml` stops other sites from framing any page, and keeps the tool out of search engines. There is no wider content security policy.

### The feed

- Anyone can call `feed`. It limits the body before it reads it all, checks source, time and signature, and refuses without a reason. The smoke test and the monitor check that it refuses.
- A correct notification can be repeated for five minutes. That only makes the function look at the source's own file again.
- Files are fetched only from the configured address, with limits for time and size, and redirects are failures.
- Received text is checked for form and shown to editors as text. Readers never get it.
- The secrets are set by hand in Supabase. If one is missing, notifications are refused and only the log says why; the hourly read still works.
