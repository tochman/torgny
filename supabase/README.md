# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Content model

All tables have row level security. The public (`anon`) role can only read. Only editors can write, with the editor tool and its database functions (see [The editor tool](#the-editor-tool)).

| Table | What it holds | Public can read |
|---|---|---|
| `contributors` | Writers and desks: `slug`, `name`, `role`, `bio`, `portrait_url`, `portrait_alt`, `topics`, and `language` (`sv` or `en`), the language that role, biography and topics are written in. The editorial desk is `torgnys-redaktion`. | Every row |
| `articles` | Every piece of content. `format` is one of `editorial`, `analysis`, `big_question`, `opposing_view`, `notice`, `eu_monitor`, `daily_briefing`, `explainer`, `interview`, `column`, `series`. `origin` is `editorial`, `contributor`, `external_analysis` or `sponsored`, and readers see it as a label. `topic` is free text and is matched exactly as entered, so "Energi" and "Energy" are two topics. `sections` is a list of `politik`, `eu`, `analys`, `debatt`, `ideer` (sections are tags; a published article needs at least one). `coverage_area` is `europa`, `sverige` or `varlden`. `contributor_id` is required, except when `origin` is `external_analysis`: a published analysis has its source as author. `provenance` holds the sources that readers see, copied when the article is published: `analysis` for an external analysis, `built_on` for an article that builds on analyses, and `ai` for one that is written with the help of AI. It is empty for the rest. An `opposing_view` may name the other side in `paired_article_id`. `lead_image_alt` and `lead_image_credit` go with `lead_image_url`. `body_word_count` is generated from `body` and gives reading time. `search_vector` is generated from headline, standfirst, topic and body, and is what search looks in. Both follow every edit by themselves. A scheduled article is a published row whose `published_at` is in the future. | Published rows only, from `published_at` |
| `ads` | Sponsored content: `sponsor_name`, `headline`, `body`, `image_url`, `image_alt`, `link_url` (https only), `status`, `placement` (one today: `homepage`), `starts_at` (default: when the row is added) and `ends_at` (optional, must be later than `starts_at`; empty means until it is unpublished). Shown with the label "Annons". No tracking. | Published rows only, from `starts_at` up to, but not including, `ends_at` |

Body text conventions, one block per paragraph separated by a blank line: `## ` starts a subheading, `> ` a pull quote, and `![alt text](/images/x.webp) Caption | Foto: Name / licence` a figure. A block where every line starts with `- ` is a bulleted list, and with `1. ` a numbered one. Within a block, `**bold**`, `*italics*` and `[text](address)` work. An address is `https://…`, `http://…`, a page on Torgny (`/eu`) or an e-mail address (`mailto:…`). HTML is shown as text. The editor tool's buttons write these marks.

Images are treated (monochrome, orange band, halftone, grain) by the frontend, so editors upload ordinary photos.

## The editor tool

The tool is at `/redaktion` on the site. Editors sign in there with e-mail and password. Enter articles in the tool, not directly in `public.articles`: a row entered there is not in the tool until `select editorial.import_articles();` has been run.

### Where things are

Texts that readers must not see are in their own schema, `editorial`, which the public API does not expose. No role can read or write its tables directly.

| Table | What it holds |
|---|---|
| `editorial.editors` | Who is an editor: `user_id` (the account in Supabase Auth), `name`, `added_at` and `removed_at`. The row stays when an editor is removed, so that the record still says who did what. `may_change_attitudes` says who may change Torgny's attitude to the parties, and is false from the start. |
| `editorial.articles` | The working version of every article, with the same `id` as in `public.articles`. `revision` goes up with every change, so that nobody overwrites somebody else. `first_published_at` locks the address. |
| `editorial.article_events` | Who published, scheduled or took down an article and when, with a copy of every published version in `content`. Rows are only added. |
| `editorial.article_translations` | Which article is a translation of which, how the translation was made (`mark`: `machine`, `reviewed` or `author_approved`), and who set the mark and when. It applies at once, without publishing. Deleting either article for good deletes the row. |
| `editorial.article_reports` | Errors and complaints that have come in about an article: what it is about, the day it came in, and who entered it. Never who reported it. Readers never see them. |
| `editorial.article_report_decisions` | Each time a report was closed, with its outcome (`corrected`, `no_error` or `other`) and why, or `reopened`. The latest one applies. Rows are only added. |
| `editorial.article_corrections` | What was corrected and why, as readers see it on a published article, and the report that led to it. One that is taken away from readers keeps its row, with who did it and why. |

`public.articles` gets a text only when it is published or scheduled. If an opposing article is taken down or scheduled, its id can still be read from the published one, but nothing else about it. A scheduled article becomes visible at its time by itself, because the public read rule also requires that `published_at` has passed.

Images are in the storage bucket `images`: JPEG or WebP of at most 5 MB, with public addresses that are hard to guess. Editors can add images, and nobody can list, replace or delete them through the API.

### Functions

The tool calls these with the editor's own sign-in. Each one first checks that the caller is an editor right now, so a removed editor is refused at the next request. The public key alone is refused.

| Function | Does |
|---|---|
| `editorial_me` | The editor's name, or nothing for everybody else |
| `editorial_list`, `editorial_get` | All articles with their state; one article's working version |
| `editorial_save` | Creates or saves a working version |
| `editorial_publish` | Publishes, schedules, changes the time, or publishes changes, after checking that the site can show the article |
| `editorial_unpublish`, `editorial_discard` | Takes an article down or cancels its schedule; replaces the working version with the public one |
| `editorial_versions` | Every kept version of an article with its text, the newest first |
| `editorial_translation` | What an article is a translation or the original of, whether either text has changed since the mark was set, or which articles it can be linked to |
| `editorial_set_translation`, `editorial_remove_translation` | Links a translation to its original or sets its mark again; removes the link. While the link exists, neither article can change language |
| `editorial_corrections` | The reports and corrections of one article, or of all, the newest first. Also those of deleted articles |
| `editorial_add_report`, `editorial_decide_report` | Enters a report; closes it with an outcome and a reason, or opens it again |
| `editorial_publish_correction`, `editorial_withdraw_correction` | Publishes a correction on a published article, at once and without changing the article; takes it away from readers |
| `editorial_contributors`, `editorial_save_contributor` | Contributors |
| `editorial_analyses`, `editorial_analysis` | All received analyses with the source's status and Torgny's decision; one analysis with its text, evidence, decisions and marks |
| `editorial_decide` | Records a decision on the version that the editor has read: held, selected, rejected (with a note) or needs further review |
| `editorial_mark_reference` | Marks an address in an analysis as unavailable, or removes the mark |
| `editorial_prepare_analysis` | Makes the article that publishes a selected analysis unchanged, one per language, or moves it to a newer version. Publishes nothing |
| `editorial_article_analyses`, `editorial_link_analysis`, `editorial_handle_withdrawal` | Which analyses an article builds on, and whether a withdrawal has been handled |
| `editorial_drafts` | The latest drafts from an analysis, one per language, with their state, and this month's cost and budget |
| `editorial_review_draft` | Marks an article that Claude has written as reviewed against the newest version of its analysis |
| `editorial_attitudes` | Every version of Torgny's attitude to the parties, the newest first, and who may change it |
| `editorial_save_attitudes` | Saves the attitude to all eight parties as a new version. Only for an editor with the right to it, and not when somebody else has saved since the page was opened |

### Analyses from other sites

Receiving an analysis never publishes it. These tables are also in the schema `editorial`:

| Table | What it holds |
|---|---|
| `editorial.sources` | The sites that analyses come from, with the address of each feed and the coverage area that articles made from its analyses start with |
| `editorial.analyses` | One row for each received analysis. `current_version` is what the source says now, and `text_version` the latest version with a text, which is the one editors read |
| `editorial.analysis_versions` | Everything the source gave, version by version. Rows are only added |
| `editorial.analysis_decisions` | What editors decided, about which version, with the note. Rows are only added, and the latest one for a version applies. A new version therefore has no decision |
| `editorial.unavailable_references` | Addresses in an analysis that an editor has marked as unavailable. A removed mark is kept as a record |
| `editorial.article_analyses` | Which analyses an article builds on, and whether a withdrawal has been handled |
| `editorial.feed_failures` | Analyses that could not be fetched, until a fetch succeeds |

A published analysis is an article with the origin `external_analysis`. `editorial.articles.analysis_id` and `analysis_version` say which version it publishes, at most one article per language. Its text comes from `analysis_versions` and cannot be changed in the tool. `editorial_publish` refuses it if the version is not selected, if a newer one has arrived, or if the source has withdrawn the analysis. It cannot be scheduled.

Readers see a copy of the sources in `public.articles.provenance`. It is made when the article is published, so a changed link or mark reaches readers only when the article is published again. It never holds a note or the name of an editor. The id of an external analysis is in it, the same in both languages: that is how the function `articles` finds the other one.

To add a source, follow the steps at the top of `20261217090000_source_analyses.sql`, and give it its coverage area in the first one: `europa`, `sverige` or `varlden`, or `null` for none.

```sql
insert into editorial.sources (id, name, feed_url, coverage_area)
values ('eu-parliament-monitor', 'EU Parliament Monitor', 'https://example.org/feed/v1', 'europa');
```

To change it later, run `update editorial.sources set coverage_area = 'europa' where id = 'eu-parliament-monitor';`. It is only what a new article starts with, both a published analysis and a draft written with AI. An editor can change it on each article, and articles that already exist keep theirs.

### Drafts written with AI

An editor can ask Claude to write an "Analys" from a selected analysis. The tool calls the function `write-draft`, which answers at once and writes in the background. The result is an ordinary article with the status draft, linked to the analysis. Nothing else starts a draft, and only an editor can publish one.

| Table | What it holds |
|---|---|
| `editorial.draft_runs` | One row for each attempt: who asked, from which analysis and version, in which language, with which version of the editorial line and of the attitudes to the parties (empty for drafts from before they were in the database), how it went, the model, the tokens, the cost in US dollars, the claims with what they point to, and which version an editor has reviewed |
| `editorial.draft_budget` | One row: the most that drafts may cost in a calendar month, Swedish time |
| `editorial.party_attitudes` | Torgny's attitude to the eight parties in the Riksdag, one row for each version: `version`, `attitudes` (a step on the scale for each party), `saved_by` and `saved_at`. The newest version applies. Rows are only added |

These functions can only be called by `write-draft`, with the service key. The first two also check that the person who asks is an editor right now.

| Function | Does |
|---|---|
| `draft_material` | Gives the analysis and the newest attitudes to the parties, or says why no draft can be written from it |
| `draft_start` | Checks again, also that no other draft is being written from the same analysis in that language and that the budget is enough, and then records the attempt with its highest possible cost |
| `draft_writing` | Says that the writing has begun |
| `draft_finish` | Makes the article and links it to the analysis, all or nothing |
| `draft_fail` | Records why there was no article, and what it cost |

An attempt that is not finished within 8 minutes counts as failed. When the analysis gets a new version or is withdrawn, the article is flagged until an editor has marked it as reviewed. It cannot be published for the first time after a withdrawal, and not be scheduled before it has been published once.

**Before the first draft,** three things must be in place. Until then the tool says which one is missing, and everything else works as before.

1. The product owner has approved the editorial line in `functions/_shared/editorialLine.ts`. Fill in the date as `approvedOn` and release. The same text is then shown to readers at `/redaktionell-linje` and read by the writer. A changed text needs a new `version` and a new approval.
2. The key to Anthropic is set. Create an account and a key at Anthropic, and add the key as `ANTHROPIC_API_KEY` in the Supabase dashboard under **Edge Functions → Secrets**. It takes effect without a release. Never write it in a file in the project. To stop all drafts, remove the key there.
3. Torgny's attitude to the parties is saved in the tool, at `/redaktion/partier`. First give the right to change it, see below.

**The attitudes to the parties are internal.** Every editor can read them in the tool, and readers never see them. This repository is public: never write them in code, tests, migrations or documents. `functions/_shared/partyAttitudes.ts` has only the parties, the scale and its words. A change in the tool applies from the next draft and changes nothing that is already written.

**Give an editor the right to change the attitudes** in the SQL editor. With `false` instead of `true` the right is taken away. It is also taken away when the editor is removed:

```sql
select editorial.allow_attitudes('namn@example.org', true);
```

**Change the budget** in the SQL editor. It applies from the next draft:

```sql
update editorial.draft_budget set usd_per_month = 20;
```

This shows the latest attempts and what they cost. `cost_usd` is empty when the true cost is not known. `max_cost_usd`, the most it can have cost, is then counted instead:

```sql
select r.requested_at, e.name, r.status, r.failure, r.failure_detail, r.input_tokens, r.output_tokens, r.cost_usd, r.max_cost_usd
from editorial.draft_runs r
join editorial.editors e on e.user_id = r.requested_by
order by r.requested_at desc
limit 20;
```

The prices stand beside the model's name in `functions/_shared/claudeWriter.ts`. Check them there if Anthropic changes its prices: the cost is worked out from them.

### Images from Wikimedia Commons

Beside the lead image, and in the dialog for an image in the text, an editor can open "Hitta bild på Wikimedia Commons". The tool calls the function `commons-images`, which, like `write-draft`, checks the editor's sign-in itself and asks the database whether the person is an editor right now. It does three things:

| Action | Body | Answer |
|---|---|---|
| `search` | `{ "action": "search", "words": "...", "offset"?: n }` | `{ "outcome": "found", "results": [{ "title", "thumbUrl", "pageUrl", "author", "licence", "available" }], "next": n \| null }`: up to 12 image files on Commons itself. A file whose licence is not public domain, CC0, CC BY or CC BY-SA, or whose author cannot be read, is `available: false` |
| `pick` | `{ "action": "pick", "title": "...", "language": "sv" \| "en" }` | `{ "outcome": "picked", "url", "credit", "sourceUrl", "alt", "noHelp" }`. The function reads the file's licence again, fetches it at most 1,600 px wide from `upload.wikimedia.org` only (JPEG, PNG or WebP, at most 15 MB), and copies it into the bucket `images`. A PNG comes back as `png` (base64) instead of `url`: the tool draws it again as WebP or JPEG and uploads it as any other file, because the bucket only takes those |
| `suggest` | `{ "action": "suggest", "articleId": "..." }` | `{ "outcome": "suggested", "words": [...] }`: up to three search words from the saved article's headline and standfirst |

Other outcomes say why nothing came of it: `busy` (Commons is busy or does not answer, after one more try), `not_found`, `not_free`, `not_allowed`, `too_large`, `not_stored`, and for the AI help `no_help` with `reason` `not_set_up`, `budget` or `ai_failed`. Every call to Wikimedia sends `User-Agent: Torgny/1.0 (https://torgnymagasin.se)`.

The credit is "Foto: <author>, <licence>, via Wikimedia Commons". A lead image from Commons keeps its page in `lead_image_source_url`, and readers see the credit as a link to it. In the text, the credit is written as a link: `![alt](address) Bildtext | [Foto: …](https://commons.wikimedia.org/wiki/File:…)`. Every credit written before reads as it did.

The search words and the alt text are written by `claude-haiku-5-5` with the same key as drafts, and cost from the same monthly budget: `editorial.draft_cost()` also counts `editorial.image_help_runs`, one row for each request with its tokens and cost. Without a key, or when the budget is used up, the search still works and the tool says why there is no help. The prices stand beside the model's name in `functions/_shared/imageHelp.ts`.

| Function | Does |
|---|---|
| `commons_caller` | Says whether the person is an editor right now, and gives the article that search words are suggested from |
| `image_help_start` | Checks that the person is an editor and that the budget is enough, and records the request with its highest possible cost |
| `image_help_finish` | Records what the request cost |

These can only be called by `commons-images`, with the service key.

### Messages from the contact form

The form on `/om-torgny` calls the function `contact`. It saves the message in `editorial.contact_messages`, answers the visitor, and then sends the message with Resend from `torgny-magasin@inbox.auctum.se` to `torgny-magasin@auctum.se`. A reply goes to the visitor, if they gave an address. Messages are read only in the mailbox, not in the editor tool.

The function has no sign-in. It takes a `POST` with one of three actions:

| Action | Body | Answer |
|---|---|---|
| `send` | `{ "action": "send", "reason", "message", "name", "email", "language", "website", "elapsed" }` | `{ "outcome": "received" }`, also for a message that is already saved, or `{ "outcome": "limit" }`. `website` is a hidden field that must be empty, and `elapsed` the milliseconds since the form was shown, at least 3,000. Otherwise 400 `{ "error": "refused" }` |
| `retry` | `{ "action": "retry" }` | `{ "outcome": "started" }`. Sends what is due, at most once an hour for each message, so it does no harm that anybody can call it |
| `status` | `{ "action": "status" }` | `{ "waiting": true \| false }`: whether a message has waited for more than two hours |

These database functions can only be called by `contact`, with the service key.

| Function | Does |
|---|---|
| `contact_save` | Saves a message, at most 20 in an hour and 50 in 24 hours for everyone together. The same message from the same address within 24 hours is saved only once |
| `contact_due` | Takes at most 20 messages that are to be tried again |
| `contact_result` | Records that a message was sent, or a code for why not |
| `contact_waiting` | Says whether a message has waited for more than two hours |

Two jobs run in the database. `contact-retry` tries every hour to send what was not sent, for three days. `contact-delete` deletes messages every night, 12 months after they were received. The privacy policy depends on that time.

**The key to Resend** is the secret `RESEND_API_KEY` in the Supabase dashboard under **Edge Functions → Secrets**. Fulcrum uses the same key and the same account, so a change also applies there, and the limit on e-mails for each day is shared. It takes effect without a release. Never write it in a file in the project.

**When the monitor says "a contact message has waited more than two hours",** this shows why in the SQL editor, without the messages themselves:

```sql
select id, received_at, tried_at, failure
from editorial.contact_messages
where sent_at is null
order by received_at;
```

| `failure` | What to do |
|---|---|
| `no_key` | Set `RESEND_API_KEY`, see above |
| `http_401`, `http_403` | The key is wrong, or `inbox.auctum.se` is no longer verified at Resend |
| `http_429` | Too many e-mails. It passes by itself, at the latest the next day |
| `http_422` or another `http_4…` | Resend does not accept the e-mail. Look in Resend's own log |
| `http_5…`, `unreachable` | Resend is down or slow |
| empty | The function stopped before it was done, or could not record how it went |

When the cause is gone, the next attempt is made within two hours. A message older than three days is not tried again: read it in the SQL editor, take care of it, and mark it as done. The alert stays until then:

```sql
select reason, name, email, language, message from editorial.contact_messages where id = '...';
update editorial.contact_messages set sent_at = now() where id = '...';
```

**Find and delete a person's messages** when somebody asks for it (US-1005). Search for the address, and also for the name, since the address is optional and the person can be mentioned in a message:

```sql
select id, received_at, reason, name, email, message
from editorial.contact_messages
where email ilike '%namn@example.org%' or name ilike '%Efternamn%' or message ilike '%Efternamn%'
order by received_at;

delete from editorial.contact_messages where id in ('...');
```

Look through the mailbox too: the copies there are deleted by hand. Resend's copies disappear after 30 days.

### Claps

Readers clap for an article with the icon at its end, at most 50 times each, without an account (US-0311). The site calls the function `claps`, which has no sign-in. It takes a `POST` with one of four actions:

| Action | Body | Answer |
|---|---|---|
| `get` | `{ "action": "get", "article" }` | `{ "outcome": "open", "total" }`, or `{ "outcome": "closed" }` when the article is not public or an editor has turned claps off |
| `save` | `{ "action": "save", "article", "code", "claps" }` | `{ "outcome": "saved", "claps", "total" }`, `closed`, or `{ "outcome": "limit" }` when 1,000 claps have come from the same address in 24 hours. `code` is the random code that the browser made for the article. `claps` is how many the reader has given the article in all, so a call that is repeated counts once |
| `take_back` | `{ "action": "take_back", "article", "code" }` | `{ "outcome": "taken_back", "total" }`. It works also when claps are off |
| `status` | `{ "action": "status" }` | `{ "ready": true \| false }`: whether the function has its key and sees the caller's address. Nothing is saved |

| Table in `editorial` | What it holds |
|---|---|
| `article_claps` | A reader's code, the article, the number of claps and when it last changed. The rows stay when the article is taken down or archived, and go when it is deleted for good |
| `clap_addresses` | How many claps have come from an address each hour, with the address as a hash. It says nothing about which article or reader. The job `clap-addresses-delete` runs every hour and deletes a row before it is 24 hours old. The privacy policy depends on that time |
| `claps_off` | The articles that claps are turned off for, by whom and when |

`claps_get`, `claps_save` and `claps_take_back` can only be called by `claps`, with the service key. `editorial_claps` and `editorial_set_claps` are for the tool: an editor turns claps off and on under **Applåder** on the article's page. An article and its translation share one total and one switch while they are linked.

**The key for the addresses** is the secret `CLAP_ADDRESS_KEY`. It must be set before the first release with claps, otherwise the release stops before anything has changed. Make it with `openssl rand -hex 32`, and save it in the Supabase dashboard under **Edge Functions → Secrets**. It takes effect without a release. Never write it in a file in the project, and nobody needs to keep a copy. A new key does no harm: the count for each address starts again from zero, and the claps stay.

**When something fails,** look at the log of `claps` in the Supabase dashboard. It never holds an address, a hash or a code.

| What you see | What to do |
|---|---|
| The release stops with "The secret CLAP_ADDRESS_KEY is not set in Supabase" | Set it, see above, and run the job again |
| The monitor says "no claps are accepted", or the release "the claps function cannot accept claps" | The log says which of the next two it is, when a reader has tried to clap |
| `CLAP_ADDRESS_KEY is not set` | Set it, see above |
| `there is no address in CF-Connecting-IP` | Supabase no longer sends the reader's address in that header. Do not read it from `X-Forwarded-For` instead: a caller can write that one, and would get past the limit |
| `the limit for an address is reached` | Nothing is wrong. Either somebody is clapping automatically, or many readers share a network. It passes within 24 hours |
| `request failed: database error …` | The code is Postgres' own. Look at whether the latest migration has been applied |
| The monitor says "function claps did not answer" | Look at whether the latest release deployed it |

**Check an article's claps** in the SQL editor when the total looks wrong. This shows how many came each hour, and from how many readers:

```sql
select date_trunc('hour', c.updated_at) as hour, count(*) as readers, sum(c.claps) as claps
from editorial.article_claps c
join public.articles a on a.id = c.article_id
where a.slug = '...'
group by 1
order by 1;
```

**Remove claps** that are not from readers by the time they came. It cannot be undone, and what is saved cannot show whose they were:

```sql
delete from editorial.article_claps c
using public.articles a
where a.id = c.article_id and a.slug = '...'
  and c.updated_at >= '2027-01-02 13:00+01' and c.updated_at < '2027-01-02 14:00+01';
```

### Add or remove an editor

Only someone with administrator access to Supabase can do this. Public sign-up must be closed first, see below.

1. Look for the address under **Authentication → Users**. If it is already there and you did not create it, somebody else may know its password: delete that account. Never confirm it or use it.
2. Create the account with **Add user**, with a password of at least 12 characters, and confirm the e-mail address there.
3. In the SQL editor, run `select editorial.add_editor('namn@example.org', 'Förnamn Efternamn');`. The name is shown to other editors, never to readers. The answer says when the account was created: check that it was you.

To take the access away, run `select editorial.remove_editor('namn@example.org');`. It works at the editor's next request. Do this before you delete the account.

If it answers that there is no such editor, the editor may have changed their address. This shows everybody who has access, with the address they have now:

```sql
select e.user_id, e.name, u.email, e.added_at
from editorial.editors e
left join auth.users u on u.id = e.user_id
where e.removed_at is null;
```

Run `remove_editor` with that address, or `update editorial.editors set removed_at = now(), may_change_attitudes = false, is_admin = false where user_id = '...';`.

A forgotten password is also reset under **Authentication → Users**. Public sign-up must be closed in the live project (**Authentication → Sign In / Providers → Allow new users to sign up**); `config.jsonc` only sets it locally. An account that is not an editor can do nothing in the tool, also if sign-up is open.

### Archive and delete articles

Every editor can archive an article in the tool, and restore it. An archived article is taken off the site at once, its address answers like an unknown one, and nothing in it can be changed until it is restored. It comes back as an unpublished draft at the same address.

Only an administrator can delete an archived article permanently. A contributor's text that has been public can also be deleted without being archived, when it is taken down. That removes its text, every kept published version and its links to analyses, and the image files that nothing else uses. It cannot be undone, and its address is never given to another article. Its reports and corrections stay in the tool, with its headline and address. **Give an editor the administrator right** in the SQL editor. With `false` instead of `true` it is taken away. It is also taken away when the editor is removed:

```sql
select editorial.allow_admin('namn@example.org', true);
```

Every archive, restore and delete is recorded, also after the article is gone, with who did it, when, the address, the headline and the reason if one was given:

```sql
select r.at, r.action, r.slug, r.headline, e.name, r.reason
from editorial.article_removals r
left join editorial.editors e on e.user_id = r.actor
order by r.id desc
limit 20;
```

A row without a name is a contributor's text that left the archive because the contributor went on with it (US-0201). When a contributor deletes a text, its rows here are deleted too.

If the tool said that some images could not be removed, their names are in `editorial.image_deletions`. The nightly cleaning deletes those files, see "Contributors' pictures".

### Recover a text

Every published version is kept, until the article is deleted permanently. An editor recovers one in the tool: open the article, press **Historik → Jämför med tidigare versioner**, choose the version and press **Lägg tillbaka den här versionen**. The text is then in the form, and nothing is stored until the editor saves. An archived article must be restored first.

If the tool cannot be used, this shows the versions in the SQL editor, the newest first:

```sql
select e.at, e.action, e.content ->> 'headline' as headline, e.content ->> 'body' as body
from editorial.article_events e
join editorial.articles a on a.id = e.article_id
where a.slug = 'artikelns-adress' and e.content is not null
order by e.id desc;
```

Copy the text into the article in the tool. Drafts that were never published have no copies.

### Invitations and sign-in

People who write for Torgny sign in at `/redaktion` too, and get pages of their own there (US-0201). An editor invites them in **Skribenter → Tillgång**. The person gets an e-mail with a link that works for seven days, chooses a password, accepts the terms, and is let in. Somebody who already has an account with that address, for example in Fulcrum, is asked in the e-mail to sign in with the password they have. Who may write is in `editorial.contributors`, and what they write is in `editorial.contributor_texts`. A submitted text also becomes an article, which editors open from **Inkommet**, change, publish, set a time for, return or decline. The contributor can take it back until then. While the contributor has it, no function for editors can read or change it. When an editor takes a published text down, removes its time or archives it, it becomes the contributor's draft again. Editors can still change and publish it until the contributor has saved a change; from then on only the contributor has it, until it is submitted again. Only an administrator can delete a text that has been public. What was decided is in `editorial.review_records`. A contributor's profile is hidden from readers until their first text is public: `contributors.visible_from` says from when it is shown.

The function `access` sends the invitations and makes the accounts. It takes a `POST` with one of seven actions: `invite` and `resend`, with an editor's sign-in, `open` and `use`, with the code of a link, and `forgot`, with an e-mail address, which anybody can send. Anybody can also send `status` and `clean`, see "People who leave". It never gives out a sign-in. An invitation never changes an account that Torgny did not make for the same person.

`forgot` sends a link for a new password, which works for one hour, to a contributor or an editor who has access. The answer is `received` for every address, before anything is looked up, so it never tells who has an account. Whoever chooses a new password is signed out on all other devices, within an hour. The account is shared, so the new password also applies in Fulcrum.

The log of `access` has one line for each call, and two for `forgot`: when it has answered, and when the work is done. They have ids and outcomes, and never a name, an address, a password or a link. It uses the same key to Resend as the contact form.

**When something fails:**

| What you see | What to do |
|---|---|
| The monitor says "function access failed" | Look at the log of `access` in the Supabase dashboard. If the latest release caused it, go back as described below |
| "Inbjudan är inte skickad" in the list | Press **Försök igen**. If it happens again, the log has the reason, as below |
| `no_key` in the log | Set `RESEND_API_KEY`, see "Messages from the contact form" |
| `http_401` or `http_403` in the log | The key to Resend is wrong or has been changed |
| `http_429` in the log | The daily limit at Resend is reached, perhaps by Fulcrum |
| `limit` in the log, for an invitation | Torgny's own limit of 20 invitations in 24 hours is reached. If that happens more than once in a week, raise the number in `editorial.make_invitation`, in a new migration |
| Somebody gets no e-mail for a new password | Look for `forgot` in the log. `no_access`: the address has no access, or is not the one the account has now. `limit`: three links for one account, or ten in all, in 24 hours; wait until the next day. `not_sent`: look at the code, as for invitations |
| `limit` for `forgot` more than once in a week | Raise the numbers in `public.access_forgot`, in a new migration, or somebody is misusing the page |
| Somebody is asked for the terms again and again, or the page says that they have changed again | The site and the database have different versions. The latest release did not finish |
| The monitor says "the terms failed" | Open `/skribentvillkor`. If the latest release caused it, go back as described below |
| A published text shows no writer, or a profile is missing on the site | Look at `visible_from` for the profile in `public.contributors`. It must have passed. It can be worked out again with `select editorial.set_visible_from('...')`, with the profile's id in `public.contributors` |
| An editor is told "Ditt beslut gäller inte" | It is as it should be: somebody was first. The page, and **Visa besluten** in Inkommet, say who decided. When a text was taken down, the contributor may instead have saved a change |
| "A contributor's article cannot be changed like this" in the database's log | A function tried something that is not allowed, and nothing was changed. See which function it was, and the rules in `editorial.refuse_contributor_change` |

**The terms.** They are in `src/domain/contributorTerms.ts`, in Swedish and English, and are both the public page `/skribentvillkor` and what contributors accept. They are an agreement, so only the product owner approves a change. Until `TERMS_APPROVED` there is `true`, every release stops before anything is changed. To change them:

1. Change both languages, and set `CONTRIBUTOR_TERMS_VERSION` to the day when the new text is published.
2. Add the same day in a new migration: `insert into editorial.terms_versions (version, must_be_accepted) values ('2027-01-31', true);`. Say `true` for an important change: then nobody can save until they have accepted it. Say `false` when only the wording is better: then only new contributors accept it.
3. Release both together. A test fails if the site and the newest migration have different days. Somebody who writes during the release keeps the text, and accepts the terms before the next save.

The versions that somebody has accepted are kept, with the time, in `editorial.terms_acceptances`. The words of earlier versions are in the history of the file.

If a release with new terms is taken back, contributors cannot save: the database asks for a version that the site does not have. So mark it as not needed, in a new migration in the same pull request: `update editorial.terms_versions set must_be_accepted = false where version = '2027-01-31';`. Those who have accepted an earlier version that is needed can then write. Somebody who has never accepted any cannot get in until the site has the newest version again.

**The way back.** Make a revert of the merge **that keeps all six migration files** (`20261231090000_contributor_writing.sql`, `20261231100000_contributor_entry.sql`, `20261231110000_contributor_decisions.sql`, `20261231120000_contributor_pictures.sql`, `20261231130000_after_the_decision.sql` and `20261231140000_leaving.sql`), on a pull request. **Keep the new privacy policy and the terms in the revert too:** `src/domain/privacyPolicy.ts` with its page and test, and `src/domain/contributorTerms.ts` with the page `/skribentvillkor`. What contributors gave is still stored and still deleted at night, and the policy before version 3 says nothing about them. A site that is put back by hand has the older policy, so make the revert soon after. If a file is removed, the release refuses the database's unknown migration and stops, so neither the functions nor the site are released. The older functions and site work with the newer database. If it is urgent, first put back the earlier version of the site by hand in Netlify. Then push nothing else to `main` before the revert: every release replaces what was put back by hand. Contributors cannot get in meanwhile, and nothing they wrote is lost. The older tool cannot decide about texts that wait, so they wait. It shows contributors' published texts in its list and can save them, and the database still keeps the name and the label right. The older site has no address for contributors' pictures, so they are missing in published texts until the newer site is back. The files stay. The function `mail` is left running: the revert does not remove it, and e-mails about texts are still sent. The older monitor does not ask it, so look now and then at what waits, see "E-mails about contributors' texts". The nights that delete go on too, and `access` still deletes accounts. If they should not, stop them as in "People who leave". A text or a person that has been deleted is only in Supabase's backups, for as many days as they are kept.

**Before the merge:**

1. The product owner approves the terms and the privacy policy: `TERMS_APPROVED` in `src/domain/contributorTerms.ts` and `PRIVACY_APPROVED` in `src/domain/privacyPolicy.ts` are set to `true`. Merge nothing to `main` from this work before that: the release would stop, and so would every release after it.
2. Set the day of the release in both: `CONTRIBUTOR_TERMS_VERSION`, with the same day in `20261231100000_contributor_entry.sql`, and `appliesFrom` in the policy.
3. Compare Fulcrum's tables with what Torgny asks, see "Fulcrum's tables" under "People who leave".
4. Look up in the Supabase dashboard, under **Database → Backups**, how many days backups are kept. The policy says at most 7.
5. Look up there, under the organisation's **Usage**, how much room is left in the storage, which Fulcrum shares. One text can have 50 pictures of at most 5 MB.
6. Look up in Resend how many e-mails the account may send in a day and in a month, and how many Fulcrum sends. Torgny can send at most 100 in 24 hours: 50 from the contact form, 20 invitations, 10 for new passwords and 20 about texts. If that and Fulcrum's do not fit, lower Torgny's own numbers in a new migration before the merge, first the 20 about texts, see "E-mails about contributors' texts".

**After the release,** the product owner tries it with one test person, who has an address that has no account. Do it in a private window: following a link signs out whoever is signed in, and text that is not saved in another tab is lost.

1. Invite the person in **Skribenter → Tillgång**, and check that the e-mail arrives and not among the junk mail.
2. Choose a password with the link, and accept the terms. Write a text, add a picture to it, look at it in **Förhandsgranska**, and submit it. Take it back and submit it again. Write another draft with a picture and delete it with **Radera**.
3. Check that an editor sees the text and its picture in **Inkommet**. Return it with a comment, and check that the test person sees the comment. Submit it again, and then decline it. Check that the e-mails arrive **within a few minutes**, and not among the junk mail: one to the test person when the text is returned and one when it is declined, and one to `torgny-magasin@auctum.se` for each time the text was submitted. No more than three of those are sent in 24 hours, so a fourth submission gives none. If an e-mail comes only within the hour, the database does not ask `mail` at once: look at `select * from net._http_response order by created desc limit 5;` and at the log of `mail`.
4. Sign out, press **Glömt lösenordet?**, and choose a new password with the link in the e-mail. Check that the new one works and the old one does not.
5. Let the test person submit another text. Publish it, take it down, let the test person change it and submit it again, and publish it again. Check that the test person gets an e-mail each time you decide. Readers can see the text meanwhile, so say in it that it is a test.
6. Take that text down again, and let an administrator delete it in the tool with **Radera permanent**. A text that has been public cannot be taken away with the statements below.
7. Remove the test person's access in **Skribenter → Tillgång** while they are signed in, and read the question first: the numbers must be right. Check that the next thing they do is refused. Give the access back, check that they can sign in and see their texts, and remove it again.
8. Ask what the night 31 days from now would delete, with "What the night will delete" under "People who leave". It must be only the test person's.
9. Open `/integritetspolicy`, and check that it says version 3 at the end and the day of the release. The monitor looks only at whether the page is there.
10. Take the person away with this in the SQL editor, with the right address in the first statement. Then delete the account under **Authentication → Users** in the Supabase dashboard. Use it only for the test person. If you gave the person a profile that was there before, leave out the last `delete`.

```sql
begin;
create temporary table test_person on commit drop as
  select id, profile_id from editorial.contributors where email = 'namn@example.org';
delete from editorial.outgoing_mail where contributor_id in (select id from test_person);
alter table editorial.articles disable trigger articles_contributor_guard;
delete from editorial.articles where from_contributor in (select id from test_person);
alter table editorial.articles enable trigger articles_contributor_guard;
delete from editorial.review_records
where text_id in (select id from editorial.contributor_texts where contributor_id in (select id from test_person));
delete from editorial.contributor_texts where contributor_id in (select id from test_person);
delete from editorial.terms_acceptances where contributor_id in (select id from test_person);
delete from editorial.access_links where contributor_id in (select id from test_person);
delete from editorial.contributors where id in (select id from test_person);
-- The profile that was written for the test person, and only if no article has it.
delete from public.contributors p
where p.id in (select profile_id from test_person)
  and not exists (select 1 from editorial.articles w where w.contributor_id = p.id)
  and not exists (select 1 from public.articles a where a.contributor_id = p.id);
commit;
```

The test person's pictures are deleted by the cleaning within two nights.

Invite real contributors only after that, and when the new privacy policy and the terms for contributors are in place.

### People who leave

An editor removes somebody's access, or an invitation, in **Skribenter → Tillgång**, and can give it back there (US-0201). It works at the person's next request. No e-mail is sent. The rest happens at night, and the privacy policy promises the times:

| What | When it goes |
|---|---|
| Texts that wait for a decision | They are the contributor's drafts again when the access is removed |
| Texts that were never accepted | 30 days after the removal. A declined one 12 months after the decision, if that is earlier |
| Changes that the contributor made in a text that was public or accepted, and had not submitted | 30 days after the removal. The text is then the editors' draft, as it was last public or accepted |
| Published and scheduled texts, and all that have been public | Never by themselves. Only an administrator deletes them |
| Name, address, decisions and comments, and a profile that readers have never seen | 12 months after the removal. For an invitation that nobody used, 12 months after it was last sent |
| The account | The same night, if Torgny made it and nobody else uses it: not Fulcrum, not an editor, and nobody who is invited to its address |
| A profile that nobody has and readers have never seen | 12 months after its last change |

What is left of a person is a row in `editorial.contributors` with an id and times, for the published texts and the accepted terms. The limits are 200 texts and 50 people in one night, and 20 accounts. The rest are taken the next night.

| Job | UTC | Does |
|---|---|---|
| `texts-clean` | 02:41 | Unused invitations, and texts |
| `people-clean` | 02:51 | People, old links and unused profiles |
| `accounts-clean` | 03:01 | Asks the function `access` to delete accounts, with `{ "action": "clean" }`. Anybody can ask, as often as they like, but it only does what is due, and deletes at most 20 accounts each time |

`{ "action": "status" }` answers `{ "late": true \| false, "uncertain_account": true \| false }`, which the monitor asks for. Each step leaves a row in `editorial.cleaning_runs` for 90 days, with how many it deleted and never which.

**What the night will delete.** It shows the names, so do not copy it anywhere. Change the time to look further ahead:

```sql
-- What the night will delete
select due.kind, coalesce(t.headline, c.name, p.name) as what, owner.name as whose,
  editorial.text_fate(t, owner.removed_at, moment.at) as text_goes
from (select now() + interval '1 day' as at) as moment
cross join lateral (
  select * from editorial.due('texts', moment.at) union all select * from editorial.due('people', moment.at)
) as due
left join editorial.contributor_texts t on t.id = due.id
left join editorial.contributors owner on owner.id = t.contributor_id
left join editorial.contributors c on c.id = due.id
left join public.contributors p on p.id = due.id;
```

**When something fails:**

| What you see | What to do |
|---|---|
| The monitor says "a deletion of personal data is late" | Something should have been deleted more than 26 hours ago. Look at `select * from editorial.cleaning_runs order by began_at desc limit 10;`. A row without `succeeded_at` has a line in the database's log, `cleaning … failed`, with the id and a code. Correct the cause the same day; the next night tries again |
| There are no new rows | The jobs do not run. Look at them in the Supabase dashboard, under **Integrations → Cron**, and do the night's work by hand, as below |
| Texts and people are deleted, but it is still late | Accounts are left. Look at the log of `access`: one line for each account, with the person's id and `deleted`, `kept` or a code |
| The monitor says "it is uncertain whether an account is used in Fulcrum" | Fulcrum's tables have changed. Look at them, as below, and correct `editorial.account_use` in a new migration within a week. No account is deleted until then, and nothing is lost |
| Access was removed by mistake | **Ge tillbaka tillgång** in the list. After 30 days the unpublished texts are gone |

**Stop the nights,** when something must not be deleted. `true` instead of `false` starts them again. The monitor says that deletions are late after about a day:

```sql
-- Stop the nights
select cron.alter_job(jobid, active := false)
from cron.job
where jobname in ('texts-clean', 'people-clean', 'accounts-clean');
```

**Do the night's work now.** It takes only what is due, and it can be run again:

```sql
-- Do the night's work now
select due.kind, due.id, editorial.clean_one(due.kind, due.id) from editorial.due('texts', now()) as due;
select due.kind, due.id, editorial.clean_one(due.kind, due.id) from editorial.due('people', now()) as due;
select editorial.start_account_cleaning();
```

**Fulcrum's tables.** Torgny only reads them, and only in `editorial.account_use`: `fulcrum.readers.user_id`, which is the account, and `fulcrum.invitations.email`. If one of them is missing, no account is deleted. But if Fulcrum gets **another** table that uses accounts, nobody notices, and an account that is in use there could be deleted. So look before the merge, and whenever Fulcrum changes. The questions read only names, never anybody's data:

```sql
-- Fulcrum's tables: what has to do with accounts and addresses
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'fulcrum' and (column_name ilike any (array['%user%', '%account%', '%mail%']) or data_type = 'uuid')
order by 1, 2;
-- Everything that points to an account, in every schema
select conrelid::regclass as table_name, pg_get_constraintdef(oid) as points_to
from pg_constraint
where contype = 'f' and confrelid = 'auth.users'::regclass
order by 1;
```

If more than those two show who uses Fulcrum, stop the nights and correct the function first.

**Every month,** delete the e-mails about contributors' texts that are older than 11 months from Torgny's mailbox, also from the bin. Then none is there for more than 12 months, which the policy promises. The product owner does this. Nothing reminds you of it.

### Requests about personal data

Anybody can ask what Torgny has about them, and have it corrected, deleted or handed over (US6.4). Answer within one month from the day when the request came. The product owner, or somebody with administrator access to Supabase, does this.

**1. Check who is asking.** The request must come from the address that Torgny has, or be confirmed from it: write to that address and ask. Never send anything to a new address before that. Do not ask for a copy of an identity card.

**2. Find it.** This gives one file with everything in the database about a contributor. Change only the address:

```sql
-- Hand over what there is about a contributor
with person as (
  select * from editorial.contributors where email = lower('namn@example.org')
), account as (
  select u.id, u.email, u.created_at, u.last_sign_in_at
  from auth.users u
  where lower(u.email) = lower('namn@example.org') or u.id in (select account_id from person)
)
select jsonb_pretty(jsonb_build_object(
  'person', (select jsonb_agg(jsonb_build_object('name', name, 'email', email, 'language', message_language,
    'invited_at', invited_at, 'accepted_at', accepted_at, 'removed_at', removed_at)) from person),
  'account', (select jsonb_agg(to_jsonb(account)) from account),
  'is_or_was_editor', (select jsonb_agg(jsonb_build_object('name', e.name, 'added_at', e.added_at, 'removed_at', e.removed_at))
    from editorial.editors e where e.user_id in (select id from account)),
  'profile', (select jsonb_agg(to_jsonb(p)) from public.contributors p where p.id in (select profile_id from person)),
  'terms', (select jsonb_agg(jsonb_build_object('version', a.version, 'accepted_at', a.accepted_at))
    from editorial.terms_acceptances a where a.contributor_id in (select id from person)),
  'texts', (select jsonb_agg(to_jsonb(t) - 'contributor_id')
    from editorial.contributor_texts t where t.contributor_id in (select id from person)),
  'decisions', (select jsonb_agg(jsonb_build_object('text', r.text_id, 'what', r.kind, 'at', r.at, 'headline', r.headline,
      'comment', r.comment) order by r.id)
    from editorial.review_records r
    join editorial.contributor_texts t on t.id = r.text_id
    where t.contributor_id in (select id from person)),
  'links', (select jsonb_agg(jsonb_build_object('purpose', l.purpose, 'made_at', l.made_at, 'sent_at', l.sent_at, 'used_at', l.used_at))
    from editorial.access_links l
    where l.contributor_id in (select id from person) or l.account_id in (select id from account)),
  'waiting_emails', (select jsonb_agg(jsonb_build_object('what', m.kind, 'created_at', m.created_at, 'headline', m.headline))
    from editorial.outgoing_mail m
    where m.contributor_id in (select id from person) and m.sent_at is null and m.given_up_at is null)
)) as everything;
```

If `person` is empty, the person is no contributor, or has been erased. Look also at:

- **The contact form:** "Find and delete a person's messages" under "Messages from the contact form".
- **The mailbox:** search for the address and the name.
- **The pictures:** they are in the storage `contributor-pictures`, in a folder for each text's id. Download them if the person wants a file.
- **Articles that mention the person:** search on the site. They are journalism, and an editor decides about them, see below.
- **Logs:** Netlify's, Supabase's and Resend's logs are deleted by them after the times in the policy. They have addresses on the internet and not names, so say so instead of searching.

**3. Hand it over.** Send the answer as a file to the address in the database, with the pictures if they were asked for. Read it first: a comment can mention somebody else. Take those words out.

**4. Correct it.** The name and the presentation that readers see are changed in the tool, in **Skribenter**. The name and the address that Torgny writes to are changed here:

```sql
update editorial.contributors set name = 'Rätt Namn' where email = 'namn@example.org';
update editorial.contributors set email = lower('ny@example.org') where email = 'namn@example.org';
```

The address that the person signs in with belongs to the account, which Fulcrum shares. Change it under **Authentication → Users** only if the person asks for that, and say that it then applies in Fulcrum too.

**5. Delete it earlier than the night would.** First remove the access in **Skribenter → Tillgång**, and read the question there: it says which texts go and which stay. Hand over the texts first if the person wants them. Then this moves the person's times back, so that everything is due, and does the night's work. It cannot be undone:

```sql
-- Delete a person's data now
begin;
create temporary table leaving on commit drop as
  select id from editorial.contributors where email = lower('namn@example.org') and removed_at is not null;
update editorial.contributors
set removed_at = now() - interval '13 months', invited_at = now() - interval '13 months'
where id in (select id from leaving);
update editorial.access_links set sent_at = now() - interval '13 months'
where contributor_id in (select id from leaving) and sent_at is not null;
-- A text that was accepted once, and declined before it was public, counts from the decision.
update editorial.review_records set at = now() - interval '13 months'
where kind = 'declined'
  and text_id in (select t.id from editorial.contributor_texts t where t.contributor_id in (select id from leaving));
select due.kind, due.id, editorial.clean_one(due.kind, due.id) from editorial.due('texts', now()) as due;
select due.kind, due.id, editorial.clean_one(due.kind, due.id) from editorial.due('people', now()) as due;
commit;
```

Then run `select editorial.start_account_cleaning();`, or wait for the night, and run the question in step 2 again: `person` must be empty. The pictures go within two nights. Delete the e-mails in the mailbox, but keep the request and the answer for 12 months, to be able to show what was done. Tell the person that backups are kept for at most 7 days.

**What is never touched.** If `account` is still there after that, the person uses it in Fulcrum, or is or was an editor. Leave the account and everything in the schema `fulcrum` alone, and tell the person where to ask about Fulcrum. An editor's own data is kept for as long as they are an editor, and afterwards for the record of who decided what; the product owner decides about that.

**6. A published text.** An editor decides, since the texts are part of the magazine and the terms say that they can stay:

- **Yes:** take it down with **Avpublicera**. An administrator can then delete it for good with **Radera permanent**, and writes the reason there. Without names: the reason is kept.
- **No:** answer by e-mail with the reason, and that the person can complain to Integritetsskyddsmyndigheten.

Keep the request and the answer in Torgny's mailbox for as long as the text is on the site, and otherwise for 12 months.

### E-mails about contributors' texts

Torgny's mailbox gets an e-mail when a text is submitted. The contributor gets one, in their own language, when an editor returns, declines or publishes the text, sets or changes its time, takes it down or removes its time. The e-mails have the headline, never the text or the comment.

Every e-mail is a row in `editorial.outgoing_mail`, saved in the same step as the decision. The database then asks the function `mail` to send, and the job `mail-retry` asks again every hour, at minute 52, while something waits. A newer decision about the same text replaces an e-mail that has not been sent. After 71 hours an e-mail is given up by the next run of that job, so that the address is gone within the three days that the privacy policy promises. The address, the name and the headline are removed from the row when the e-mail is sent or given up, and `mail-delete` deletes the row 30 days later. It uses the same key to Resend as the contact form.

The function has no sign-in. It takes a `POST` with one of two actions. Anybody can call it, but it only sends what waits, within the limits:

| Action | Answer |
|---|---|
| `{ "action": "send" }` | 202 `{ "outcome": "started" }` |
| `{ "action": "status" }` | `{ "waiting": true \| false }`: whether an e-mail has waited for more than two hours |

**The limits,** for 24 hours, are so that nobody can use up the others' e-mails:

| What | At most | When it is reached |
|---|---|---|
| All e-mails about texts | 20 | They wait until there is room |
| About submitted texts, from all contributors together | 10 | They wait until there is room. At least 10 are always left for what editors decide |
| About submitted texts, from one contributor | 3 | No e-mail about that submission, with the code `person_limit`. The text is in Inkommet as usual |

An e-mail counts when it was sent, is on its way, or got no answer. Deleting the text changes nothing. The numbers are at the top of `public.mail_next` in `20261231130000_after_the_decision.sql`; change them in a new migration. The 3 is also written in the page for writing and in Inkommet (`src/editorial/texts.ts`), and in the e-mail itself (`functions/_shared/textMail.ts`). Change it there too.

**What waits, and why:**

```sql
select id, kind, created_at, tried_at, failure
from editorial.outgoing_mail
where sent_at is null and given_up_at is null
order by created_at;
```

**How many count now,** and who has submitted most:

```sql
select c.name, m.kind = 'submitted' as submitted, count(*)
from editorial.outgoing_mail m
left join editorial.contributors c on c.id = m.contributor_id
where editorial.mail_counts(m)
group by 1, 2
order by 3 desc;
```

**When something fails:**

| What you see | What to do |
|---|---|
| The monitor says "an e-mail about a text has waited more than two hours" | Look at what waits, as above. The codes mean the same as for the contact form |
| Something waits without a code, and 20 were sent in 24 hours, or 10 about submitted texts | The limit is reached. They are sent when there is room |
| `http_429` | Resend's limit is reached, perhaps by Fulcrum |
| The monitor says "function mail did not answer" | Look at the log of `mail` in the Supabase dashboard, and at whether the latest release deployed it |
| The fault is corrected | Run `select editorial.retry_mail();` in the SQL editor, or wait for the next hour. An e-mail is tried again when 50 minutes have passed since its latest attempt |
| An e-mail was given up | It is not sent again. The contributor sees in the tool what was decided. Write to the person if it is important |
| One person submits and takes back over and over | It takes at most three e-mails in 24 hours, and nobody else's. An editor can remove the person's access in **Skribenter → Tillgång** |

### Contributors' pictures

A contributor's own pictures are in the storage `contributor-pictures`, which is closed, and not with Torgny's own in `images`. Their address on the site is `/bilder/` with the ids of the text and the picture. `netlify.toml` sends it to the function `pictures`, which asks the database at every request whether a published article shows the picture right now. The answer is 404 to everything else, whatever the reason. In the tool, the contributor and the editors open the files with their sign-in. A picture is saved near the readers for two minutes and in the browser for three, so it can be seen for up to five minutes after it stops being public.

The job `pictures-clean` asks the same function every night, at 03:41 UTC, to delete files that are more than a day old and that no text, article or kept version uses. Files of a deleted text go at once. It also deletes the files in `images` that a deleted article left, which are listed in `editorial.image_deletions`, an hour after they were listed and only if nothing uses them then. Each run has a row in `editorial.picture_cleanings`, with `succeeded` when it is done. To start it by hand, run `select editorial.start_picture_cleaning();` in the SQL editor. Nothing happens if one has succeeded in the last 20 hours or begun in the last hour.

**When something fails:**

| What you see | What to do |
|---|---|
| The monitor says "address for pictures failed", or contributors' pictures are missing on the site | Open `/bilder/00000000-0000-4000-8000-000000000000/00000000-0000-4000-8000-000000000000.webp` on the site and look at the headers. If `X-Torgny-Pictures` is missing, the rule in `netlify.toml` or the function's deployment is wrong. If it says `failed`, look at the log of `pictures`. `none` is right |
| One picture is missing | The article must be public and use the picture, and the picture must belong to that article |
| The monitor says "cleaning of pictures is late" | No cleaning has succeeded for three days. Look at the last rows with `select * from editorial.picture_cleanings order by began desc limit 5;` and at the log of `pictures`. Then start it by hand, as above |
| Somebody asks for a published picture to be removed at once | Take it out of the article and publish the change. It is gone within five minutes, and the file after the next cleaning if no kept version uses it |

**When the first text with pictures is published,** look at the headers of one picture in the browser's tools: `X-Torgny-Pictures` is `shown`, and a second request within two minutes is answered from a saved copy, which `Cache-Status` or `Age` shows.

## Migrations

- `20261215090000_content_model.sql`: the `contributors` and `ads` tables and the new article columns. Existing articles are moved to the editorial desk, given the `editorial` format and a section; `author_name` is dropped.
- `20261215090100_sample_content.sql`: sample content for production, so every homepage module, section and profile has something to show: the writers Bart Ketling, Erik Lund, Sofia Nilsson and Torgny EU-monitor (all fictional), articles in the first six formats, and an ad from the fictional sponsor Nordic Energy Group. It only inserts, and only what is not there yet (`on conflict do nothing` / `where not exists`), so it is safe to run again and never overwrites an editor's change. Photos are openly licensed and listed with their credits in `public/images/sample/CREDITS.md`.
- `20261215120000_finish_partial_stories.sql`: five more article formats, `contributors.language`, placement and period on `ads`, and the function `article_filter_options`. It only adds or widens, so the site and function that are live before the release keep working. Existing contributors are set to Swedish, and existing ads keep running from the time they were published.
- `20261215150000_reader_discovery.sql`: search. It adds the column `articles.search_vector` and three functions: `search_articles` (the ids of the matching published articles, best match first, and their total number), `search_contributors` (ids) and the helper `search_words`, which decides what counts as a word. It only adds, so the site and function that are live before the release keep working. Adding the column rewrites the `articles` table, which is quick with a few hundred articles. There is no index on the column yet; the file says when and how to add one.
- `20261216090000_editor_tool.sql`: the editor tool. It adds the schema `editorial`, the `editorial_*` functions and the storage bucket `images`, makes a working version and a first copy of every article, and changes the public read rule for articles so that an article with a future `published_at` is hidden. No row in `public.articles` is changed, so the site and function that are live before the release keep working.
- `20261217090000_source_analyses.sql`: receives analyses from other sites. It adds the tables for analyses, the `feed_*` functions that the function `feed` uses, and the links between articles and analyses. Its own comments say which secrets it needs.
- `20261218090000_analysis_review.sql`: decisions on analyses, marks on addresses that no longer work, and publishing an analysis unchanged. It adds the column `articles.provenance` and makes `contributor_id` optional for `external_analysis` only. Every answer keeps its fields and gets new ones, and no published row is changed, so the site and functions that are live before the release keep working.
- `20261219090000_perspective_drafts.sql`: drafts written with AI. It adds the tables `editorial.draft_runs` and `editorial.draft_budget` and the functions for the writer and the tool. Every answer keeps its fields and gets new ones, and no published row is changed, so the site and functions that are live before the release keep working.
- `20261220090000_analysis_languages.sql`: the link between the two languages of an analysis, and the coverage area of a source. It adds the column `editorial.sources.coverage_area`, with Sweden for Riksdagsmonitor, and puts the id of the analysis in `articles.provenance`, also on external analyses that are already published. Nothing else on them changes. The site and functions that are live before the release do not read the id, so they keep working, and it can stay in place after a rollback.
- `20261221090000_drafts_as_analysis.sql`: a piece by Claude gets the format `analysis` instead of `editorial`, also those that were written before.
- `20261222090000_party_attitudes.sql`: Torgny's attitude to the parties, changed in the tool. It adds the table `editorial.party_attitudes`, which is empty from the start, the right to change it, and the version on each draft. Every answer keeps its fields and gets new ones, and no article or draft is changed, so the site and functions that are live before the release keep working.
- `20261224090000_commons_images.sql`: images from Wikimedia Commons. It adds the column `lead_image_source_url` to both article tables, the table `editorial.image_help_runs`, whose cost counts in the drafts' budget, and the functions for `commons-images`. Every answer keeps its fields and gets the new one, and no row is changed, so the site and functions that are live before the release keep working. After a rollback of the site the credit is plain text again; the column can stay.
- `20261225090000_article_versions.sql`: earlier versions in the editor tool. It adds the function `editorial_versions`, which only reads the copies that are already kept. No table, row or existing function is changed, so the site and functions that are live before the release keep working, and it can stay in place after a rollback.
- `20261226090000_article_translations.sql`: the link between a translation and its original. It adds the table `editorial.article_translations`, which is empty from the start, three `editorial_*` functions, the function `article_translations`, which tells readers only about versions that are published, and a rule that a linked article keeps its language. `search_articles` keeps its form and now gives two linked, published versions as one hit. No article is changed, so the site and functions that are live before the release keep working. It can stay in place after a rollback. Existing links then still give one hit in search, but the older site does not show the way to the other language, and its tool cannot remove a link: an attempt to change the language of a linked article only says that it was not saved.
- `20261227090000_reader_language.sql`: two language versions as one article, in the reader's language. It adds the functions `language_versions` and `articles_for_reader`, and gives `search_articles` a last parameter, `p_reader_language`, that can be left out. No table or row is changed, so the site and function that are live before the release keep working. It can stay in place after a rollback: without a reader's language, everything answers as before.
- `20261228090000_article_corrections.sql`: reports of errors, and corrections beside the article. It adds the tables `editorial.article_reports`, `editorial.article_report_decisions` and `editorial.article_corrections`, which are empty from the start, five `editorial_*` functions, and the function `article_corrections`, which tells readers only about corrections of published articles. No existing table, row or function is changed, so the site and function that are live before the release keep working. It can stay in place after a rollback. What has been entered is then kept, but the older site does not show the corrections, and the older tool does not show the reports.
- `20261229090000_article_dates.sql`: when an article was first published and last updated. It adds only the function `article_dates`, which reads the times from `editorial.articles` and from the event `changes_published` in `editorial.article_events`, and answers only for articles that are public right now. The function `articles` and the preview in the tool both call it. It also applies to changes published before the release. No table, row or existing function is changed, so the site and function that are live before the release keep working, and it can stay in place after a rollback.
- `20261230090000_contact_messages.sql`: messages from the contact form. It adds the table `editorial.contact_messages`, which is empty from the start, four functions for `contact`, and the jobs `contact-retry` and `contact-delete`. No existing table, row or function is changed, so the site and functions that are live before the release keep working. Leave it in place after a rollback: messages that wait are still sent, and old ones still deleted.
- `20261231100000_contributor_entry.sql`: the terms for contributors, and links for a forgotten password. It adds the tables `editorial.terms_versions` and `editorial.terms_acceptances`, three columns, and the functions `access_forgot` and `contributor_accept_terms`, and changes the functions of `20261231090000_contributor_writing.sql`, which it is released together with. It stops with an error if the database may not end sign-ins. Leave both in place after a rollback.
- `20261231110000_contributor_decisions.sql`: what editors decide about contributors' texts, and contributors' profiles. It adds columns to `editorial.contributor_texts`, `editorial.review_records`, `editorial.articles` and `editorial.contributors`, and seven functions. It also adds `contributors.visible_from`, and changes the public read rule for contributors so that a profile is hidden until that time. Every profile that exists, and every one that the older tool adds, is visible at once, so the site and functions that are live before the release keep working. It is released together with the two before it. Leave it in place after a rollback.
- `20261231120000_contributor_pictures.sql`: contributors' own pictures, and deleting a draft. It adds the closed storage `contributor-pictures` with its rules, the table `editorial.picture_cleanings`, the job `pictures-clean`, two functions for contributors and four for the function `pictures`, and changes functions of the three before it, which it is released together with. It also adds rules that keep wide storage rules, such as another product's, away from these files. Existing files, articles and rules are not changed, so the site and functions that are live before the release keep working. Leave it in place after a rollback: the job goes on deleting files that nothing uses.
- `20261231130000_after_the_decision.sql`: e-mails about contributors' texts, and what happens when a text is taken down, archived or deleted. It adds the table `editorial.outgoing_mail`, one column in `editorial.contributor_texts`, two kinds in `editorial.review_records`, the jobs `mail-retry` and `mail-delete`, one function for contributors and three for the function `mail`, and changes functions of the four before it, which it is released together with. `editorial.article_removals` and `editorial.image_deletions` may now have rows without an editor. Torgny's own articles work as before. Leave it in place after a rollback.
- `20261231140000_leaving.sql`: removing a contributor's access and giving it back, and deleting for good what is not needed any more. It adds two columns in `editorial.contributors`, one in `editorial.outgoing_mail`, one kind in `editorial.review_records`, the table `editorial.cleaning_runs`, the jobs `texts-clean`, `people-clean` and `accounts-clean`, four functions for editors and four for the function `access`, and changes functions of the five before it, which it is released together with. `editorial_delete` gets a last parameter that can be left out. Torgny's own articles work as before, and Fulcrum's tables are only read. Leave it in place after a rollback: the nights go on deleting what the policy says.
- `20270101090000_published_changes.sql`: a contributor's change to a published text, which an editor publishes or sends back (US-0211). It adds the tables `editorial.text_changes` and `editorial.change_records`, three kinds in `editorial.outgoing_mail`, five functions for contributors and four for editors, and changes functions of the ones before it: the queue of e-mails, taking down, removing access, the nights and the rules for pictures. Readers see nothing of a change before it is published. Keep the file in a revert, or the release stops. The site before it works with it, and changes that wait are then not shown until the site is back.

`seed.sql` loads separate local-only rows for the database tests; it never runs in production.

## The `articles` function

One Edge Function serves all content. It takes a JSON `POST` body with an `action`, reads only published rows, and answers with snake_case JSON. Errors are `{ "error": "..." }` with 400 (bad request), 404 (not found) or 500 (internal, details only in the function log).

| Action | Body | Answer |
|---|---|---|
| `get` | `{ "action": "get", "slug": "..." }` | `{ "article": { ...row, "contributor": {...with article_count}, "pair": { "slug", "headline", "contributor_name" } \| null, "language_version": { "slug", "headline", "language" } \| null } }`, 404 for unknown or unpublished slugs. `language_version` is the same external analysis published in the other language. The article also has `"translation"`: `null`, or `{ "mark", "other": { "slug", "headline", "language" } \| null }`, where `mark` is `null` on the original and `other` is there only when it is published, and `"corrections"`: `[{ "what_changed", "why", "published_at" }]`, the newest first. `"first_published_at"` is the original date of an article that has been published again since, and `"changed_at"` the latest published change after `published_at`; otherwise they are `null`. `updated_at` also changes for technical reasons and is never shown to readers |
| `list` | `{ "action": "list", "section"?, "coverage"?, "format"?, "topic"?, "language"?, "contributor"?: slug, "limit"?: 1–24 (default 9), "offset"?: 0–10000 }` | `{ "articles": [summary...], "total": n }`, newest first. An article must match every filter given, and `total` counts the filtered list. An unknown topic gives an empty list. With a search text `"q"` (2–100 characters) only articles that match every word are listed, best match first: headline, then standfirst, topic, author and body, and the newest first when equal. Two linked language versions that both match are one hit, and each hit has `"other_language": { "slug", "language" } \| null`. `q` and `contributor` cannot be combined |
| `filters` | `{ "action": "filters", "section"?, "coverage"? }` | `{ "filters": { "formats", "coverage_areas", "topics", "languages" } }`: the values that published articles on that page have |
| `home` | `{ "action": "home" }` | `{ "home": { "lead", "big_question", "opposing": { "first", "second" } \| null, "notice", "eu_monitor", "contributor", "ad" } }`; each slot is the newest published item of its kind, or `null`. `ad` is the newest one placed on the homepage whose period includes now |
| `contributor` | `{ "action": "contributor", "slug": "..." }` | `{ "contributor": {...with article_count} }`, 404 if unknown |
| `contributors` | `{ "action": "contributors" }` | `{ "contributors": [...with article_count] }` |
| `search_contributors` | `{ "action": "search_contributors", "q": "..." }` | `{ "contributors": [...with article_count] }`: up to three whose name, role or topics match every word, hits in the name first |
| `related` | `{ "action": "related", "slug": "..." }` | `{ "related": { "articles": [summary...], "contributors": [...] } }`: up to three articles, the same topic first and then the same contributor, without the article itself, its opposing article and its other language version; and up to three other contributors on the same topic. 404 for unknown or unpublished slugs |
| `saved` | `{ "action": "saved", "slugs": ["...", ...] }`: 1 to 50 | `{ "saved": [{ "slug", "versions": [slug...], "article": summary }] }`, in any order: one for each asked article that is public. `versions` holds the asked address and that of its other language version when it is public, and `article` is in the reader's language when there is such a version. An address that is unknown, unpublished, archived or deleted is left out, without saying which |

Every action except `get` and `filters` also takes `"reader_language"?: "sv" | "en"`, the language that the reader has the site in. Two published language versions of an article then count and are shown as one, in that language, when both match. An article that only exists in the other language is still there. In `list` it has no effect together with the filter `language`. In `related`, articles in the reader's language come first. In `home`, each side of the opposing views is in the reader's language when there is such a version. A search joins linked articles only, not the two languages of an external analysis. Any other value gives 400, and without the field the answers are as described above.

Search matches the beginning of words and, in the article's own language, their inflected forms. The search text and the reader's language are never written to the function log: when a search fails, only the error's code is logged, because the error itself can quote the request (US-1002). The privacy policy depends on this.

A reader's saved articles (US-0106) are not in the database. The list is in the reader's own browser, in `localStorage` under `torgny.readingList`: for each article its address, that of the other language version when it is known, and the headline with its language. When the reader opens `/laslista`, the site sends the addresses to the action `saved`, without anything that points out the reader. The function stores nothing and never writes the addresses to its log. It reads the articles with an ordinary request to the database's API, so the addresses are in the request that Supabase's own API log can record. Release the function before the site: with an older function, `/laslista` shows an error with a retry, and nothing is removed from the list.

The request logic lives in `functions/_shared/articleHandler.ts` and is unit tested with Vitest; `functions/articles/index.ts` only wires it to the database. The Cypress tests and the Lighthouse check run the same handler over sample data (`cypress/fixtures/site.ts`, `scripts/articles-stub-server.ts`), so they need no running Supabase.

## Release and rollback

A release applies the migrations, then deploys the function, then the site, so each step must work with the older version of the next.

- **New formats wait for the site.** Give no article one of the five formats added in `20261215120000_finish_partial_stories.sql` until the new site is live. The site before it fails on a format it does not know, and takes the whole list down with it.
- **Roll back the site first, then the function.** The new site needs the new function, also for search and related content. If an article already has a new format, change its format before rolling back the site. The migration can stay: the older function and site work with it.
- **If the site before the editor tool is rolled back to,** it shows the marks for bold, italics, links and lists as plain symbols. Nothing is lost, and they look right again with the newer site. There is no tool in the older site, so nothing can be edited until then.
- **Take down published external analyses before rolling back to the site before `20261218090000_analysis_review.sql`.** That site cannot show an article without a contributor. Leave the migration in place: decisions, marks and received analyses stay.
- **Take down published articles written with the help of AI before rolling back to the site before `20261219090000_perspective_drafts.sql`.** That site would show them without saying how they are written. Leave the migration in place: drafts, costs and the link to the analysis stay.
- **After the release of `20261222090000_party_attitudes.sql`, no draft can be written until the attitudes to the parties are saved in the tool.** Give the product owner the right to change them, and let the product owner choose and save all eight. If the functions are rolled back, the older `write-draft` uses the attitudes that were in its own code. Leave the migration in place: the saved versions stay.
- **Leave the editor tool's migration in place.** The read rule it changed is what hides scheduled articles: putting the old rule back would show them at once. Drafts and old versions are only in the schema `editorial`, so never drop it without a backup.
- **The contact form and version 2 of the privacy policy go together.** Both are in the site, so they are released and rolled back at the same time. Messages that have already been received are still kept for 12 months after a rollback, although version 1 of the policy does not say so.
- **Claps and version 4 of the privacy policy go together** in the same way. Roll back the site first: the older site has no icon. The functions after it can be rolled back or left, and the older ones work with the migration. Leave the migration in place: the claps that readers have given stay, and the job goes on deleting the addresses' counts.

## Tests

`supabase start` then `supabase test db` runs the pgTAP tests in `tests/` against the migrations and `seed.sql`: drafts, unpublished ads and ads outside their period stay hidden from the public role, the public role cannot write, every homepage format and every section has published sample content, the filter options come from published articles only, search finds and ranks published articles and contributors and never a draft, and the content rules (published needs a section, only opposing views pair, https ad links, an ad ends after it starts) hold. `editor_tool.test.sql` shows that a visitor, an account that is not an editor and a removed editor can neither read nor change editorial content. `source_analyses.test.sql` and `analysis_review.test.sql` do the same for analyses: receiving, deciding, marking, publishing, and what readers may see. `perspective_drafts.test.sql` does it for drafts: asking, writing, the budget, the flags and publishing. `analysis_languages.test.sql` tries the coverage area of a source and the id that joins the two languages of an analysis. `party_attitudes.test.sql` shows who can read and change the attitudes to the parties, that versions are kept, and that readers never get them. Its attitudes are invented. `commons_images.test.sql` tries the Commons page of a lead image from save to publication, who may call the functions of `commons-images`, and that AI help with images counts in the budget. `article_versions.test.sql` tries which versions of an article are kept, and that only editors can read them. `reader_language.test.sql` tries that two language versions are listed, counted and found as one, in the reader's language, and that one that is not public never hides the other. `article_dates.test.sql` tries what counts as an update of an article, and that readers get only the times, and only of public articles. `contact_messages.test.sql` tries who can reach the messages from the contact form, that a repeated one is saved once, the limits, the new attempts, the alert and the deletion. `contributor_writing.test.sql` tries who can call each function for contributors, the links, the limit for invitations, saving and submitting, and that no function that editors had before can reach a contributor's article. `contributor_entry.test.sql` tries the terms, whose account an invitation belongs to, links for a forgotten password, and that earlier sign-ins end when a new one is chosen. `after_the_decision.test.sql` tries which decision gives which e-mail, the three limits, the new attempts, taking down, going on with a text and deleting it, and who can call each function. `leaving.test.sql` tries what happens to a text in every state when its writer loses access, that nothing goes a day too early or after access was given back, which accounts are kept, and who can call each function. `article_claps.test.sql` tries who can call each function for claps, the limits for a reader and for an address, that a repeated call counts once, the shared total and switch of two language versions, and that no address's count gets 24 hours old. No test calls the AI service, Wikimedia or Resend. This needs Docker.

`npm run test:integration` then runs the editor tool's own code against the same local Supabase, with sign-in and file storage. CI runs both.
