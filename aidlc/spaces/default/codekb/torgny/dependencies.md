# Dependencies

Versions are in `technology-stack.md`.

## Internal dependencies

```mermaid
flowchart TD
  App[src/app] --> Pages[src/pages]
  App -->|on demand| Tool[src/editorial]
  Pages --> Components[src/components]
  Pages --> Resources[src/resources]
  Pages --> Hooks[src/hooks]
  App --> I18n[src/i18n]
  App --> Components
  App --> Hooks
  Pages --> I18n
  Components --> Resources
  Components --> Hooks
  Components --> I18n
  Components --> Domain[src/domain]
  Components --> Lib[src/lib]
  Resources --> Domain
  Tool --> Resources
  Tool --> Components
  Tool --> Domain
  Tool --> Hooks
  Tool --> I18n
  Tool --> Lib
  Fn[supabase/functions/articles] --> Shared[supabase/functions/_shared]
  Feed[supabase/functions/feed] --> Shared
  Draft[supabase/functions/write-draft] --> Shared
  Domain -->|the editorial line only| Shared
  Cypress[cypress] --> Shared
  Scripts[scripts] --> Shared
  Scripts --> Cypress
```

Text fallback: the app uses pages, components, hooks and texts, and loads the editor tool on demand. Pages use components, resources, hooks and texts. Components use texts, domain types and helpers. Among the components, `RelatedContent` loads its own data through resources and uses a hook; the others get their data from a page. Resources use the domain. The editor tool uses resources, `ArticleView` and `AnalysisText` among the components, the domain, the metadata hook, the language and the back-button guard. Type imports from the domain elsewhere are left out. The domain takes the text of the editorial line from the shared folder. On the backend side, the three functions, Cypress and the stub server use the shared folder, and the stub server also uses the sample data in `cypress/`. The functions share no code with each other.

Two links go the other way: `editorialResource.ts` uses the types and answer checks in `src/editorial/model.ts` and `analysisModel.ts`, and the tool uses the language switch and wordmark address in `src/app/`. `src/preview/` is built on its own and uses the domain, the dictionaries and the page list in `src/app/navigation.ts`.

Rules:

- Only `src/resources/` may import Supabase, and only `editorialClient.ts` the full `supabase-js`.
- No public module may import the editor tool, except the delayed import in `App.tsx`. `src/architecture.test.ts` checks both rules. It also checks that nothing in `src/` imports `partyAttitudes`, the AI library or the code that writes drafts. What both readers and editors see therefore lives in `src/components/` or `src/domain/`, as the text and sources of an analysis do.
- `src/` and `supabase/functions/` never import each other in shipped code, with one exception: `src/domain/editorialLine.ts` passes on `_shared/editorialLine.ts`, so readers and the writer have the same text. One test, `src/domain/article.test.ts`, reads the handler and a migration to check that allowed values agree, and `src/editorial/publishCheck.test.ts` reads its cases from a database test. The contract between them is the JSON described in `api-documentation.md`, so both sides repeat the allowed values. The rule for which addresses can be links is also written twice, in `src/domain/article.ts` and in `editorial.is_safe_address`.

### Between the tables

| From | To | Note |
|---|---|---|
| `editorial.articles` | `public.articles` | Same id. Publishing copies the working version and its sources. |
| `editorial.articles` | `editorial.analysis_versions` | Only for an external analysis: the version that it publishes |
| `editorial.article_analyses` | `editorial.articles`, `editorial.analyses`, `editorial.editors` | What an article builds on. Names no version, and must name the editor who linked. |
| `editorial.analysis_versions` | `editorial.analyses` | One row for each version |
| `editorial.analysis_decisions` | `editorial.analysis_versions`, `editorial.editors` | Every decision is about one version |
| `editorial.draft_runs` | `editorial.analysis_versions`, `editorial.articles`, `editorial.editors` | The version a draft was written from, the article it became, and who asked. The version of the editorial line is a number without a table behind it. |
| `editorial.unavailable_references` | `editorial.analyses`, `editorial.editors` | |
| `editorial.analyses`, `editorial.feed_failures` | `editorial.sources` | |

No reference deletes in cascade, so an analysis with a version, decision or link cannot be removed by accident.

## External dependencies at run time

| Dependency | Why | If it fails |
|---|---|---|
| Supabase edge function and database | All content | Pages show an error with a retry button. The header, menu, footer and About page do not depend on it. |
| Supabase Auth, database API and Storage | The editor tool | Editors cannot sign in, save or upload. What is written stays on the page. Readers are not affected, except that uploaded images need Storage. |
| Riksdagsmonitor's feed | New and changed analyses | What has been received stays. Failed fetches are tried again every hour, and the tool warns when the source has not been read for three hours. Readers are not affected. |
| Anthropic's API | Writing drafts | The attempt is recorded as failed with a reason, and the editor can try again. Everything else works. |
| Netlify | Delivers the site | The site is down; the monitor raises an issue |

Riksdagsmonitor's feed and Anthropic's API are the only outside services that the backend calls. Anthropic gets the analysis, the editorial line and the attitudes to the parties, and nothing about readers or editors.

The site loads no third-party scripts, and its fonts and sample images come from its own domain. Images uploaded by editors come from Supabase Storage. An article, contributor or ad may point to an image on another https address. The documents and references in an analysis are links to other sites. Torgny never tries them; an editor can mark one that no longer works.

### Riksdagsmonitor

Torgny's side is live since 2026-12-15, and the first analyses arrived on 2026-12-16. It depends on Riksdagsmonitor's own story US-0210, which delivers the feed and the notifications. The format is the one in `feedFormat.ts`, schema version 1. A change in it must be agreed with Riksdagsmonitor: a new required field would refuse analyses without it, and a new field is dropped until Torgny knows it.

The feed does not list cited votes, and does not say which language an analysis was written in first or how it was translated. Getting that, or a checked `dok_id` for each finding, needs a new field agreed with Riksdagsmonitor. EU Parliament Monitor (US-0702) is meant to follow with configuration only, and must then use the same format.

## Package notes

- All direct runtime packages are MIT licensed, apart from the two fonts under OFL-1.1. `axe-core` (development only) is MPL-2.0. TypeScript and Lighthouse CI are Apache-2.0.
- `@supabase/supabase-js` is used in three places: in the editor tool, from `package.json`, and in each of the three edge functions, which get their own copy through their `deno.json`. Public pages use the small `functions-js` instead, because the full client would add sign-in, realtime and storage code to every reader's download.
- The Deno imports are pinned only to a major version (2 for Supabase, 1 for Anthropic), without a lock file, so a deploy can pick up a newer release.
- The Supabase CLI and Netlify CLI are installed in CI at pinned versions and are not in `package.json`.
- No vulnerability audit was run; this scan only read files.

## Content licences

Sample photos are openly licensed (CC BY, CC BY-SA or public domain) and credited in `public/images/sample/CREDITS.md`. Sample portraits come from Torgny's own design references.
