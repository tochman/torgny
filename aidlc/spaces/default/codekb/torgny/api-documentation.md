# API Documentation

## Content API

One endpoint: `POST {VITE_SUPABASE_URL}/functions/v1/articles`. It is read-only and public, called with the public anon key in the `Authorization` and `apikey` headers. Requests and answers are JSON. `OPTIONS` answers CORS for any origin; other methods get 405.

### Actions

| Body | Answer | Notes |
|---|---|---|
| `{ "action": "get", "slug" }` | `{ "article" }` | Full row with `contributor` (including `article_count`) and `pair` or `null`. 404 for an unknown slug and for a draft. |
| `{ "action": "list", "section"?, "coverage"?, "format"?, "topic"?, "language"?, "contributor"?, "limit"?, "offset"? }` | `{ "articles", "total" }` | Newest first. All filters must match. `limit` 1 to 24, default 9. `offset` 0 to 10000, default 0. An unknown contributor gives an empty list, as does a topic over 200 characters or with control characters. |
| `{ "action": "filters", "section"?, "coverage"? }` | `{ "filters" }` | Distinct `formats`, `coverage_areas`, `topics` and `languages` among the published articles in that scope. Without a scope: all published articles. |
| `{ "action": "home" }` | `{ "home" }` | The slots below, each `null` when empty |
| `{ "action": "contributor", "slug" }` | `{ "contributor" }` | 404 when unknown |
| `{ "action": "contributors" }` | `{ "contributors" }` | Everyone, by name, with article counts |

Slugs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are at most 200 characters.

### Allowed values

- `section`: `politik`, `eu`, `analys`, `debatt`, `ideer`
- `format`: `analysis`, `notice`, `eu_monitor`, `big_question`, `opposing_view`, `editorial`, `daily_briefing`, `explainer`, `interview`, `column`, `series`
- `coverage`: `europa`, `sverige`, `varlden`
- `language`: `sv`, `en`
- `topic`: any text, compared exactly, including upper and lower case

Origin cannot be requested as a filter; the handler uses it internally for the homepage. There is no text search, no way to leave out a given article, and no action for related articles.

### Summary and full article

Lists and the homepage return summaries: `id`, `slug`, `language`, `origin`, `format`, `sections`, `coverage_area`, `topic`, `paired_article_id`, `headline`, `standfirst`, `body_word_count`, `lead_image_url`, `lead_image_alt`, `published_at` and a short `contributor`.

Only `get` returns `body`, `lead_image_credit` and `updated_at`. It also returns the deprecated `author_name`.

A full contributor, in `get`, `contributor`, `contributors` and `home`, also has `language`: the language of its role, biography and topics. The short contributor in summaries does not.

### Homepage slots

| Slot | Filled with |
|---|---|
| `lead` | Newest analysis |
| `big_question`, `notice`, `eu_monitor` | Newest of that format |
| `opposing` | Newest opposing view and its other side, as `first` and `second`; `null` without a complete pair |
| `contributor` | The lead's contributor. If the lead is by the editorial desk, the writer of the newest article with origin `contributor`. |
| `ad` | Newest published ad with placement `homepage` whose period includes now |

### Errors

`{ "error": "..." }` with 400 for an invalid request, 404 for not found, 405 for a wrong method and 500 for a failure. A 500 never includes details; those go to the function log.

## Browser addresses

| Address | Page |
|---|---|
| `/` | Homepage |
| `/articles/:slug` | Article |
| `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer` | Section; accepts `?format=`, `?coverage=`, `?topic=` and `?language=` |
| `/sverige` | Articles with coverage area Sweden; accepts the same filters except coverage |
| `/skribenter` | All contributors |
| `/skribenter/:slug` | Contributor profile |
| anything else | Not found, marked `noindex` |

Addresses are the same in both interface languages.

Netlify answers every address with `index.html` and status 200, so a missing page is not a 404 at the HTTP level.

## Internal interface

`ArticleRepository` in `supabase/functions/_shared/articleHandler.ts` is what the handler needs from storage: find an article or summary, list published summaries, filter options, newest active ad, find, list and count contributors. Every implementation must return published rows only.

## Database access

The public roles can select published `articles`, published `ads` within their period, and all `contributors`. They can also run `article_filter_options(p_section, p_coverage)`, which follows the same policies. Supabase's own REST interface is therefore also reachable with the anon key, under the same rules. No insert, update or delete policy exists.
