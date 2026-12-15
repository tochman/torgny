# API Documentation

## Content API

One endpoint: `POST {VITE_SUPABASE_URL}/functions/v1/articles`. It is read-only and public, called with the public anon key in the `Authorization` and `apikey` headers. Requests and answers are JSON. `OPTIONS` answers CORS for any origin; other methods get 405.

The function does not look at who is calling. A signed-in person's token would give the same answers.

### Actions

| Body | Answer | Notes |
|---|---|---|
| `{ "action": "get", "slug" }` | `{ "article" }` | Full row with `contributor` (including `article_count`) and `pair` or `null`. 404 for an unknown slug and for a draft. |
| `{ "action": "list", "q"?, "section"?, "coverage"?, "format"?, "topic"?, "language"?, "contributor"?, "limit"?, "offset"? }` | `{ "articles", "total" }` | Newest first. With `q`: best match first, then newest. All filters must match. `limit` 1 to 24, default 9. `offset` 0 to 10000, default 0. An unknown contributor gives an empty list, as does a topic over 200 characters or with control characters. |
| `{ "action": "filters", "section"?, "coverage"? }` | `{ "filters" }` | Distinct `formats`, `coverage_areas`, `topics` and `languages` among the published articles in that scope. Without a scope: all published articles. |
| `{ "action": "home" }` | `{ "home" }` | The slots below, each `null` when empty |
| `{ "action": "related", "slug" }` | `{ "related": { "articles", "contributors" } }` | Up to three of each |
| `{ "action": "contributor", "slug" }` | `{ "contributor" }` | 404 when unknown |
| `{ "action": "contributors" }` | `{ "contributors" }` | Everyone, by name, with article counts |
| `{ "action": "search_contributors", "q" }` | `{ "contributors" }` | Matching contributors |

Slugs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are at most 200 characters. The database has no length limit, so a longer slug can be stored but never opened.

`q` is 2 to 100 characters after cleaning, and cannot be combined with `contributor`.

### Allowed values

- `section`: `politik`, `eu`, `analys`, `debatt`, `ideer`
- `format`: `analysis`, `notice`, `eu_monitor`, `big_question`, `opposing_view`, `editorial`, `daily_briefing`, `explainer`, `interview`, `column`, `series`
- `coverage`: `europa`, `sverige`, `varlden`
- `language`: `sv`, `en`
- `topic`: any text, compared exactly, including upper and lower case

Origin cannot be requested as a filter; the handler uses it internally for the homepage.

### Summary and full article

Lists and the homepage return summaries: `id`, `slug`, `language`, `origin`, `format`, `sections`, `coverage_area`, `topic`, `paired_article_id`, `headline`, `standfirst`, `body_word_count`, `lead_image_url`, `lead_image_alt`, `published_at` and a short `contributor`.

Only `get` returns `body`, `lead_image_credit` and `updated_at`. It also returns the deprecated `author_name`. The site does not show `updated_at`.

A full contributor, in `get`, `contributor`, `contributors`, `search_contributors` and `home`, also has `language`: the language of its role, biography and topics. The short contributor in summaries does not.

### Homepage slots

| Slot | Filled with |
|---|---|
| `lead` | Newest analysis |
| `big_question`, `notice`, `eu_monitor` | Newest of that format |
| `opposing` | Newest opposing view and its other side, as `first` and `second`; `null` without a complete pair |
| `contributor` | The lead's contributor. If the lead is by the editorial desk, the writer of the newest article with origin `contributor`. |
| `ad` | Newest published ad with placement `homepage` whose period includes now |

### Errors

`{ "error": "..." }` with 400 for an invalid request, 404 for not found, 405 for a wrong method and 500 for a failure. A 500 never includes details; those go to the function log. No answer uses 401, 403 or 409, and errors do not name a field.

## Browser addresses

| Address | Page |
|---|---|
| `/` | Homepage |
| `/articles/:slug` | Article |
| `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer` | Section; accepts `?format=`, `?coverage=`, `?topic=` and `?language=` |
| `/sverige` | Articles with coverage area Sweden; accepts the same filters except coverage |
| `/sok` | Search; accepts `?q=` and the section filters |
| `/skribenter` | All contributors |
| `/skribenter/:slug` | Contributor profile |
| `/om-torgny` | About Torgny; `#kontakt` is the contact section |
| anything else | Not found, marked `noindex` |

Addresses are the same in both interface languages.

Netlify answers every address with `index.html` and status 200, so a missing page is not a 404 at the HTTP level.

## Internal interface

`ArticleRepository` in `supabase/functions/_shared/articleHandler.ts` is what the handler needs from storage: find an article or summary, list and search published summaries, filter options, newest active ad, find, list, search and count contributors. Every implementation must return published rows only.

## Database access

The public roles can select published `articles`, published `ads` within their period, and all `contributors`. They can also run the functions below, which follow the same policies. Supabase's own REST interface is therefore also reachable with the anon key, under the same rules. No insert, update or delete policy exists.

| Function | Does |
|---|---|
| `article_filter_options` | Distinct filter values in a section or coverage area |
| `search_articles` | Ranked article search with filters and paging |
| `search_contributors` | Contributor search |
| `search_words` | Prepares search text. The generated column `articles.search_vector` depends on it, so a role that saves articles must be allowed to run it. Today `anon`, `authenticated` and `service_role` are. |

### What the database requires of an article

| Field | Rule |
|---|---|
| `slug` | Required, unique, the pattern above |
| `language` | Required: `sv` or `en` |
| `headline`, `body` | Required, but may be empty text. The site rejects empty ones. |
| `contributor_id` | Required, also for a draft |
| `format`, `origin`, `status` | Allowed values; default `editorial`, `editorial` and `draft` |
| `sections` | Allowed values; at least one when published |
| `published_at` | Required when published; may be in the future, which has no effect |
| `paired_article_id` | Only for an opposing view, and not itself |
| Standfirst, topic, coverage area, lead image, alt text, credit | Optional |

`body_word_count` and `search_vector` are generated. `updated_at` is set by a trigger on every update. A contributor with articles cannot be deleted.
