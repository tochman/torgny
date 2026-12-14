# Code Structure: torgny

Single npm package at the repo root; no workspaces. Component responsibilities are in `component-inventory.md`; versions in `technology-stack.md`.

## Directory Layout

```
./
├── index.html                 SPA entry (lang="sv", wordmark favicon)
├── src/
│   ├── main.tsx               createRoot, StrictMode, imports styles/global.css
│   ├── app/                   App.tsx (routes), Layout.tsx (skip link, header, main)
│   ├── pages/                 HomePage, ArticlePage, NotFoundPage
│   ├── components/            ArticleView, OriginLabel, StatusMessage
│   ├── hooks/                 useDocumentMeta
│   ├── resources/             supabaseClient, articleResource, useArticle (only Supabase importers)
│   ├── domain/                article.ts (types, Result, mappers)
│   ├── styles/                tokens.css, global.css
│   ├── test/                  factories.ts, setup.ts
│   ├── architecture.test.ts   resource-pattern guard
│   └── vite-env.d.ts          typed VITE_SUPABASE_* env
├── supabase/
│   ├── config.jsonc           local stack (Postgres 17, Deno 2)
│   ├── migrations/            20261214130000_create_articles.sql
│   ├── seed.sql               2 published + 1 draft article
│   ├── tests/                 articles.test.sql (pgTAP)
│   └── functions/
│       ├── articles/          index.ts (Deno.serve adapter), deno.json
│       └── _shared/           articleHandler.ts (+ .test.ts)
├── cypress/                   e2e/article.cy.ts, support/ (stubArticlesApi, cypress-axe), fixtures/
├── .github/workflows/         ci.yml, monitor.yml
├── docs/                      design/, epics/, user-stories/ (drafts)
└── assets/design/             wordmark SVG, mockups, avatars
```

## File Classification

| Category | Files |
|---|---|
| Model/Entity | `src/domain/article.ts`; `ArticleRow`/`ArticleSummaryRow` in `supabase/functions/_shared/articleHandler.ts` |
| Controller/Handler | `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`; routes in `src/app/App.tsx` |
| Service/UseCase | `src/resources/useArticle.ts` (generic `useResource`) |
| Repository/DAO | `src/resources/articleResource.ts`, `src/resources/supabaseClient.ts`; `createRepository()` in `functions/articles/index.ts` |
| UI (views) | `src/pages/*.tsx`, `src/components/*.tsx`, `src/app/Layout.tsx` |
| Utility/Helper | `src/hooks/useDocumentMeta.ts` |
| Configuration | root configs, `supabase/config.jsonc`, `netlify.toml`, `deno.json` |
| Test | `src/**/*.test.ts(x)`, `src/test/`, `supabase/functions/_shared/*.test.ts`, `cypress/`, `supabase/tests/` |
| Migration | `supabase/migrations/`, `supabase/seed.sql` |
| Static/Asset | `src/styles/*.css`, `assets/design/*` |

## Code Patterns

- **Resource pattern**: pages use hooks returning `ResourceHook<T>` = `{state:'loading'} | {state:'ready',data} | {state:'error',error}` plus `reload()`; stale results are discarded by request `key`.
- **Result type**: `Result<T,E>` with `ok()`/`err()` helpers; resources never throw to callers.
- **Validating mappers**: `toArticle`/`toArticleSummary` throw `InvalidArticleDataError`, blank optionals are omitted (FR1.5).
- **Pure handler + adapter** in the edge function, with injected repository and logger.
- **Naming**: PascalCase components, camelCase hooks/functions, BEM CSS classes (`article__headline`, `site-header__wordmark`), `data-testid` hooks for tests, requirement IDs in comments.
- **Strings**: UI copy inline in Swedish; per-language maps (`Record<Language,string>`) for article-language text.
- **Tests co-located** with sources; modules under test imported after `vi.mock` via top-level `await import`.
