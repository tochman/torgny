# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The editor tool added strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, and an edge function whose entry file meets real conditions only in production.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, and the editor tool |
| Handler | `supabase/functions/_shared/articleHandler.test.ts` | Every action, validation, hidden drafts, generic 500 |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the editor tool |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool: who may do what, saving, publishing, scheduling and the record |
| Integration | `supabase/tests/editorTool.integration.test.ts` | The tool's own code against a local Supabase with sign-in and storage |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, contributors, shell and the editor tool; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration test. All four must pass before a deploy. The database jobs need Docker locally.

Gaps:

- The 80% line floor counts `src/` only, not the shared handler.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy. It is linted, but `tsconfig.app.json` leaves it out of the type check.
- No test calls an edge function over HTTP, though the local stack in CI could run one. A signature check in an entry file would therefore be untested unless it is placed in `_shared/`.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or what can be published.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.

Some tests describe the product as it is and fail when it changes on purpose: `App.test.tsx` asserts that the homepage does not mention "konto" or "prenumerera", `language.test.tsx` that only the language is stored on the device, the Cypress shell test that no public page has a disabled button, and `editor_tool.test.sql:96-100` that the tool has nine functions.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. `supabase/README.md` explains the tool, how to add an editor, how to recover a text, and release and rollback. Two places are out of date:

- `supabase/README.md` says `author_name` is dropped. It is not.
- `README.md` describes an older seed with two published articles. There are now eight, and one draft.

## Technical debt

| Issue | Where | Effect |
|---|---|---|
| The tables accept what the site rejects | Checks in the migrations against `src/domain/article.ts:200-260` | The tool checks before it publishes. A row entered directly can still have an empty headline or an unsafe image address, and one such row fails a whole list or the homepage. |
| Slug length differs | No limit in the tables; 200 characters in `articleHandler.ts:209` and in the tool | A longer slug that is entered directly is listed but cannot be opened |
| Allowed values are repeated | Checks in `public.articles` and `editorial.articles`, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding a format or section means a migration for two tables and three code changes. Tests fail when they disagree. |
| Unknown values make the mappers throw | `src/domain/article.ts:236,250,257`, `src/editorial/model.ts` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. In the tool, so does an unknown state or format. On the site an unknown format is only left out. |
| Drafts have no history | `editorial.articles` | Only published versions are copied. An earlier draft cannot be found again. |
| The record belongs to articles only | `editorial.article_events`, `20261216090000_editor_tool.sql:79-92` | Nothing else that happens in the editorial work can be recorded there |
| Migration dates are ahead of time | `20261216090000_editor_tool.sql`, made 2026-12-15 | A new migration named after today's date would sort before it. `supabase db push` then refuses it or applies it out of order (platform knowledge). |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as a correction date |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:394-395` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:195-208` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `ArticleListPage.tsx` | Fine at today's size. A feed that adds many rows needs short rows, and later paging. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content |
| Contributor language is not marked everywhere | `ArticleView.tsx:193,269` | Screen readers may read a role or biography on an article page in the wrong language |
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews without JavaScript show only defaults; there is no preview image |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`.

## Security

- The browser holds only the public anon key and, for an editor, their own session. No secrets are in the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Editorial content is in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor is refused at once. The tests call every function as a visitor, a stranger and a removed editor.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for names that start with `editorial_`, but not for other functions in `public`. A function for a feed needs its own test.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Article text is rendered as plain text, never as HTML, and links are limited to safe addresses.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The editor tool refuses such an address.
- The function accepts calls from any origin and has no rate limit or size limit of its own.
- `netlify.toml` stops other sites from framing any page, and keeps the tool out of search engines. There is no wider content security policy.

### Open points for a feed from another system

- **No pattern to copy**: signature checks, protection against replays, timeouts and size limits for outgoing requests do not exist in the code. They have to be designed and tested from the start.
- **An open door**: a function without the platform's JWT check can be called by anyone. Its log and its answers must not tell a stranger which sources exist or why a call was refused.
- **Outgoing requests**: content may be fetched only from the configured address (US-0710). Redirects could lead elsewhere, so they need a rule.
- **Foreign text**: received text has not been through any check of Torgny's. It should be shown as plain text, as articles are.
- **Secrets**: they can only be set by hand in Supabase. A release before that would leave a function that cannot work, and nothing would report it, because the monitor does not know it.
- **Conflicting criteria**: US-0710 says both that a repeated notification "changes nothing" and that a replayed one is "refused" (EPIC-07, lines 170 and 176).
