# Dependencies

Versions are in `technology-stack.md`.

## Internal dependencies

```mermaid
flowchart TD
  App[src/app] --> Pages[src/pages]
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
  Fn[supabase/functions/articles] --> Shared[supabase/functions/_shared]
  Cypress[cypress] --> Shared
  Scripts[scripts] --> Shared
  Scripts --> Cypress
```

Text fallback: the app uses pages, components, hooks and texts. Pages use components, resources, hooks and texts. Components use texts, domain types and helpers. Among the components, `RelatedContent` loads its own data through resources and uses a hook; the others get their data from a page. Resources use the domain. Type imports from the domain elsewhere are left out. On the backend side, the function, Cypress and the stub server all use the shared handler, and the stub server also uses the sample data in `cypress/`.

Rules:

- Only `src/resources/` may import Supabase.
- `src/` and `supabase/functions/` never import each other in shipped code. One test, `src/domain/article.test.ts`, reads the handler and a migration to check that allowed values agree. The contract between them is the JSON described in `api-documentation.md`, so both sides repeat the allowed values.

## External dependencies at run time

| Dependency | Why | If it fails |
|---|---|---|
| Supabase edge function and database | All content | Pages show an error with a retry button. The header, menu, footer and About page do not depend on it. |
| Netlify | Delivers the site | The site is down; the monitor raises an issue |

The site loads no third-party scripts, and its fonts and sample images come from its own domain. An article, contributor or ad may point to an image on another https address.

## Package notes

- All direct runtime packages are MIT licensed, apart from the two fonts under OFL-1.1. `axe-core` (development only) is MPL-2.0. TypeScript and Lighthouse CI are Apache-2.0.
- `@supabase/supabase-js` is in `package.json`, but nothing in `src/` imports it. The edge function gets its own copy through `deno.json`. `src/resources/supabaseClient.ts` explains the choice: the full client would add sign-in, realtime and storage code to every reader's download.
- That Deno import is pinned only to major version 2, without a lock file, so a deploy can pick up a newer release.
- The Supabase CLI and Netlify CLI are installed in CI at pinned versions and are not in `package.json`.
- No vulnerability audit was run; this scan only read files.

## Content licences

Sample photos are openly licensed (CC BY, CC BY-SA or public domain) and credited in `public/images/sample/CREDITS.md`. Sample portraits come from Torgny's own design references.
