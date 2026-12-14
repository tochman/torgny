# Dependencies: torgny

Package versions are recorded once in `technology-stack.md`.

## External Runtime Dependencies

| Dependency | Used by | Purpose |
|---|---|---|
| `react`, `react-dom` | `src/**` | UI rendering |
| `react-router-dom` | `src/app`, `src/pages` | routing and links |
| `@supabase/supabase-js` | `src/resources/supabaseClient.ts` only; `supabase/functions/articles/index.ts` (Deno import map) | function invocation; table select in the function |

## External Services

| Service | Used for | Configuration |
|---|---|---|
| Supabase hosted project | Postgres, Edge Functions | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (build-time, public); function gets `SUPABASE_URL`/`SUPABASE_ANON_KEY` from the runtime; deploy uses `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` secrets |
| Netlify | static hosting (`https://torgny.netlify.app`) | `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` secrets |
| GitHub Actions / Issues | CI/CD, monitor alerts | `ci.yml`, `monitor.yml` |
| Wikimedia Commons | seed lead-image URL (hot-linked) | `supabase/seed.sql` |

## Internal Module Dependencies

```
src/main.tsx            -> app/App, styles/global.css
src/app/App.tsx         -> pages/{HomePage,ArticlePage,NotFoundPage}, app/Layout
src/app/Layout.tsx      -> assets/design/torgny-wordmark.svg
src/pages/HomePage      -> components/StatusMessage, hooks/useDocumentMeta, resources/useArticle
src/pages/ArticlePage   -> components/{ArticleView,StatusMessage}, domain/article (types), hooks/useDocumentMeta, resources/useArticle, pages/NotFoundPage
src/pages/NotFoundPage  -> hooks/useDocumentMeta
src/components/ArticleView -> components/OriginLabel, domain/article (types)
src/components/OriginLabel -> domain/article (types)
src/resources/useArticle      -> resources/articleResource, domain/article (types)
src/resources/articleResource -> resources/supabaseClient, domain/article
src/resources/supabaseClient  -> @supabase/supabase-js
supabase/functions/articles/index.ts -> _shared/articleHandler.ts, @supabase/supabase-js
```

No circular references. Boundary rule: nothing outside `src/resources/` imports `@supabase/*` or `supabaseClient` (ESLint + `src/architecture.test.ts`).

## Cross-Boundary Contract Coupling

The article row shape is repeated in four places that must change together: the migration columns, `ARTICLE_COLUMNS`/`SUMMARY_COLUMNS` in `functions/articles/index.ts`, `ArticleRow`/`ArticleSummaryRow` in `_shared/articleHandler.ts`, and the mappers in `src/domain/article.ts` (plus `src/test/factories.ts` and `cypress/fixtures/*.json`). The origin list is likewise duplicated in the SQL check constraint and `CONTENT_ORIGINS`.
