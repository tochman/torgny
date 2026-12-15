# API Documentation

## Content API

One endpoint: `POST {VITE_SUPABASE_URL}/functions/v1/articles`. It is read-only and public, called with the public anon key in the `Authorization` and `apikey` headers. Requests and answers are JSON. `OPTIONS` answers CORS for any origin; other methods get 405.

### Actions

| Body | Answer | Notes |
|---|---|---|
| `{ "action": "get", "slug" }` | `{ "article" }` | Full row with `contributor` (including `article_count`) and `pair` or `null`. 404 for an unknown slug and for a draft. |
| `{ "action": "list", "section"?, "format"?, "contributor"?, "limit"?, "offset"? }` | `{ "articles", "total" }` | Newest first. `limit` 1 to 24, default 9. `offset` 0 to 10000, default 0. An unknown contributor gives an empty list. |
| `{ "action": "home" }` | `{ "home" }` | The slots below, each `null` when empty |
| `{ "action": "contributor", "slug" }` | `{ "contributor" }` | 404 when unknown |
| `{ "action": "contributors" }` | `{ "contributors" }` | Everyone, by name, with article counts |

Slugs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are at most 200 characters.

### Allowed values

- `section`: `politik`, `eu`, `analys`, `debatt`, `ideer`
- `format`: `analysis`, `notice`, `eu_monitor`, `big_question`, `opposing_view`, `editorial`

There is no filter for language, topic, coverage area or origin. The handler uses origin internally for the homepage only.

### Summary and full article

Lists and the homepage return summaries: `id`, `slug`, `language`, `format`, `sections`, `coverage_area`, `topic`, `paired_article_id`, `headline`, `standfirst`, `body_word_count`, `lead_image_url`, `lead_image_alt`, `published_at` and a short `contributor`.

Only `get` returns `origin`, `body`, `lead_image_credit` and `updated_at`. It also returns the deprecated `author_name`.

### Homepage slots

| Slot | Filled with |
|---|---|
| `lead` | Newest analysis |
| `big_question`, `notice`, `eu_monitor` | Newest of that format |
| `opposing` | Newest opposing view and its other side, as `first` and `second`; `null` without a complete pair |
| `contributor` | The lead's contributor. If the lead is by the editorial desk, the writer of the newest article with origin `contributor`. |
| `ad` | Newest published ad |

### Errors

`{ "error": "..." }` with 400 for an invalid request, 404 for not found, 405 for a wrong method and 500 for a failure. A 500 never includes details; those go to the function log.

## Browser addresses

| Address | Page |
|---|---|
| `/` | Homepage |
| `/articles/:slug` | Article |
| `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer` | Section; accepts `?format=` |
| `/skribenter` | All contributors |
| `/skribenter/:slug` | Contributor profile |
| anything else | Not found, marked `noindex` |

Netlify answers every address with `index.html` and status 200, so a missing page is not a 404 at the HTTP level.

## Internal interface

`ArticleRepository` in `supabase/functions/_shared/articleHandler.ts` is what the handler needs from storage: find an article or summary, list published summaries, newest ad, find, list and count contributors. Every implementation must return published rows only.

## Database access

The public roles can select published `articles`, published `ads` and all `contributors`. Supabase's own REST interface is therefore also reachable with the anon key, under the same rules. No insert, update or delete policy exists.
