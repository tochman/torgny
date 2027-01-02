# API Documentation

The APIs are the content API for readers, the database functions of the tool (for editors and for contributors), and eight more edge functions: for analyses from other sites, drafts, images on Wikimedia Commons, the contact form, claps, invitations and passwords, e-mails about texts, and contributors' pictures.

## Content API

One endpoint: `POST {VITE_SUPABASE_URL}/functions/v1/articles`. It is read-only and public, called with the public anon key in the `Authorization` and `apikey` headers. Requests and answers are JSON. `OPTIONS` answers CORS for any origin; other methods get 405.

The function does not look at who is calling. A signed-in person's token would give the same answers. It stores nothing, and reads neither the caller's IP address nor any header about the reader.

Every query for articles in `supabase/functions/articles/index.ts` filters `status = 'published'`, on top of the read policy that also requires `published_at <= now()`. This holds for `get`, `related`, the opposing side, the other language, lists, search (ids from `search_articles`, then rows by id with the same filter), filter options and contributor counts. An article whose public row is not published is therefore absent from every answer, and `get` and `related` answer 404 for it.

### Actions

| Body | Answer | Notes |
|---|---|---|
| `{ "action": "get", "slug" }` | `{ "article" }` | Full row with `contributor` (including `article_count`, or `null` for an external analysis), `pair` or `null`, `language_version` or `null`, `translation` or `null`, `corrections`, `first_published_at` and `changed_at`. 404 for an unknown slug, a draft and a scheduled article. |
| `{ "action": "list", "q"?, "section"?, "coverage"?, "format"?, "topic"?, "language"?, "contributor"?, "limit"?, "offset"? }` | `{ "articles", "total" }` | Newest first, then by id. With `q`: best match first, then newest. All filters must match; `language` is one of them. `limit` 1 to 24, default 9. `offset` 0 to 10000, default 0. An unknown contributor gives an empty list, as does a topic over 200 characters or with control characters. |
| `{ "action": "filters", "section"?, "coverage"? }` | `{ "filters" }` | Distinct `formats`, `coverage_areas`, `topics` and `languages` among the published articles in that scope. Without a scope: all published articles. |
| `{ "action": "home" }` | `{ "home" }` | The slots below, each `null` when empty. Takes only `reader_language`. |
| `{ "action": "related", "slug" }` | `{ "related": { "articles", "contributors" } }` | Up to three of each. First the same topic, then the same contributor. Leaves out the article itself, its opposing side and its linked translation or original, and with a `reader_language` also the other language of an external analysis. Articles that can be read in that language then come first. 404 when the article is not published. |
| `{ "action": "contributor", "slug" }` | `{ "contributor" }` | 404 when unknown or hidden |
| `{ "action": "contributors" }` | `{ "contributors" }` | Everyone who is visible, by name, with article counts. Nothing on the site asks for it since US-0213 replaced the list on `/skribenter`; the tool uses `editorial_contributors`. |
| `{ "action": "search_contributors", "q" }` | `{ "contributors" }` | Matching contributors |
| `{ "action": "saved", "slugs" }` | `{ "saved" }` | Those of 1 to 50 addresses that are public, for the reading list. Each has `slug`, `versions` and an `article` summary. The addresses come from the reader's browser and are not stored. |

Slugs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are at most 200 characters. The tool keeps that limit, but the table does not: a longer slug that is entered directly can never be opened.

`q` is 2 to 100 characters after cleaning, and cannot be combined with `contributor`. It also finds an external analysis by the name of its source. Two linked language versions that both match are one hit and count once in `total`: the one in the reader's language, or without one the better match, or the original when they are equal. The two languages of an external analysis are two hits.

`reader_language` (`sv` or `en`) can be sent with every action except `get` and `filters`, which do not use it. Of two published language versions that both match, only the one in that language is then given and counted. Another value gives 400, "Unknown reader language." Without it, each version is an article of its own. `list` ignores it when `language` is given. The site always sends it.

The homepage, the sections and the articles are asked for by a script in `index.html` before the code is loaded. `articleResource.ts` uses that answer only when it is the same request.

### Allowed values

- `section`: `politik`, `eu`, `analys`, `debatt`, `ideer`
- `format`: `analysis`, `notice`, `eu_monitor`, `big_question`, `opposing_view`, `editorial`, `daily_briefing`, `explainer`, `interview`, `column`, `series`
- `coverage`: `europa`, `sverige`, `varlden`
- `language`: `sv`, `en`
- `origin`: `editorial`, `contributor`, `external_analysis`, `sponsored`
- `topic`: any text, compared exactly, including upper and lower case

Origin cannot be requested as a filter; the handler uses it internally for the homepage.

### Summary and full article

Lists and the homepage return summaries: `id`, `slug`, `language`, `origin`, `format`, `sections`, `coverage_area`, `topic`, `paired_article_id`, `headline`, `standfirst`, `body_word_count`, `lead_image_url`, `lead_image_alt`, `published_at`, `source_name` and a short `contributor`. For an external analysis `contributor` is null and `source_name` names its source. Only a search hit also has `other_language`: the `slug` and `language` of its linked, published version, or `null`. Summaries in other lists, on the homepage and in related content lack the field.

Only `get` returns `body`, `lead_image_credit`, `lead_image_source_url`, `provenance` and `updated_at`. It also returns the deprecated `author_name`. The site requires `updated_at` but does not show it, and it is no date of a change that readers would notice (see `architecture.md`, "Updates, Corrections and Contact Today"). `lead_image_source_url` is the page of an image from Wikimedia Commons; the credit links to it, and the site drops any other address.

`provenance` is described below. `language_version` holds the `slug`, `headline` and `language` of the published article with the same external analysis in the other language, found by the `id` in `analysis` at each request. It is always `null` for Torgny's own articles. They have `translation` instead: `null` without a link, or `mark` (`machine`, `reviewed`, `author_approved`, or `null` on the original) and `other` (`slug`, `headline`, `language`, or `null` when the original is not published). `pair` is for opposing views only. A `paired_article_id` that points at an article that is not published gives no `pair`.

`corrections` is a list, the newest first, of `what_changed`, `why` and `published_at`; empty without any. The site reads a missing list as empty.

`first_published_at` is set only when the article has been published again since, and `changed_at` only when changes have been published after `published_at`. Otherwise they are `null`, and the site reads a missing one the same way.

No action takes a list of ids (`saved` takes addresses), and none requires or uses a sign-in.

A full contributor, in `get`, `contributor`, `contributors`, `search_contributors` and `home`, also has `language`: the language of its role, biography and topics. The short contributor in summaries does not.

### Provenance

`null`, or an object with the keys below. An external analysis has `analysis`; an article of Torgny's own can have the other two. It is made by `editorial.provenance` and passed on as it is.

| Key | For | Holds |
|---|---|---|
| `analysis` | An external analysis | `id`, `source`, `page_url`, `published_on`, `changed_on`, `covers`, `version`, `documents` (`id`, `title`, `url`, `state`) and `finding_sources` (`name`, `url`, `state`) |
| `built_on` | An own article that is linked to analyses | A list of `id`, `title`, `language`, `source`, `version` and `page_url` |
| `ai` | A perspective piece | `line_version`, the version of the editorial line it was written from. The site uses only that the key is there. |

The `state` of a reference is `available`, `missing` (no address), `unusable` (not a whole https address) or `unavailable` (marked by an editor). Only an available one has a `url`. Which version is named is in `architecture.md`.

### Homepage slots

| Slot | Filled with |
|---|---|
| `lead` | Newest article with the format analysis, external analyses left out |
| `editorial` | Newest article with the format editorial |
| `big_question`, `notice`, `eu_monitor` | Newest of that format |
| `opposing` | Newest opposing view and its other side, as `first` and `second`; `null` without a complete pair |
| `contributor` | The lead's contributor. If the lead is by the editorial desk, the writer of the newest article with origin `contributor`. |
| `ad` | Newest published ad with placement `homepage` whose period includes now |

### Errors

`{ "error": "..." }` with 400 for an invalid request, 404 for not found, 405 for a wrong method and 500 for a failure. A 500 never includes details; those go to the function log. The function itself never answers 401, 403 or 409, and errors do not name a field. On the site, `invoke` in `articleResource.ts` tells only 404 apart (`not_found`); every other error status becomes `network`, so a refused request looks like a lost connection.

The log gets the name of the action and the database's error. For `saved`, and for every request with `q`, it gets only the error's code, because an error can quote the database request, which holds what the reader has saved or searched for (`articleHandler.ts:880-887`, US-1002).

## Editor tool functions

Called as `POST {VITE_SUPABASE_URL}/rest/v1/rpc/<name>` with the person's own sign-in. The tool begins with `tool_me`, which answers who it is: `editor` with a name; `contributor` with name, id, language, byline and the terms to accept, if any; or `none`.

There are forty-nine `editorial_*` functions. Every one except `editorial_me` refuses a caller who is not an editor right now. Where the newest text of each stands is in `code-structure.md`, under "Newest definitions". A function about one article answers `state_changed` or `not_found` when a contributor holds it.

About articles and contributors:

| Function | Arguments | Answer |
|---|---|---|
| `editorial_me` | none | The editor's name, or `null`. Nothing about rights. |
| `editorial_list` | none | Every article that editors may see in the list, archived ones included, with `language`, `state`, `archived`, `has_changes`, `flagged`, `written_with_ai` and dates, the most recently changed first. A contributor's text is there once it has been accepted, with `contributor_state` when its writer holds it. `has_changes` includes changed sources. `flagged`: a linked analysis is withdrawn, or a perspective piece was written from an older version, and nobody has handled it. It does not say which articles are linked as translations. |
| `editorial_get` | `p_id` | One working version, or `null`. Also who created, saved and last released it, whether it is archived and whether the caller may delete it, `analysis` (id, version and source name, for an external analysis), `provenance` as it would be now, and `sources_changed`. A perspective piece has `draft`: its analysis, `written_from`, `newest_version`, `flagged`, `claims`, `marked_claims`, `model`, `line_version` and `attitudes` (version and when it was saved, or null). A contributor's text says whose it is, what was suggested, whether the person has access and whether it has been public. It has neither the published text nor the kept versions. |
| `editorial_versions` | `p_id` | Every kept version of an article, newest first: `id`, `action`, `at`, `publish_at`, `actor` (null for an imported one) and `content` without `provenance`. An empty list for an unknown article, one that was never published or one that a contributor holds. Works for an archived one. |
| `editorial_save` | `p_id`, `p_revision`, `p_article` | `saved`, `conflict`, `problems`, `slug_taken`, `slug_locked`, `origin_protected`, `state_changed` or `not_found` |
| `editorial_publish` | `p_id`, `p_revision`, `p_action`, `p_publish_at` | `done`, `conflict`, `problems`, `time_passed`, `time_invalid`, `state_changed` or `not_found`. Actions: `publish` (a draft or scheduled article), `schedule` (a draft), `reschedule` (a scheduled one), `update` (a published or scheduled one). Each keeps a copy of the version. For a contributor's text it also writes what was published to the writer's copy, and records a decision, except for `update`. |
| `editorial_unpublish` | `p_id`, `p_revision` | As `editorial_publish`. Sets the public row to `draft` without a date and records `unpublished` or `unscheduled`; the working version is untouched, except that a contributor's text goes back to the contributor as last published. `state_changed` for a draft. |
| `editorial_discard` | `p_id`, `p_revision` | As `editorial_publish`. Replaces the working version with the public one. |
| `editorial_archive` | `p_id`, `p_revision`, `p_reason` | `done` with the article, `conflict`, `already_archived`, `state_changed` while a contributor's text waits, or `not_found`. Takes the public row down. |
| `editorial_restore` | `p_id`, `p_revision`, `p_reason` | `done` with the article as a draft, `conflict`, `not_archived` or `not_found`. Out of the archive; nothing to do with versions. |
| `editorial_delete` | `p_id`, `p_revision`, `p_reason` | `done` with `images`, the files the tool shall now remove, `conflict`, `not_allowed` for an editor who is not an administrator, `not_archived` or `not_found`. Made anew in `20261231140000`, also for a contributor's text that is not archived. |
| `editorial_translation` | `p_id` | `done` with `translation` (role, the other article with its state, mark, who and when, and whether either text has changed since) or `null` and then `originals`, the articles it can be linked to; or `not_found` |
| `editorial_set_translation` | `p_article`, `p_original`, `p_mark` | As `editorial_translation`, or `archived`, `origin_protected` (an external analysis), `already_linked` or `same_language`. Also sets the mark again. Applies at once, without a revision. |
| `editorial_remove_translation` | `p_article` | As `editorial_translation`, or `archived`. Works from either side. |
| `editorial_contributors` | none | Every profile, hidden ones too |
| `editorial_save_contributor` | `p_id`, `p_updated_at`, `p_contributor` | `saved`, `conflict` (without who), `problems` or `not_found` |

About contributors' texts and access (US-0201):

| Function | Arguments | Answer |
|---|---|---|
| `editorial_waiting` | none | The texts that wait for a decision, the oldest first. One entry for each text, with whether it has been submitted before. |
| `editorial_past_submissions` | `p_before_at`, `p_before_id` | 20 at a time of those that left the list without being published, from the last 12 months |
| `editorial_records` | `p_id` | `done` with every submission and decision about a text and its comments, or `not_found` |
| `editorial_return`, `editorial_decline` | `p_id`, `p_revision`, `p_comment` | `done`, `comment_missing`, `conflict`, `state_changed` or `not_found`. A comment is at most 2,000 characters. Only for a text that waits; the contributor then holds the article, and editors can no longer open it. |
| `editorial_declined_text` | `p_id` | `done` with the article, only to read, or `not_found` |
| `editorial_access` | none | Everybody who is or has been invited: name, address, language, state (`invited`, `active`, `removed`), profile and the latest invitation |
| `editorial_removal_preview` | `p_contributor` | What would happen to the person's texts |
| `editorial_remove_access` | `p_contributor` | `done` or `not_found`. Applies at once. |
| `editorial_restore_access` | `p_contributor` | `active`, `must_be_invited`, `is_editor`, `state_changed` or `not_found` |
| `editorial_connect_profile` | `p_contributor`, `p_profile` | `done`, `profile_taken`, `has_texts` or `not_found` |
| `editorial_save_profile` | `p_contributor`, `p_id`, `p_updated_at`, `p_profile` | As `editorial_save_contributor`, and `has_texts`. A new profile is hidden until the person's first text is public. |

About changes to contributors' published texts (`20270101090000_published_changes.sql`, US-0211):

| Function | Arguments | Answer |
|---|---|---|
| `editorial_change` | `p_id` | `done` with the change that waits beside what readers see, `state_changed` when none waits, or `not_found` |
| `editorial_save_change` | `p_id`, `p_revision`, `p_content` | `saved` with the change, `problems`, `conflict`, or as above |
| `editorial_return_change` | `p_id`, `p_revision`, `p_comment` | `done`, `comment_missing`, `conflict`, or as above |
| `editorial_publish_change` | `p_id`, `p_revision`, `p_article_revision`, `p_correct`, `p_what_changed`, `p_why`, `p_replace` | `done`, `no_answer` (nobody has said whether readers need a correction), `problems`, `conflict`, `has_changes` (editors have changes that are not published), `unchanged`, or as above |

About reports and corrections (`20261228090000_article_corrections.sql`). All but the first answer `done` with the same fields as it, for the article:

| Function | Arguments | Answer |
|---|---|---|
| `editorial_corrections` | `p_article` (default null, for all) | The reports with their decisions and the corrections, the newest first, also of deleted articles |
| `editorial_add_report` | `p_article`, `p_summary`, `p_received_on` | `done` or `not_found` |
| `editorial_decide_report` | `p_report`, `p_outcome`, `p_note` | `done`, `not_found`, `already_open` or `already_closed`. Outcomes: `corrected`, `no_error`, `other`, `reopened`. A note is required to close. |
| `editorial_publish_correction` | `p_article`, `p_what_changed`, `p_why`, `p_report` (may be null) | `done`, `not_found` or `not_published`. Applies at once, without a revision, and does not publish the text. |
| `editorial_withdraw_correction` | `p_correction`, `p_note` | `done`, `not_found` or `already_withdrawn` |

A text is at most 2,000 characters. An empty or too long one raises 22023.

About analyses:

| Function | Arguments | Answer |
|---|---|---|
| `editorial_analyses` | none | `sources` with the last read and its failure, `analyses` with the newest first, each with `decision` and `published`, and `failures` |
| `editorial_analysis` | `p_id` | One analysis, or `null`: the fields of the list, plus `version` and `content` of the latest version with text, `changes` of the current version, all `decisions`, the `marks` on references, and the `articles` that publish it or build on it, each with its `state` |
| `editorial_decide` | `p_analysis`, `p_version`, `p_decision`, `p_note` | `done` with the analysis, `new_version`, `withdrawn`, `problems` or `not_found`. Decisions: `held`, `selected`, `rejected`, `needs_review`. A note is at most 2,000 characters. |
| `editorial_mark_reference` | `p_analysis`, `p_address`, `p_unavailable` | `done` with the analysis, or `not_found`. Only an https address that is in the analysis can be marked. |
| `editorial_prepare_analysis` | `p_analysis`, `p_version`, `p_language`, `p_id`, `p_slug` | `done` with the article's id, `not_selected`, `new_version`, `withdrawn`, `no_text` or `not_found`. Publishes nothing. |
| `editorial_article_analyses` | `p_article` | The analyses that an article is linked to, with who linked and who handled |
| `editorial_link_analysis` | `p_article`, `p_analysis`, `p_linked` | `done` with the links, `origin_protected` for an external analysis or for removing what a perspective piece was written from, or `not_found`. Works for any analysis, also a withdrawn one. Stored at once, without a revision. |
| `editorial_handle_withdrawal` | `p_article`, `p_analysis` | `done` with the links, or `not_found` |
| `editorial_drafts` | `p_analysis` | The latest attempt in each language with `state`, `failure`, who and when, and `article_id`; `month_cost_usd` and `budget_usd` |
| `editorial_review_draft` | `p_article`, `p_version` | `done` with the article, `new_version` or `not_found` |

About the attitudes to the parties (`20261222090000_party_attitudes.sql`):

| Function | Arguments | Answer |
|---|---|---|
| `editorial_attitudes` | none | `may_change` for the caller, `changers` (names of editors with the right), `versions` with the newest first: `version`, `attitudes`, `saved_at`, `saved_by` |
| `editorial_save_attitudes` | `p_version`, `p_attitudes` | `saved` with the same fields, `not_allowed` for an editor without the right, `problems` (a party without an attitude) or `conflict` with who and when. Unknown parties or steps raise 22023. The same content again makes no new version. |

- The status of an analysis is `new`, `corrected` (more than one published version) or `withdrawn`. It is computed from what the source did, and stands apart from the decision.
- Publishing an external analysis is refused with a problem in the field `analysis`: `not_selected`, `new_version`, `withdrawn` or `no_schedule`.
- A conflict has `changed_at` and `changed_by`. An article is compared by its `revision`, a contributor by its `updated_at`, the attitudes by their `version`.
- A save that is sent again with the same content after a lost answer gives `saved`.
- `editorial_save` accepts any contributor and either of the origins `editorial` and `contributor` for the editors' own articles, and records the caller as `created_by` and `saved_by`. On a text that a contributor submitted, byline and origin are protected. `editorial_save_contributor` requires name, role, language and presentation, gives the profile its address when it is created, and makes it public at once.
- The results of a change are in a field `outcome`, with status 200. Problems name the `field` and the `reason`.
- Lists are one JSON value and not rows, because the API cuts off long lists of rows (`max_rows` is 1000).
- `state` is `draft`, `scheduled` or `published`, computed by `editorial.state_of` from the public row. An archived article is a `draft` with `archived` true. Changing it raises 22023.
- Longest allowed texts: headline 300, standfirst 2,000, body 200,000, topic 200, image address 2,000, alt text 1,000 and credit 300 characters. An external analysis is kept as it is, also when it is longer.

How the tool reads a failure (`editorialCalls.ts`):

| HTTP | Error in the tool | What the person sees |
|---|---|---|
| 401 | `session_ended` | The sign-in form over the page; what is written stays |
| 403 | `no_access` | A page that says that the account has no access |
| Other 4xx | `invalid` | A message on the page |
| 5xx or no answer within 60 seconds, 15 for a contributor's pages | `network` | A message and another try |
| 200 in the wrong form | `invalid_data` | A message and another try |

A refusal by `require_editor` or `require_contributor` (42501) becomes 403 and so `no_access`, which replaces the whole tool with the no-access page. That is why a right for some editors is answered as an outcome instead.

The tool also uses Supabase's own API for signing in with e-mail and password, for uploading to the bucket `images`: JPEG or WebP, at most 5 MB, with a random name `<uuid>.jpg` or `.webp`, cached for a year, and for removing the files that a permanent delete has listed. An upload gives back the public address, which is what the article stores. When an upload is refused, the tool asks `editorial_me` whether the person is still an editor.

### Functions for contributors

Called in the same way, from `contributorResource.ts`. All but the two that read take the contributor's id in `p_contributor` and refuse when somebody else is signed in. Each works only on the caller's own texts.

| Function | Further arguments | Answer | For a published text |
|---|---|---|---|
| `contributor_accept_terms` | `p_version` | `accepted` or `newer_version` | |
| `contributor_texts` | none | Own texts, the last changed first | Listed, with its public address |
| `contributor_text` | `p_id` | One, or `null` | The whole text as last published |
| `contributor_save` | `p_id`, `p_revision`, `p_content` | `saved`, `problems`, `conflict`, `state_changed`, `terms_required` or `not_found` | `state_changed` |
| `contributor_submit` | `p_id`, `p_revision` | `submitted`, or as above | `state_changed` |
| `contributor_take_back` | `p_id` | `taken_back`, `state_changed` or `not_found` | `state_changed` |
| `contributor_delete` | `p_id`, `p_revision` | `deleted`, `once_public`, `conflict`, `state_changed` or `not_found` | `state_changed` |
| `contributor_opened` | `p_id` | `done` or `not_found`. The notice of a text taken down then goes away. | |
| `contributor_picture_room` | `p_id` | `ok`, `text_full` (50 files), `day_full` (100 in 24 hours), `state_changed`, `terms_required` or `not_found` | `state_changed` |

A change to a published text has functions of its own since US-0211, in `20270101090000_published_changes.sql`:

| Function | Further arguments | Answer |
|---|---|---|
| `contributor_change` | `p_id`, and no `p_contributor` | `done` with the text, its change and what readers see now, `terms_required` or `not_found` |
| `contributor_save_change` | `p_id`, `p_revision`, `p_content` | `saved`, `problems`, `conflict`, `state_changed`, `terms_required` or `not_found` |
| `contributor_submit_change` | `p_id`, `p_revision` | `submitted`, `unchanged`, or as above |
| `contributor_take_back_change` | `p_id` | `taken_back`, `state_changed`, `terms_required` or `not_found` |
| `contributor_delete_change` | `p_id`, `p_revision` | `deleted`, `conflict`, `state_changed`, `terms_required` or `not_found` |

The state of a text in these answers is `draft`, `waiting`, `returned`, `declined`, `scheduled` or `published`. The table has `accepted` for the last two. An answer about a text also has its `revision`, its record of submissions and decisions, `publish_at`, `article_address`, `delete_on`, `once_public`, `taken_down_at` and `take_down_unseen`, made by `editorial.contributor_text_json`. Pictures are uploaded to the bucket `contributor-pictures` under `<text>/<uuid>.jpg` or `.webp`, and the text holds `/bilder/<text>/<file>`. What the fields may hold and what is needed to submit is in `developer-scan.md` of the intent writers-guide.

### What a kept version holds

`editorial.article_events.content`, made by `editorial.published_copy` and returned by `editorial_versions`. When copies are made and what to watch for is in `architecture.md` under "Article Versions".

| Fields | Note |
|---|---|
| `headline`, `standfirst`, `body` | Images in the text are part of `body`, with alt text, caption and credit |
| `slug`, `language`, `format`, `origin` | |
| `sections`, `topic`, `coverage_area` | Sections are sorted, so two copies can be compared |
| `contributor_id`, `paired_article_id` | Ids only |
| `lead_image_url`, `lead_image_alt`, `lead_image_credit` | |
| `lead_image_source_url` | Missing in copies from before `20261224090000` |
| `provenance` | Only when the version had sources. Missing in copies from before `20261218090000`. `editorial_versions` leaves it out. |

The event around it has `action`, `actor`, `at` and `publish_at`. A copy exists for `imported`, `published`, `scheduled` and `changes_published`; `model.ts` refuses any other action.

## Receiving analyses

`POST {VITE_SUPABASE_URL}/functions/v1/feed`. The platform's key check is off (`supabase/config.jsonc`), so the function's own checks are the only guard. The logic is in `supabase/functions/_shared/feedHandler.ts`.

### Notification from a source

| Part | Rule |
|---|---|
| `X-Feed-Source` | The source's id, such as `riksdagsmonitor` |
| `X-Feed-Timestamp` | Seconds since 1970, at most five minutes off |
| `X-Feed-Signature` | `sha256=` and the HMAC-SHA256 of the timestamp, a full stop and the body, with the source's secret |
| Body | JSON with `event`, `id` and `version`, at most 2,000 bytes |

| Answer | When |
|---|---|
| 202 `accepted` | Correct. The analysis is fetched afterwards. A version that Torgny already has changes nothing. |
| 400 `invalid` | Correctly signed, but in the wrong form |
| 401 `refused` | Anything else. The answer never says why; the log does. |
| 500 `failed` | An unexpected failure |

### Hourly read

The job `feed-read` calls the function at 17 minutes past every hour with a key in `X-Feed-Read-Key`. For each source, the function fetches `index.json` and then up to 25 analyses whose version Torgny lacks. Those that failed last time go last.

### What a source must offer

`{feed_url}/index.json` and `{feed_url}/articles/{id}.json`, both with `schemaVersion` 1. `supabase/functions/_shared/feedFormat.ts` defines and checks them.

| Field of an analysis | Rule | Kept |
|---|---|---|
| `id`, `version` | Required. A version is 16 hexadecimal characters. | Yes |
| `status` | `published` or `withdrawn` | Yes |
| `type` | Required text, the source's own word | Yes |
| `publishedOn`, `changedOn` | Required dates, without a time | Yes |
| `covers` | A period with `start` and `end`, or null | Yes |
| `aiGenerated` | Must be true | No |
| `languages.sv`, `languages.en` | Null, or `title`, `pageUrl`, `summary` and `body`. The first two are required. | Yes |
| `documents` | List of `id`, `title` and `url`, each kept as given. A missing id becomes empty text, the others null. | Yes |
| `evidence` | `not-available`, or `available` with specialists: role, summary, confidence, findings with their sources (`source`, `excerpt`, `url`), open questions | Yes |
| `changes` | List of `on`, `kind` (`corrected` or `withdrawn`) and `reason` | Yes |
| anything else | Ignored | No |

There is no field for votes, for the original language or for how a translation was made. Whether a document's `id` is a `dok_id` is up to the source; nothing checks it.

Page addresses may be http or https. Blank optional text becomes null. One wrong field refuses the whole analysis, except in documents and the sources behind findings.

Reasons for a failure: `unreachable` (also no answer within 10 seconds), `status` (redirects too), `too_large` (over 2 MB), `format` with the name of the field, `wrong_id`, `no_text` and `not_stored`. A failure is shown to editors until the analysis is received or the source no longer offers it.

## Writing a draft

`POST {VITE_SUPABASE_URL}/functions/v1/write-draft`, with the editor's sign-in as `Authorization: Bearer`. The platform's key check is off, and the function asks Supabase Auth who is calling. The logic is in `supabase/functions/_shared/draftHandler.ts`.

Body: `{ "analysisId", "version", "language" }`, at most 1,000 bytes.

| Answer | When |
|---|---|
| 200 with `outcome` `started` | The draft is being written. `editorial_drafts` says how it goes. |
| 200 with another `outcome` | Nothing was started: `not_found`, `new_version`, `withdrawn`, `not_selected`, `no_evidence`, `running` (one is being written), `budget`, `not_set_up` (no key), `line_not_approved`, `no_attitudes` (none are saved) or `too_large`. |
| 400 `invalid`, 405 | Wrong form or method |
| 401, 403 `refused` | No valid sign-in, or not an editor |
| 500 `failed` | An unexpected failure |

How the tool uses it: `requestDraft` in `editorialResource.ts`. An `outcome` that the tool does not know becomes `invalid_data`.

## Finding images on Wikimedia Commons

`POST {VITE_SUPABASE_URL}/functions/v1/commons-images`, with the editor's sign-in. The logic is in `supabase/functions/_shared/commonsHandler.ts`.

| Body | Answer |
|---|---|
| `{ "action": "search", "words", "offset"? }` | `found` with up to 12 `results` and `next`. A file without a free licence or a readable author is `available: false`. |
| `{ "action": "pick", "title", "language" }` | `picked` with `url`, `credit`, `sourceUrl`, `alt` and `noHelp`. The file is copied to the bucket `images`. A PNG comes back as data, and the tool uploads it in another format. |
| `{ "action": "suggest", "articleId" }` | `suggested` with up to three search words. Only for the editors' own articles. |

Other outcomes: `busy`, `not_found`, `not_free`, `not_allowed`, `too_large`, `not_stored`, and `no_help` with a reason. The cost of the AI help counts in the same monthly budget as drafts.

What leaves Torgny: the search words or the file's title to Wikimedia Commons, from the function and not from the editor's browser. To Anthropic, for `suggest`, the article's headline and standfirst; for `pick`, the image with its title and description. The editor's name is not sent.

## Sending a contact message

`POST {VITE_SUPABASE_URL}/functions/v1/contact`, since 2026-12-30 (US-1013). Anybody may call it. The logic is in `supabase/functions/_shared/contactHandler.ts`, and the check of the fields in `contactMessage.ts`, which the form uses too.

| Body | Answer |
|---|---|
| `{ "action": "send", "reason", "message", "name"?, "email"?, "language", "website", "elapsed" }` | `received`, also for a message that is already saved, or `limit`. 400 `invalid` for a wrong field, 400 `refused` when `website` is filled in or `elapsed` is under 3,000 milliseconds. |
| `{ "action": "retry" }` | `started`. Sends at most 20 messages that are due. Called by the job `contact-retry`; harmless for others to call. |
| `{ "action": "status" }` | `{ "waiting": true or false }`: whether a message has waited more than two hours |

- `reason`: `question`, `tip`, `error`, `privacy`, `complaint` or `illegal`. A message is at most 5,000 characters, a name 100 and an address 254. A request is at most 40,000 bytes.
- 405 for another method, 500 `internal` for a failure. An answer never holds the message.
- Through Resend: `POST https://api.resend.com/emails`, with an `Idempotency-Key`. Failures are recorded as `no_key`, `unreachable` or `http_<status>`.
- The site calls it with `sendContactMessage` in `contactResource.ts` and a limit of 15 seconds. Everything but `received` and `limit` becomes `failed`.

## Clapping for an article

`POST {VITE_SUPABASE_URL}/functions/v1/claps`, since 2027-01-02 (US-0311). Anybody may call it. From `supabase/README.md`, "Claps", and `clapsResource.ts`.

| Body | Answer |
|---|---|
| `{ "action": "get", "article" }` | `{ "outcome": "open", "total" }`, or `{ "outcome": "closed" }` when the article is not public or claps are off |
| `{ "action": "save", "article", "code", "claps" }` | `{ "outcome": "saved", "claps", "total" }`, `closed`, or `limit` after 1,000 claps from one address in 24 hours. `claps` is all that the reader has given, 1 to 50. |
| `{ "action": "take_back", "article", "code" }` | `{ "outcome": "taken_back", "total" }`, also when claps are off |
| `{ "action": "status" }` | `{ "ready": true or false }`: whether the function has its key and sees the caller's address |

It reaches the database with `claps_get`, `claps_save` and `claps_take_back`, for `service_role` only. Editors use `editorial_claps` and `editorial_set_claps`.

## Invitations and passwords

`POST {VITE_SUPABASE_URL}/functions/v1/access`. The logic is in `supabase/functions/_shared/accessHandler.ts`, which was searched and not read in full. A request is at most 4,096 bytes.

| Body | Who | Answer |
|---|---|---|
| `{ "action": "invite", "id", "name", "email", "language" }` | An editor's sign-in | `sent`, `not_sent` (the person is saved all the same), `limit`, `busy`, `is_editor`, or that the address is known already. 401 or 403 `refused`, 400 `invalid`. |
| `{ "action": "resend", "contributor_id" }` | An editor's sign-in | The same, or `state_changed`. The earlier link stops. |
| `{ "action": "open", "code" }` | Anybody with the code | Whether the link works and what it is for. Does not use it up. |
| `{ "action": "use", "code", "password" }` | Anybody with the code | `done` with the address, `invalid`, `password_refused` with a reason, `account_exists` or `busy` |
| `{ "action": "forgot", "email", "language" }` | Anybody | Always `received`, before anything is looked up |
| `{ "action": "status" }` | Anybody | `late`: a deletion is more than 26 hours late. `uncertain_account`: it cannot be told whether Fulcrum uses an account. |
| `{ "action": "clean" }` | The job `accounts-clean`; harmless for others | 202 `started` |

## E-mails about texts

`POST {VITE_SUPABASE_URL}/functions/v1/mail`, at most 1,000 bytes. `send` takes at most 20 waiting e-mails, one at a time, and `status` says whether one has waited more than two hours. Anybody may call; the database decides what is due and holds the limits. Called by the database after a submission or decision and by the job `mail-retry`.

| Kind | To | After the record |
|---|---|---|
| `submitted` | Torgny's mailbox, in Swedish | `submitted` |
| `returned`, `declined` | The writer | `returned`, `declined` |
| `published`, `time_set` | The writer | `accepted`, for a text that is public at once or has a time |
| `time_changed` | The writer | `time_changed` |
| `not_published` | The writer | `taken_down`, `time_cancelled` |
| `change_submitted` | Torgny's mailbox | `submitted` in `change_records` (US-0211) |
| `change_returned`, `change_published` | The writer | `returned`, `published` in `change_records` |

Nothing is sent after `taken_back` or `access_removed`, or when an editor publishes changes of their own, which makes no record. One e-mail about a text and one about its change can wait at the same time. In 24 hours at most 20 are sent in all, at most 10 of them `submitted`, and at most 3 `submitted` about one contributor's texts. Over the last limit the e-mail is given up, and the text is in the inbox all the same. Only one e-mail waits for each text; a newer one replaces it.

## Contributors' pictures

`GET /bilder/<text>/<file>` on the site, which Netlify passes to the function `pictures`. A picture in a text that is public right now is given with 180 seconds in browsers and 120 at Netlify. Only pictures that the published version uses are given, so one that was added later stays private until the change is published. Everything else is 404 with the header `X-Torgny-Pictures: none` and is not cached; 502 when the storage fails. `POST` with `clean` starts the nightly cleaning, and `late` says whether none has succeeded for three days.

## What the functions have in common

Updated on 2027-01-02. `contact` and `claps` are the only functions with which anybody can make Torgny store something new, and `access` the only one with which anybody can have an e-mail sent to somebody with access (`forgot`).

| | `articles` | `feed` | `write-draft` | `commons-images` | `contact` | `access` | `mail` | `pictures` |
|---|---|---|---|---|---|---|---|---|
| Platform's key check (`config.jsonc:470-510`) | On, by default | Off | Off | Off | Off | Off | Off | Off |
| Database key | anon | service role | service role | service role | service role | service role | service role | service role |
| Largest request | No limit | 2,000 bytes | 1,000 bytes | 2,000 bytes | 40,000 bytes | 4,096 bytes | 1,000 bytes | 1,000 bytes |
| Work after the answer | No | Yes, `EdgeRuntime.waitUntil` | Yes | No | Yes | Yes, for `forgot` and `clean` | Yes | Yes, for `clean` |
| A missing secret | None needed | The notification is refused | 200 with `not_set_up` | 200 with `no_help` | The message is saved, and tried again for three days | `not_sent` | Tried again for 71 hours | None needed |

- `write-draft`, `commons-images` and the two invitations check the sign-in with Supabase Auth and get the account's id. Each then asks a database function that takes the id and answers 403 when the person is not an editor.
- CORS is the same block, copied in the functions that browsers call: any origin, the headers `authorization, x-client-info, apikey, content-type`, and `POST, OPTIONS`.
- The anon key is in the site's code, so the platform's key check stops nobody who has read it. It is no protection against spam.
- A result that is not an error is 200 with `outcome`. An error is `{ "error": "<word>" }` with 400, 401, 403, 405 or 500, and never says more.
- `claps` came after this table was made. Its platform check is off, it uses the service role, takes at most 1,000 bytes, and accepts no claps without its secret.
- Only `claps` reads the caller's IP address, and none answers 429. `contact`, `access` and `mail` have limits for everybody together, in the database.
- Supabase stops a function after 400 seconds, according to `20261219090000_perspective_drafts.sql:117-126`.

## Browser addresses

| Address | Page |
|---|---|
| `/` | Homepage |
| `/articles/:slug` | Article. Each language version has its own; the address does not say which language it is. |
| `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer` | Section; accepts `?format=`, `?coverage=`, `?topic=` and `?language=` |
| `/sverige` | Articles with coverage area Sweden; accepts the same filters except coverage. No other coverage area has a page. |
| `/sok` | Search; accepts `?q=` and the section filters |
| `/laslista` | The articles saved in this browser |
| `/skribenter` | The invitation to write for Torgny (US-0213), with a `mailto:` link, and since US-0214 four films, the guidebook and a link to the terms. Lists nobody. |
| `/skribenter/:slug` | Contributor profile |
| `/skribentvillkor` | The terms for contributors, with their version. Linked from the invitation, the tool and the invitation e-mail. |
| `/redaktionell-linje` | The editorial line. Not found while a changed line waits for approval. |
| `/om-torgny` | About Torgny; `#kontakt` is the contact section, with the company, the address, a link to the invitation (US-1007) and the contact form (US-1013) |
| `/integritetspolicy` | The privacy policy, with its version and date (US-1002) |
| `/bilder/<text>/<file>` | A contributor's picture, see above |
| `/guide/skriva-for-torgny.pdf`, `/guide/film-<1-4>.mp4`, `.webp`, `.sv.vtt`, `.en.vtt` | Files: the guidebook, and each film with its still picture and subtitles. They can be fetched in parts. |
| `/redaktion/losenord#kod=…` | Choosing a password with a link; without a sign-in |
| `/redaktion` | Sign-in, then all articles for an editor, or the person's own texts for a contributor. For editors it accepts `?q=`, `?status=` (`draft`, `scheduled`, `published`, `changes`, `archived`), `?lang=`, `?format=`, `?by=` (contributor) and `?attention=1`. Archived articles are shown only when chosen. |
| `/redaktion/texter/:id` | Contributor: one text, to write in as a draft or returned, otherwise to read; `ny` instead of the id starts a new one |
| `/redaktion/artiklar/:id` | Editor: one article; `ny` instead of the id starts a new one |
| `/redaktion/inkommet`, `/redaktion/inkommet/:id` | Editor: contributors' texts that wait, and one of them |
| `/redaktion/analyser` | Editor: received analyses; accepts `?q=`, `?status=` and `?decision=` |
| `/redaktion/analyser/:id` | Editor: one analysis |
| `/redaktion/skribenter` | Editor: profiles, invitations and access |
| `/redaktion/anmalningar` | Editor: all reports and corrections; can show only the open reports |
| `/redaktion/partier` | Editor: the attitudes to the parties |
| anything else | Not found, marked `noindex` |

Addresses are the same in both interface languages. The case of letters and a slash at the end make no difference. Only `/sok?q=` holds something that a reader has written, and only `#kod=` a secret. What this means for counting page views is in `architecture.md` under "Page Views and Navigation". The tool is marked `noindex` and is not linked from the site.

Netlify answers every address with `index.html` and status 200, so a missing page is not a 404 at the HTTP level. A request with a `Range` header, as Facebook sends, gets the whole page with status 200 since US-0002 (see "A shared link" in `architecture.md`). On public pages an edge function (`src/preview/edge.ts`) adds the page's title, text and image to that file for link previews. For an article it asks the content API's `get`; a 404, an error or no answer within 1.5 seconds gives the general preview without a canonical address. Its answers are not cached.

### Tags of an article page

Written twice, by `insertPreview` in `src/preview/linkPreview.ts` for the first answer and by `useDocumentMeta` in the browser: title, description, canonical address and the Open Graph tags, `og:locale` among them, which follows the article's language. When the article has a linked version that is published, there is also one `hreflang` alternate for each language, itself included. An external analysis has none. There is no `x-default`, no `og:locale:alternate`, no `article:published_time` or `article:modified_time`, and no structured data.

Only the first answer has `og:site_name`, `og:type`, `og:image` with its type, size and alt text, `twitter:card` and `twitter:image`, which has the same address as `og:image`. The server marks its meta and link tags `data-preview`, and `useDocumentMeta` removes all that are marked when the reader leaves the first page. The image is a JPEG of 1200 by 630 from `/.netlify/images`, or `/images/link-preview.jpg` when there is no image of Torgny's own.

Fixed pages always get Swedish tags from the server, which cannot see the reader's choice. The preview's request to the content API carries the header `x-region: eu-central-1`.

## Internal interface

`ArticleRepository` in `supabase/functions/_shared/articleHandler.ts` is what the handler needs from storage: find an article or summary, the other side of a pair and the other language of an analysis (`findPublishedLanguageVersion(analysisId, language)`, at most one), the links of own articles (`findTranslations(ids)`), the corrections of one article (`findCorrections(id)`), when it was first published and last updated (`findDates(id)`), the other version of either kind (`findLanguageVersions(ids)`), list and search published summaries, filter options, newest active ad, find, list and search contributors, and count their articles (`countPublishedByContributor(ids, readerLanguage)`). Every implementation must return published rows only.

The feed handler has an interface of its own, with the sources, the known versions, storing, failures and the check of the hourly key. `feedRepository.ts` implements it through the `feed_*` functions. The handler for drafts has `DraftRepository`, with `material`, `start`, `writing`, `finish` and `fail`, implemented in `draftRepository.ts`. The others follow the same pattern.

## Database access

The public roles can select published `articles` whose date has come, published `ads` within their period, and `contributors` whose `visible_from` has come, every column of them. They can also run the functions below, which follow the same policies, except `article_translations`, `article_corrections` and `article_dates`, which check by themselves. Supabase's own REST interface is therefore also reachable with the anon key, under the same rules. No insert, update or delete policy exists for these tables.

| Function | Does |
|---|---|
| `article_filter_options` | Distinct filter values in a section or coverage area, among rows with `status = 'published'` |
| `search_articles` | Ranked article search with filters and paging, among rows with `status = 'published'`. Returns the ids of one page and the total. Also finds an external analysis by its source's name. Two linked versions are one hit. The last of its nine parameters, `p_reader_language`, can be left out. |
| `language_versions` | For the ids asked for, or every article without ids: `article_id` and `other_id`, for linked translations and for the two languages of an analysis. Published articles only. |
| `articles_for_reader` | The published articles that match section, coverage, format, topic, contributors and origin, without those that also match in the language `p_reader_language`. The caller sorts and pages. |
| `article_translations` | The links of the articles asked for, or all of them without ids: `article_id`, `mark` and the other version's id, slug, headline and language. Only articles that are public right now. |
| `article_corrections` | `what_changed`, `why` and `published_at` of one article's corrections, the newest first. Only for an article that is public right now, and without withdrawn ones. |
| `article_dates` | `first_published_at` and `changed_at` of one article (`p_article`), as in `get` above. No row for an article that is not public right now. |
| `search_contributors` | Contributor search |
| `search_words` | Prepares search text. The generated column `articles.search_vector` depends on it, so a role that saves articles must be allowed to run it. Today `anon`, `authenticated` and `service_role` are. |

Only `service_role` can run the functions that the feed function uses:

| Function | Does |
|---|---|
| `feed_sources` | Sources and their addresses |
| `feed_known` | The current version of each analysis, and which fetches failed |
| `feed_store` | Adds a version: `stored`, `unchanged` or `ignored` (a withdrawal of something never received). Tells nobody about the articles that build on the analysis. |
| `feed_fail` | Records a failed fetch |
| `feed_read_done` | Records how a read of the index went, and removes failures that no longer matter |
| `feed_check_key` | Checks the key of the hourly read |

And those that the function `write-draft` uses, in `20261219090000_perspective_drafts.sql` unless noted:

| Function | Arguments | Does |
|---|---|---|
| `draft_material` | `p_editor`, `p_analysis`, `p_version`, `p_language` | `ready` with `source_name`, `content` and `attitudes` (`version` and `values` of the newest, or null), or why not. Stores nothing. Newest in `20261222090000`. |
| `draft_start` | The same, and `p_line_version`, `p_model`, `p_max_cost`, `p_attitudes_version` (default null) | `started` with the attempt's `id`, or why not, also `running` and `budget`. Newest in `20261222090000`. |
| `draft_writing` | `p_run` | Says that the writing has begun |
| `draft_finish` | The text, the claims and the cost | Makes the article and its link. Newest in `20261221090000_drafts_as_analysis.sql`. |
| `draft_fail` | The reason and the cost | Records a failed attempt |

And those that `commons-images` uses, in `20261224090000_commons_images.sql`:

| Function | Arguments | Does |
|---|---|---|
| `commons_caller` | `p_editor`, `p_article` (default null) | Says whether the person is an editor right now, and gives the article that search words are suggested from |
| `image_help_start` | `p_editor`, `p_kind`, `p_model`, `p_max_cost` | Checks the person and the budget, and records the request with its highest cost |
| `image_help_finish` | `p_run`, `p_input`, `p_output`, `p_cost` | Records what it cost |

And those that `contact` uses, in `20261230090000_contact_messages.sql`:

| Function | Arguments | Does |
|---|---|---|
| `contact_save` | `p_reason`, `p_message`, `p_name`, `p_email`, `p_language` | `saved` with the message, `repeated` for the same reason, message and address within 24 hours, or `limit` (20 in an hour, 50 in 24 hours, for everybody together) |
| `contact_due` | none | Takes at most 20 messages to try again, each at most once an hour, for three days |
| `contact_result` | `p_id`, `p_failure` | Records that a message was sent, or a code for why not |
| `contact_waiting` | none | Whether a message has waited more than two hours |

And those for contributors, in the migrations of US-0201:

| Function | Used by | Does |
|---|---|---|
| `access_invite`, `access_resend`, `access_forgot` | `access` | Checks who asks and the limits, and stores the fingerprint of a new link |
| `access_sent` | `access` | Records that the e-mail was sent, or why not |
| `access_open`, `access_reserve`, `access_finish`, `access_release` | `access` | Whether a link works; holds it for 60 seconds while an account is made; uses it up; lets go of it |
| `access_accounts_to_delete`, `access_account_check`, `access_account_done`, `access_status` | `access` | Accounts of people whose data is gone, and whether a deletion is late |
| `mail_next`, `mail_result`, `mail_waiting` | `mail` | The next e-mail within the limits, how it went, and whether one has waited too long |
| `public_picture` | `pictures` | Whether anybody may open a picture right now |
| `pictures_to_delete`, `pictures_deleted`, `pictures_late` | `pictures` | The nightly cleaning. A file is kept while the writer's copy, the working version, the public row or a kept version names it, and for 24 hours after it was added. |

### The private schema

`editorial` is not exposed by the API, and no role, `service_role` included, can read or write its tables. Only functions that run with the owner's rights reach them.

| Table | Holds |
|---|---|
| `editors` | Who is an editor: `user_id` (no foreign key to `auth.users`, so the row outlives the account), name, when added and removed, `may_change_attitudes` and `is_admin` |
| `articles` | Working versions. `created_by`, `saved_by` and `contributor_id` may be null. `from_contributor`, `held_by` (`editors` or `contributor`) and `accepted_at` are for submitted texts. `analysis_id` and `analysis_version` say which version an external analysis publishes, at most one article for each language. `first_published_at` locks the address. `archived_at` marks an archived article, which a contributor cannot hold. No state column. |
| `article_events` | What happened to an article, with a copy of each published version. `article_id` is required; the actions are a fixed list (`imported`, `published`, `scheduled`, `changes_published`, `unscheduled`, `unpublished`, `changes_discarded`), all about publication. Indexed by article and newest first. |
| `article_translations` | Which article is a translation of which: `translation_id` (key), `original_id` (unique), `mark`, `marked_by`, `marked_at`, and a fingerprint of each text at that time |
| `article_removals` | Every archive, restore and delete: article id without a key, address, headline, who, when and why. Rows are only added, and outlive the article. |
| `article_reports`, `article_report_decisions` | What has been reported about an article and the day it came in, and each time it was closed or opened again. Rows are only added. No key to the article, and nothing about who reported. |
| `article_corrections` | What readers are told was changed and why, who published it and when, the report it came from, and who withdrew it, when and why. No key to the article. |
| `deleted_slugs` | Addresses of deleted articles, never given to another |
| `image_deletions` | Files that a permanent delete left without use, which an administrator may remove |
| `image_help_runs` | One row for each request to Claude about images, with its cost |
| `sources` | Name and address of each source, the coverage area that its analyses start with, and how the last read went |
| `analyses` | One row for each analysis: source, the source's id, date, current version, latest version with text, withdrawal, time of receipt |
| `analysis_versions` | The checked content of every version, with status and time of receipt. Rows are only added. |
| `analysis_decisions` | Every decision: analysis, version, note, who and when. Rows are only added. |
| `unavailable_references` | Addresses that an editor has marked as no longer working. A removed mark is kept. |
| `feed_failures` | Fetches that failed and are not resolved |
| `article_analyses` | Links between articles and analyses: who linked (required), handled and removed, and when. A removed link is kept. No version is recorded. |
| `draft_runs` | Every attempt to write a draft: analysis, version, language, versions of the line and the attitudes, state, who asked, model, cost, claims, the article it became, and who has reviewed a newer version. A row with an article is the proof that AI wrote it. After a permanent delete, `deleted_article_id` holds the id and the claims are gone. |
| `draft_budget` | One row with the highest cost in US dollars for a calendar month. Changed in the SQL editor. |
| `party_attitudes` | Every version of the attitudes: `version`, all eight parties with a step, who saved and when. Rows are only added. |
| `contact_messages` | Messages from the contact form: reason, message, name and address if given, language, when it came, was last tried and was sent, and a code for the last failure. Deleted after 12 months by the job `contact-delete`. |
| `article_claps` | Claps: article, the browser's random code, number (1 to 50) and when it last changed. Goes with the public article. |
| `clap_addresses` | Claps for each hashed address and hour, without article or code. Deleted before 24 hours by the job `clap-addresses-delete`. |
| `claps_off` | The articles whose claps are turned off, by whom and when |
| `contributors` | People who may write: name, address, language of the e-mails, account, profile, who invited, when removed and when erased |
| `access_links` | Links in e-mails: a fingerprint, for whom, what for, when sent, held and used |
| `code_mails` | When e-mails with links were sent, for the limits |
| `contributor_texts` | The contributor's copy of each text, one row, with its state (`draft`, `waiting`, `returned`, `declined`, `accepted`), a revision, whether an editor changed it and whether the notice of a take-down has been seen |
| `text_changes` | A contributor's change to a published text, at most one for each: the changed fields, the explanation, state (`draft`, `waiting`, `returned`), revision and a fingerprint of the public text it was started from |
| `change_records` | What has happened to changes, who and when: `submitted`, `taken_back`, `returned`, `published`, `closed`. Rows are only added, and go with the text. |
| `review_records` | Each submission, decision and comment, who and when: `submitted`, `taken_back`, `returned`, `declined`, `accepted`, `time_changed`, `time_cancelled`, `taken_down`, `access_removed`. A comment belongs to `returned` and `declined` only. |
| `terms_versions`, `terms_acceptances` | The versions of the terms and whether they must be accepted, and who accepted which when |
| `outgoing_mail` | E-mails about texts that wait, and for a while those that were sent, for the limits |
| `picture_cleanings`, `cleaning_runs` | How the nightly jobs went |

An administrator runs `editorial.add_editor`, `editorial.remove_editor`, `editorial.allow_attitudes`, `editorial.allow_admin` and `editorial.import_articles` in the SQL editor. The last one gives articles that were entered directly in the database a working version and a first copy. `remove_editor` also takes away both rights. The deploy runs `editorial.set_feed_address`.

Rules for a new function, because Postgres and Supabase both let everybody run new functions:

- In `editorial`: take execution away from `public`.
- In `public`: take it away from `public` and `anon`, and grant it to the one role that needs it. For a function that only the backend may call, take it from `authenticated` too.
- Use `security definer` with an empty `search_path`, and check the caller first.

For a function that only the backend may call, `20261224090000_commons_images.sql:535-551` is the short model: revoke from `public`, `anon` and `authenticated` by name, then grant to `service_role`. Since `service_role` has no access to the tables in `editorial`, such a function is also the only way for an edge function to write there.

`supabase/tests/editor_tool.test.sql` fails if a function or table in `editorial`, or a function named `editorial_*`, is left open, and if an editor is refused by any `editorial_*` function. Each other group has a test file of its own: `source_analyses` (`feed_*`), `perspective_drafts` (`draft_*`), `party_attitudes`, `article_archive`, `article_versions`, `article_translations`, `article_corrections`, `commons_images`, `contact_messages`, `contributor_writing` (also `access_*`, `contributor_*` and `tool_me`), `contributor_entry`, `contributor_decisions`, `contributor_pictures`, `after_the_decision` (`mail_*`), `leaving`, `published_changes` and `article_claps`. A new `public` function with another prefix is not covered by any of them.

### Personal data in the database

Only `editorial.contact_messages`, `article_claps` and `clap_addresses` hold anything about readers. The address and account of a contributor are in the private schema, never in the profile.

| Table | Personal data | Who can read it |
|---|---|---|
| `editorial.contact_messages` | `message`, `name`, `email`, `language` and times | Nobody through the API; the function `contact`, and an administrator of the project in the SQL editor |
| `editorial.article_claps`, `editorial.clap_addresses` | A random code for each article, and a hash of an IP address | Nobody through the API; the function `claps` |
| `editorial.contributors` | Name, e-mail address, account, and when invited and removed | Editors, in "Tillgång"; the person, name only |
| `editorial.contributor_texts` and the bucket `contributor-pictures` | What the person has written and added | The person. Editors see what has been submitted, in their own copy. |
| `editorial.review_records`, `editorial.change_records` | Comments, explanations and who decided | Editors. The person sees the comment, not who. |
| `editorial.terms_acceptances`, `access_links`, `code_mails`, `outgoing_mail` | When terms were accepted and links sent; an e-mail's contents while it waits | Nobody through the API |
| `public.contributors` | `name`, `role`, `bio`, `portrait_url`, `portrait_alt`, `topics`, `language` | Everybody, from `visible_from`; editors always |
| `public.articles` | `contributor_id`, the deprecated `author_name`, `lead_image_credit` and `lead_image_source_url` (the photographer), and people named in the text or in `provenance` | Everybody, once published and due |
| `public.ads` | `sponsor_name`, which can be a person | Everybody, while published and within its period |
| `editorial.editors` | `user_id`, `name`, `added_at`, `removed_at` and the rights | Editors see names in the tool |
| `created_by`, `saved_by`, `actor`, `requested_by`, `marked_by`, `published_by`, `withdrawn_by`, `linked_by`, `handled_by`, `removed_by`, `decided_by`, `reviewed_by`, `invited_by` in the other tables of `editorial` | Which editor did what, with a time beside it | Editors, where the tool shows it |
| `editorial.article_events.content` | Kept versions, with the people named in them | Editors |
| `editorial.article_reports.summary`, notes and reasons | Free text by an editor, which by rule never says who reported | Editors |
| `editorial.analysis_versions.content` | Received analyses, which can name politicians | Editors |
| `auth.users` (Supabase's own) | E-mail address and a hash of the password of each account. Common with Fulcrum. | The service; an administrator of the project |

How long: contact messages 12 months, hashed addresses under 24 hours, contributors' data as in `business-overview.md`, everything else until somebody deletes it. No function deletes an editor or an analysis. See "Personal Data Today" in `architecture.md`.

### What the database requires of an article

| Field | Rule |
|---|---|
| `slug` | Required, unique within each table, the pattern above. The tool checks both tables together, and the addresses of deleted articles. |
| `language` | Required: `sv` or `en`. Can be changed after publication, except on an external analysis and on an article that is linked to its translation or original. |
| `headline`, `body` | Required, but may be empty text. The site rejects empty ones. |
| `contributor_id` | Required, except when the origin is `external_analysis` |
| `format`, `origin` | Allowed values; default `editorial` |
| `status` | `draft` or `published` only; default `draft` |
| `sections` | Allowed values; at least one when published |
| `published_at` | Required when published; a future date hides the article until then |
| `paired_article_id` | Only for an opposing view, and not itself. Set to null when the other article's public row is deleted. |
| Standfirst, topic, coverage area, lead image, alt text, credit, image source, provenance | Optional |

These are the rules of `public.articles`. A working version needs only a headline and an address. The tool's functions check the rest when an article is published, and are stricter than the table. For an external analysis they check the decision, the version and any withdrawal instead of the text and the contributor. Analyses that an article only builds on are not checked, and neither is a missing coverage area.

`body_word_count` and `search_vector` are generated. `updated_at` is set by a trigger on every update. Other triggers refuse changes to an archived article, and to what is protected on a contributor's text. A contributor with articles cannot be deleted.

### What a delete clears

Which keys cascade or are set to null is in `dependencies.md`. Of those that point at an article, only the two of `editorial.article_translations` cascade, and the two `paired_article_id` columns are set to null when the public row they point at is deleted. `editorial_delete` therefore names each table it clears, `article_events` with the kept versions among them. A new table that points at an article must be added there, or cascade, or have no key and outlive it, as reports and corrections do. Details are in `architecture.md` under "Archive and Delete".
