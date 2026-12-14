# API Documentation: torgny

## External API: `articles` Supabase Edge Function

- **URL**: `POST {VITE_SUPABASE_URL}/functions/v1/articles`
- **Auth**: Supabase anon key (`Authorization: Bearer <anon>`, `apikey`); the function itself reads with the anon key so RLS applies.
- **CORS**: `Access-Control-Allow-Origin: *`; methods `POST, OPTIONS`; headers `authorization, x-client-info, apikey, content-type`. `OPTIONS` → 200 `ok`. Other methods → 405 `{error:"Method not allowed."}`.
- **Body**: JSON; invalid JSON → 400 `{error:"Request body must be valid JSON."}`.

| Action | Request | Success | Errors |
|---|---|---|---|
| `get` | `{"action":"get","slug":"<slug>"}`; slug must match `^[a-z0-9]+(-[a-z0-9]+)*$`, max 200 chars | 200 `{"article": ArticleRow}` | 400 `Invalid slug.`; 404 `Article not found.` (unknown or unpublished); 500 `Internal error.` |
| `list` | `{"action":"list"}` | 200 `{"articles": ArticleSummaryRow[]}` ordered by `published_at` desc; no pagination | 500 `Internal error.` |
| other | any | — | 400 `Unknown action.` / `Request body must be a JSON object.` |

`ArticleRow` (snake_case): `id, slug, language, origin, status, headline, standfirst|null, body, author_name, topic|null, lead_image_url|null, published_at|null, updated_at`.
`ArticleSummaryRow`: `slug, language, headline, standfirst|null, published_at|null`.

Server errors are logged with details and returned generically (no leakage). Contract sources: `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`. Used by CI smoke test and `monitor.yml` (`{"action":"list"}` must return 200).

## Database Surface (PostgREST, not used by the browser)

`public.articles`, select granted to `anon`, `authenticated`; RLS policy `articles_public_read` `using (status = 'published')`; no insert/update/delete policies (service role only). Schema detail in `component-inventory.md` (Articles Database Schema).

## Internal Frontend APIs

| Module | Export | Contract |
|---|---|---|
| `src/resources/useArticle.ts` | `useArticle(slug): ResourceHook<Article>`, `useArticleList(): ResourceHook<ArticleSummary[]>`, types `ResourceState<T>`, `ResourceHook<T>` | the only data API for pages/components |
| `src/resources/articleResource.ts` | `getArticleBySlug(slug)`, `listArticles()` → `Promise<Result<T, ArticleError>>` | 404 → `not_found`; other errors → `network`; bad payload → `invalid_data` |
| `src/resources/supabaseClient.ts` | `getSupabaseClient()`, `MissingSupabaseConfigError` | singleton; fails fast naming missing `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`; `persistSession:false` |
| `src/domain/article.ts` | `Article`, `ArticleSummary`, `Language`, `ContentOrigin`, `Result`, `ok`, `err`, `toArticle`, `toArticleSummary`, `isLanguage`, `isContentOrigin`, `InvalidArticleDataError` | framework-free |
| `src/hooks/useDocumentMeta.ts` | `useDocumentMeta({title, lang, description?, canonicalUrl?, ogLocale?, robots?})` | sets and restores head tags and `<html lang>` |

## Client Routes

| Path | Page | Notes |
|---|---|---|
| `/` | `HomePage` | title "Torgny – politik, idéer och debatt", lang `sv` |
| `/articles/:slug` | `ArticlePage` | title `<headline> – Torgny`, canonical `origin/articles/<slug>`, og:locale `sv_SE`/`en_GB` |
| `*` | `NotFoundPage` | `robots=noindex` |
