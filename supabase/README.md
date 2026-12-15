# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Content model

All tables have row level security. The public (`anon`) role can only read; nothing in the browser can write.

| Table | What it holds | Public can read |
|---|---|---|
| `contributors` | Writers and desks: `slug`, `name`, `role`, `bio`, `portrait_url`, `portrait_alt`, `topics`, and `language` (`sv` or `en`), the language that role, biography and topics are written in. The editorial desk is `torgnys-redaktion`. | Every row |
| `articles` | Every piece of content. `format` is one of `editorial`, `analysis`, `big_question`, `opposing_view`, `notice`, `eu_monitor`, `daily_briefing`, `explainer`, `interview`, `column`, `series`. `origin` is `editorial`, `contributor`, `external_analysis` or `sponsored`, and readers see it as a label. `topic` is free text and is matched exactly as entered, so "Energi" and "Energy" are two topics. `sections` is a list of `politik`, `eu`, `analys`, `debatt`, `ideer` (sections are tags; a published article needs at least one). `coverage_area` is `europa`, `sverige` or `varlden`. `contributor_id` is required. An `opposing_view` may name the other side in `paired_article_id`. `lead_image_alt` and `lead_image_credit` go with `lead_image_url`. `body_word_count` is generated from `body` and gives reading time. `search_vector` is generated from headline, standfirst, topic and body, and is what search looks in. Both follow every edit by themselves. | Published rows only |
| `ads` | Sponsored content: `sponsor_name`, `headline`, `body`, `image_url`, `image_alt`, `link_url` (https only), `status`, `placement` (one today: `homepage`), `starts_at` (default: when the row is added) and `ends_at` (optional, must be later than `starts_at`; empty means until it is unpublished). Shown with the label "Annons". No tracking. | Published rows only, from `starts_at` up to, but not including, `ends_at` |

Body text conventions, one block per paragraph separated by a blank line: `## ` starts a subheading, `> ` a pull quote, and `![alt text](/images/x.webp) Caption | Foto: Name / licence` a figure.

Images are treated (monochrome, orange band, halftone, grain) by the frontend, so editors upload ordinary photos.

## Migrations

- `20261215090000_content_model.sql`: the `contributors` and `ads` tables and the new article columns. Existing articles are moved to the editorial desk, given the `editorial` format and a section; `author_name` is dropped.
- `20261215090100_sample_content.sql`: sample content for production, so every homepage module, section and profile has something to show: the writers Bart Ketling, Erik Lund, Sofia Nilsson and Torgny EU-monitor (all fictional), articles in the first six formats, and an ad from the fictional sponsor Nordic Energy Group. It only inserts, and only what is not there yet (`on conflict do nothing` / `where not exists`), so it is safe to run again and never overwrites an editor's change. Photos are openly licensed and listed with their credits in `public/images/sample/CREDITS.md`.
- `20261215120000_finish_partial_stories.sql`: five more article formats, `contributors.language`, placement and period on `ads`, and the function `article_filter_options`. It only adds or widens, so the site and function that are live before the release keep working. Existing contributors are set to Swedish, and existing ads keep running from the time they were published.
- `20261215150000_reader_discovery.sql`: search. It adds the column `articles.search_vector` and three functions: `search_articles` (the ids of the matching published articles, best match first, and their total number), `search_contributors` (ids) and the helper `search_words`, which decides what counts as a word. It only adds, so the site and function that are live before the release keep working. Adding the column rewrites the `articles` table, which is quick with a few hundred articles. There is no index on the column yet; the file says when and how to add one.

`seed.sql` loads separate local-only rows for the database tests; it never runs in production.

## The `articles` function

One Edge Function serves all content. It takes a JSON `POST` body with an `action`, reads only published rows, and answers with snake_case JSON. Errors are `{ "error": "..." }` with 400 (bad request), 404 (not found) or 500 (internal, details only in the function log).

| Action | Body | Answer |
|---|---|---|
| `get` | `{ "action": "get", "slug": "..." }` | `{ "article": { ...row, "contributor": {...with article_count}, "pair": { "slug", "headline", "contributor_name" } \| null } }`, 404 for unknown or unpublished slugs |
| `list` | `{ "action": "list", "section"?, "coverage"?, "format"?, "topic"?, "language"?, "contributor"?: slug, "limit"?: 1–24 (default 9), "offset"?: 0–10000 }` | `{ "articles": [summary...], "total": n }`, newest first. An article must match every filter given, and `total` counts the filtered list. An unknown topic gives an empty list. With a search text `"q"` (2–100 characters) only articles that match every word are listed, best match first: headline, then standfirst, topic, author and body, and the newest first when equal. `q` and `contributor` cannot be combined |
| `filters` | `{ "action": "filters", "section"?, "coverage"? }` | `{ "filters": { "formats", "coverage_areas", "topics", "languages" } }`: the values that published articles on that page have |
| `home` | `{ "action": "home" }` | `{ "home": { "lead", "big_question", "opposing": { "first", "second" } \| null, "notice", "eu_monitor", "contributor", "ad" } }`; each slot is the newest published item of its kind, or `null`. `ad` is the newest one placed on the homepage whose period includes now |
| `contributor` | `{ "action": "contributor", "slug": "..." }` | `{ "contributor": {...with article_count} }`, 404 if unknown |
| `contributors` | `{ "action": "contributors" }` | `{ "contributors": [...with article_count] }` |
| `search_contributors` | `{ "action": "search_contributors", "q": "..." }` | `{ "contributors": [...with article_count] }`: up to three whose name, role or topics match every word, hits in the name first |
| `related` | `{ "action": "related", "slug": "..." }` | `{ "related": { "articles": [summary...], "contributors": [...] } }`: up to three articles, the same topic first and then the same contributor, without the article itself and its opposing article; and up to three other contributors on the same topic. 404 for unknown or unpublished slugs |

Search matches the beginning of words and, in the article's own language, their inflected forms. The search text is never written to the function log.

The request logic lives in `functions/_shared/articleHandler.ts` and is unit tested with Vitest; `functions/articles/index.ts` only wires it to the database. The Cypress tests and the Lighthouse check run the same handler over sample data (`cypress/fixtures/site.ts`, `scripts/articles-stub-server.ts`), so they need no running Supabase.

## Release and rollback

A release applies the migrations, then deploys the function, then the site, so each step must work with the older version of the next.

- **New formats wait for the site.** Give no article one of the five formats added in `20261215120000_finish_partial_stories.sql` until the new site is live. The site before it fails on a format it does not know, and takes the whole list down with it.
- **Roll back the site first, then the function.** The new site needs the new function, also for search and related content. If an article already has a new format, change its format before rolling back the site. The migration can stay: the older function and site work with it.

## Tests

`supabase start` then `supabase test db` runs the pgTAP tests in `tests/` against the migrations and `seed.sql`: drafts, unpublished ads and ads outside their period stay hidden from the public role, the public role cannot write, every homepage format and every section has published sample content, the filter options come from published articles only, search finds and ranks published articles and contributors and never a draft, and the content rules (published needs a section, only opposing views pair, https ad links, an ad ends after it starts) hold. This needs Docker.
