# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Content model

All tables have row level security. The public (`anon`) role can only read; nothing in the browser can write.

| Table | What it holds | Public can read |
|---|---|---|
| `contributors` | Writers and desks: `slug`, `name`, `role`, `bio`, `portrait_url`, `portrait_alt`, `topics`. The editorial desk is `torgnys-redaktion`. | Every row |
| `articles` | Every piece of content. `format` is one of `editorial`, `analysis`, `big_question`, `opposing_view`, `notice`, `eu_monitor`. `sections` is a list of `politik`, `eu`, `analys`, `debatt`, `ideer` (sections are tags; a published article needs at least one). `coverage_area` is `europa`, `sverige` or `varlden`. `contributor_id` is required. An `opposing_view` may name the other side in `paired_article_id`. `lead_image_alt` and `lead_image_credit` go with `lead_image_url`. `body_word_count` is generated from `body` and gives reading time. | Published rows only |
| `ads` | Sponsored content: `sponsor_name`, `headline`, `body`, `image_url`, `image_alt`, `link_url` (https only), `status`. Shown with the label "Annons". No tracking. | Published rows only |

Body text conventions, one block per paragraph separated by a blank line: `## ` starts a subheading, `> ` a pull quote, and `![alt text](/images/x.webp) Caption | Foto: Name / licence` a figure.

Images are treated (monochrome, orange band, halftone, grain) by the frontend, so editors upload ordinary photos.

## Migrations

- `20261215090000_content_model.sql`: the `contributors` and `ads` tables and the new article columns. Existing articles are moved to the editorial desk, given the `editorial` format and a section; `author_name` is dropped.
- `20261215090100_sample_content.sql`: sample content for production, so every homepage module, section and profile has something to show: the writers Bart Ketling, Erik Lund, Sofia Nilsson and Torgny EU-monitor (all fictional), articles in every format, and an ad from the fictional sponsor Nordic Energy Group. It only inserts, and only what is not there yet (`on conflict do nothing` / `where not exists`), so it is safe to run again and never overwrites an editor's change. Photos are openly licensed and listed with their credits in `public/images/sample/CREDITS.md`.

`seed.sql` loads separate local-only rows for the database tests; it never runs in production.

## The `articles` function

One Edge Function serves all content. It takes a JSON `POST` body with an `action`, reads only published rows, and answers with snake_case JSON. Errors are `{ "error": "..." }` with 400 (bad request), 404 (not found) or 500 (internal, details only in the function log).

| Action | Body | Answer |
|---|---|---|
| `get` | `{ "action": "get", "slug": "..." }` | `{ "article": { ...row, "contributor": {...with article_count}, "pair": { "slug", "headline", "contributor_name" } \| null } }`, 404 for unknown or unpublished slugs |
| `list` | `{ "action": "list", "section"?, "format"?, "contributor"?: slug, "limit"?: 1–24 (default 9), "offset"?: 0–10000 }` | `{ "articles": [summary...], "total": n }`, newest first |
| `home` | `{ "action": "home" }` | `{ "home": { "lead", "big_question", "opposing": { "first", "second" } \| null, "notice", "eu_monitor", "contributor", "ad" } }`; each slot is the newest published item of its kind, or `null` |
| `contributor` | `{ "action": "contributor", "slug": "..." }` | `{ "contributor": {...with article_count} }`, 404 if unknown |
| `contributors` | `{ "action": "contributors" }` | `{ "contributors": [...with article_count] }` |

The request logic lives in `functions/_shared/articleHandler.ts` and is unit tested with Vitest; `functions/articles/index.ts` only wires it to the database. The Cypress tests and the Lighthouse check run the same handler over sample data (`cypress/fixtures/site.ts`, `scripts/articles-stub-server.ts`), so they need no running Supabase.

## Tests

`supabase start` then `supabase test db` runs the pgTAP tests in `tests/` against the migrations and `seed.sql`: drafts and unpublished ads stay hidden from the public role, the public role cannot write, every format and section has published sample content, and the content rules (published needs a section, only opposing views pair, https ad links) hold. This needs Docker.
