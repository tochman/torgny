# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds contributor publishing, debate, political analysis feeds, membership and advertising. What exists today is the public reading site, an editor tool, and a feed that receives analyses from Riksdagsmonitor for the editors.

## Who uses it today

| Person | What they can do |
|---|---|
| Reader | Read and search everything that is published, without an account |
| Editor | Sign in at `/redaktion` to write, preview, schedule, publish, change and take down articles, to add and change contributors, and to read received analyses and link articles to them. Every editor can do everything. |
| Administrator of Supabase | Add and remove editors, enter ads, recover old texts, add sources of analyses, and change anything directly in the database |

Contributors, moderators, members and advertisers appear in the epics but have nothing to use yet.

## What works today

- A homepage filled automatically with the newest item of each kind: lead analysis, big question, two opposing views, notice, EU monitor, a contributor and an ad.
- Six listing pages: five sections (Politik, EU, Analys, Debatt, Idéer) and Sverige, which lists by coverage area. They can be filtered by format, coverage area, topic and language, nine articles at a time.
- Search across articles and contributors, with the same filters for the articles.
- Article pages with byline, date, reading time, language, images with credit, an author presentation, and a link to the other side of an opposing pair. Below the article: up to three related articles and up to three contributors who write about the same topic.
- Labels that show the format of an article and whether it is by a contributor, an external analysis or sponsored.
- A list of contributors and a profile page for each.
- An About page with Torgny's outlook, an explanation of the labels, and one contact e-mail address.
- An interface in Swedish or English, remembered on the device. Articles always stay in the language they were written in.
- Torgny's own image look, applied automatically to ordinary photos.
- An editor tool in Swedish and English, with working versions, scheduling, image upload and a warning when somebody else has saved the same article.
- Analyses from Riksdagsmonitor, received automatically with their evidence. Editors see a list, read each one, and link articles to it. An article is flagged when an analysis it builds on is withdrawn.

Nothing on the site is marked as coming soon. Features that do not exist are not shown.

A shared link has no preview of its own yet: every address gives social platforms the same general title and description, and no image. US-0111 is to change that.

Nothing is received from EU Parliament Monitor yet.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series |
| Series | Only a format today. Nothing names a series or groups its parts. |
| Section | A tag that places an article in the navigation. An article can have several. |
| Coverage area | Europe, Sweden or the world |
| Topic | One optional free-text subject per article, compared exactly as written |
| Origin | Where the content comes from: editorial, contributor, external analysis or sponsored. Shown to readers as a label; on cards, editorial pieces have none. |
| External analysis | Political analysis made with AI outside Torgny's editorial team. The label exists, but no such article can be made in the tool. |
| Source analysis | An analysis as it was received from a source such as Riksdagsmonitor, before any editorial decision. Every version is kept. Readers never see it. |
| Source | A site that Torgny receives analyses from |
| Withdrawn | The source has taken back an analysis. Articles linked to it are flagged until an editor has handled it. Nothing is unpublished automatically. |
| Contributor | A writer or a desk, with one language for the profile text. Editorial pieces belong to the desk "Torgnys redaktion". A contributor is not a user account. |
| Editor | A person with an account who has been added by an administrator. An account alone gives no access. |
| Opposing pair | Two opinion pieces that answer the same question differently |
| Working version | The text that editors see and change. Readers see the published version until the changes are published. |
| Draft, scheduled, published | The states of an article. A published article can also have changes that are not published. Unpublishing means going back to draft. |
| Link preview | The card with title, summary and image that a social platform or chat app shows for a shared link |

## Business rules in force

- Only published articles whose time has come can be read by the public, and only published ads within their start and end time.
- A published article needs a date and at least one section. An article with a future date is scheduled and becomes public by itself.
- The tool also requires a headline, text, language, contributor, valid links and images, and alt text for every image. A missing photo credit is only pointed out.
- An article's address is locked from its first publication.
- The labels for sponsored articles and external analyses can be neither set nor removed in the tool.
- A copy of every published version is kept, with who published it and when.
- Articles, contributors and images cannot be deleted in the tool.
- Only an opposing view can be paired, and never with itself.
- Every article has one language and one contributor. Two language versions of the same article are not connected.
- Receiving an analysis never publishes anything and never changes an article.
- Only analyses with a text in Swedish or English are received.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers.

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions.

| Status on 2026-12-15 | Stories |
|---|---|
| Deployed | US-0101, US-0102, US-0105, US-0110, US-0205, US-0403, US-0501, US-0502, US-0506, US-0603, US-0901 |
| Done, not marked as deployed | US-0701 and US-0710 (analyses from Riksdagsmonitor) |
| In progress, partly live | US-0401 (accounts and sign-in), US-0605 (roles), US-0609 (versions) |
| In progress, nothing live yet | US-0111 (link previews) |

Everything else is a planned draft that has not been reviewed. Corrections (US-0108, US-0607), sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on the editor tool. Terms, privacy information and records of personal data (US-1001, US-1002, US-1006) are also only planned. The only accounts are those of editors.

### Link previews

US-0111 covers Facebook, Messenger, WhatsApp, LinkedIn, X, Bluesky, Slack and iMessage. US-0206 (contributors share their work) builds on it, and US-0109 can later supply the processed image.

Decided by the product owner on 2026-12-15:

- The preview image is the article's lead image as it is, without text or logo.
- A page without its own image uses a common image: the white wordmark on a dark background with a little signal orange, as in `docs/design/visual-identity.md`.
- Sponsored material, external analyses and contributor articles are labelled in the preview's title, with the same words as on the site and in the article's language.

### Analyses from Riksdagsmonitor

US-0710 receives and stores them, and US-0701 shows them to editors with their status. The stories around them are planned: EU Parliament Monitor (US-0702), provenance for readers (US-0703), the editorial decision (US-0704), comparing versions (US-0707), source problems (US-0709), and Torgny's own perspective drafts (US-0711, US-0712).

Decided by the product owner: perspective pieces are written in Torgny, and Riksdagsmonitor publishes only its neutral analysis (2026-12-14). A correct notification that is repeated within five minutes is accepted and changes nothing; after that it is refused as too old (2026-12-15).

Cited votes are not stored, because the feed does not list them.

Undecided for the product: what information about a source is required, which analyses a person must review, what a withdrawal should lead to beyond the flag, and how AI-made text is labelled for readers.
