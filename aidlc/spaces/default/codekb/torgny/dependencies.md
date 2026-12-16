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
  Cypress[cypress] --> Shared
  Scripts[scripts] --> Shared
  Scripts --> Cypress
```

Text fallback: the app uses pages, components, hooks and texts, and loads the editor tool on demand. Pages use components, resources, hooks and texts. Components use texts, domain types and helpers. Among the components, `RelatedContent` loads its own data through resources and uses a hook; the others get their data from a page. Resources use the domain. The editor tool uses resources, `ArticleView` among the components, the domain, the metadata hook, the language and the back-button guard. Type imports from the domain elsewhere are left out. On the backend side, both functions use the shared code, Cypress and the stub server use the shared article handler, and the stub server also uses the sample data in `cypress/`.

Two links go the other way: `editorialResource.ts` uses the types and answer checks in `src/editorial/`, and the tool uses the language switch and wordmark address in `src/app/`.

Rules:

- Only `src/resources/` may import Supabase, and only `editorialClient.ts` the full `supabase-js`.
- No public module may import the editor tool, except the delayed import in `App.tsx`. `src/architecture.test.ts` checks both rules.
- `src/` and `supabase/functions/` never import each other in shipped code. One test, `src/domain/article.test.ts`, reads the handler and a migration to check that allowed values agree, and `src/editorial/publishCheck.test.ts` reads its cases from a database test. The contract between them is the JSON described in `api-documentation.md`, so both sides repeat the allowed values.

## External dependencies at run time

| Dependency | Why | If it fails |
|---|---|---|
| Supabase edge function `articles` and database | All content | Pages show an error with a retry button. The header, menu, footer and About page do not depend on it. |
| Supabase Auth, database API and Storage | The editor tool | Editors cannot sign in, save or upload. What is written stays on the page. Readers are not affected, except that uploaded images need Storage. |
| Netlify | Delivers the site | The site is down; the monitor raises an issue |
| Riksdagsmonitor's feed | Analyses for editors | The failure is recorded and shown in the tool, and the next hourly read tries again. Readers are not affected. |

The site loads no third-party scripts, and its fonts and sample images come from its own domain. Images uploaded by editors come from Supabase Storage. An article, contributor or ad may point to an image on another https address.

### Riksdagsmonitor

The feed is read from `https://riksdagsmonitor.netlify.app/feed/v1`, stored in `editorial.sources`. The agreed format is in `supabase/functions/_shared/feedFormat.ts`, and the notifications are described in `api-documentation.md`. It is the only service that Torgny fetches from and the only one that calls Torgny. Both sides must have the same secret; without it notifications are refused and only the hourly read works. EU Parliament Monitor (US-0702) is meant to follow with configuration only.

## Netlify

The release uploads the built site with `netlify deploy --prod --dir=dist --no-build --json` (`ci.yml:206-214`), and the rules in `netlify.toml` apply. Netlify does not build the project itself.

The project has no `netlify/` folder and no function configured, so only files are uploaded today. For code that would run at Netlify:

- The source of netlify-cli 26.2.0 bundles edge functions also with `--no-build`, when a folder with them exists. This was read on 2026-12-15, not tried. There are reports of versions 16 and 17 that left them out.
- The command gives the code no environment values. They would have to be set at Netlify or in the command.
- `vite preview`, which Cypress and Lighthouse use, runs neither such code nor the rules in `netlify.toml`.
- ESLint covers every TypeScript file. `tsc` and Vitest cover only the folders they name (`tsconfig.*.json`, `vitest.config.ts`), so a new folder has to be added.

## Platforms that show link previews

Nothing in the code depends on them yet. US-0111 names eight: Facebook, Messenger, WhatsApp, LinkedIn, X, Bluesky, Slack and iMessage. Each fetches the page by itself and may keep what it found.

Torgny's images are nearly all WebP. Secondary sources say that these platforms now accept it, and older reports that LinkedIn did not. No official overview was found, and nothing was tried.

## Package notes

- All direct runtime packages are MIT licensed, apart from the two fonts under OFL-1.1. `axe-core` (development only) is MPL-2.0. TypeScript and Lighthouse CI are Apache-2.0.
- `@supabase/supabase-js` is used twice: in the editor tool, from `package.json`, and in the edge functions, which get their own copy through `deno.json`. Public pages use the small `functions-js` instead, because the full client would add sign-in, realtime and storage code to every reader's download.
- The Deno import is pinned only to major version 2, without a lock file, so a deploy can pick up a newer release.
- The Supabase CLI and Netlify CLI are installed in CI at pinned versions and are not in `package.json`. netlify-cli 27 could not be installed when the pin was made (`ci.yml:209`).
- No vulnerability audit was run; this scan only read files.

## Content licences

Sample photos are openly licensed (CC BY, CC BY-SA or public domain) and credited in `public/images/sample/CREDITS.md`. Sample portraits come from Torgny's own design references.
