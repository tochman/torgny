# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds contributor publishing, debate, membership and advertising. What exists today is the public reading site, an editor tool, and the automatic receipt of analyses from Riksdagsmonitor, which editors can review and publish.

## Who uses it today

| Person | What they can do |
|---|---|
| Reader | Read and search everything that is published, without an account |
| Editor | Sign in at `/redaktion` to write, preview, schedule, publish, change and take down articles, to add and change contributors, and to read received analyses, decide about them, publish them and link them to articles. Every editor can do everything. |
| Administrator of Supabase | Add and remove editors, enter ads, recover old texts, add sources and their secrets, and change anything directly in the database |

Contributors, moderators, members and advertisers appear in the epics but have nothing to use yet.

## What works today

- A homepage filled automatically with the newest item of each kind: lead analysis, big question, two opposing views, notice, EU monitor, a contributor and an ad.
- Six listing pages: five sections (Politik, EU, Analys, Debatt, Idéer) and Sverige, which lists by coverage area. They can be filtered by format, coverage area, topic and language, nine articles at a time.
- Search across articles and contributors, with the same filters for the articles.
- Article pages with byline, date, reading time, language, images with credit, an author presentation, and a link to the other side of an opposing pair. Below the article: up to three related articles and up to three contributors who write about the same topic.
- Labels that show the format of an article and whether it is by a contributor, an external analysis or sponsored.
- On an external analysis: a statement before the text about who wrote it with AI and who chose to publish it, and a box with its source, dates, version, documents and the sources behind its findings. On an article of Torgny's own that builds on analyses: a box that names them.
- A list of contributors and a profile page for each.
- An About page with Torgny's outlook, an explanation of the labels, and one contact e-mail address.
- An interface in Swedish or English, remembered on the device. Articles always stay in the language they were written in.
- Torgny's own image look, applied automatically to ordinary photos.
- An editor tool in Swedish and English, with working versions, scheduling, image upload and a warning when somebody else has saved the same article.
- Analyses from Riksdagsmonitor: received when the source announces them, or at the hourly read. Editors can list, search and read them with their documents, evidence and corrections, record decisions, mark addresses that no longer work, publish a selected analysis unchanged, and link analyses to articles. If a source withdraws an analysis, the articles linked to it are flagged.

Nothing on the site is marked as coming soon. Features that do not exist are not shown.

The first analyses arrived on 2026-12-16. None has been published yet. Nothing is received from EU Parliament Monitor. Nothing at Torgny writes text with AI.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series |
| Series | Only a format today. Nothing names a series or groups its parts. |
| Section | A tag that places an article in the navigation. An article can have several. |
| Coverage area | What the content is about: Europe, Sweden or the world. Optional, and independent of language and section. There is no value for the European Parliament. The Sverige page lists by coverage area, the EU page by section. |
| Topic | One optional free-text subject per article, compared exactly as written |
| Origin | Where the content comes from: editorial, contributor, external analysis or sponsored. Shown to readers as a label; on cards, editorial pieces have none. |
| External analysis | Political analysis made with AI outside Torgny's editorial team and published unchanged. Its author is its source, not a contributor. |
| Source | Another site that Torgny receives analyses from. Riksdagsmonitor is the only one. |
| Source analysis | An analysis as it was received from a source. Only editors can see it, until one of them publishes it. |
| Version | One state of a source analysis. The source names it, and Torgny keeps every version. |
| Status of an analysis | What the source has done: new, corrected or withdrawn. It says nothing about what Torgny thinks of the analysis. |
| Decision | What an editor thinks of one version of an analysis: held, selected, rejected or needs further review. A new version has no decision. |
| Evidence | What the source's AI specialists found, how sure they were, and which sources they cite |
| Provenance | The sources that readers see on an article, copied when it is published |
| Link | An editor's note that an article builds on an analysis. Readers see it when the article is published after that. |
| Perspective piece | Torgny's own opinion, built on a source analysis (US-0711). Planned: none exists. |
| Editorial line | The written document with Torgny's outlook and attitude to each party, which shall guide perspective pieces. Not written yet. |
| Contributor | A writer or a desk, with one language for the profile text. Editorial pieces belong to the desk "Torgnys redaktion". A contributor is not a user account. |
| Editor | A person with an account who has been added by an administrator. An account alone gives no access. |
| Opposing pair | Two opinion pieces that answer the same question differently |
| Working version | The text that editors see and change. Readers see the published version until the changes are published. |
| Draft, scheduled, published | The states of an article. A published article can also have changes that are not published. Unpublishing means going back to draft. |

## Business rules in force

- Only published articles whose time has come can be read by the public, and only published ads within their start and end time.
- A published article needs a date and at least one section. An article with a future date is scheduled and becomes public by itself.
- The tool also requires a headline, text, language, contributor, valid links and images, and alt text for every image. A missing photo credit is only pointed out.
- An article's address is locked from its first publication.
- Editors can neither set nor remove the labels for sponsored articles and external analyses. The second comes by itself when an analysis is prepared for publication.
- A copy of every published version is kept, with who published it and when.
- Articles, contributors and images cannot be deleted in the tool.
- Only an opposing view can be paired, and never with itself.
- Every article has one language, and one contributor unless it is an external analysis. The two languages of an external analysis link to each other. Two language versions of Torgny's own articles are not connected.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers.
- Receiving, correcting or withdrawing an analysis never changes or publishes an article.
- An external analysis is published only after an editor has selected that very version, unchanged, and never on a schedule. A newer version or a withdrawal stops it until there is a new decision.
- Any editor can decide, and the same editor may publish. Every decision is kept. A rejection must have a note.
- An external analysis is never the lead story by itself.
- Only analyses with a text in Swedish or English are received.
- What a source did not give is shown as not given. Nothing is filled in.
- A received analysis is never deleted, and neither are its earlier versions.

An article of Torgny's own can build on any analysis, also one that is undecided, rejected or withdrawn. No rule stops its publication.

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions.

| Status on 2026-12-16 | Stories |
|---|---|
| Deployed | US-0101, US-0102, US-0105, US-0110, US-0205, US-0403, US-0501, US-0502, US-0506, US-0603, US-0701, US-0703, US-0704, US-0710, US-0901 |
| In progress, partly live | US-0401 (accounts and sign-in), US-0605 (roles), US-0609 (versions) |
| In progress, just started | US-0711 (perspective pieces) |

Everything else is a planned draft that has not been reviewed. Corrections (US-0108, US-0607), sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on the editor tool. Terms, privacy information and records of personal data (US-1001, US-1002, US-1006) are also only planned. The only accounts are those of editors.

### Analyses from other sites

Receiving (US-0710), showing to editors (US-0701), provenance (US-0703) and review (US-0704) are live. One part of US-0710 is not met: cited votes are not stored, because the source's feed does not list them. EPIC-07 notes that they can be found through the cited committee reports.

Planned after that: language versions (US-0705), comparing versions (US-0707), how current an analysis is (US-0708) and source problems (US-0709).

### Perspective pieces

US-0711 asks for a job that writes a draft opinion piece from a source analysis and its evidence, guided by the editorial line. US-0712, planned, adds two independent reviewers. What exists to build on is in `architecture.md`, under "What a Perspective Draft Can Build On".

Decided by the product owner:

- 2026-12-14: perspective pieces are written in Torgny, and Riksdagsmonitor publishes only its neutral analysis. Such a piece is Torgny's editorial content, not an external analysis.
- 2026-12-15: a correct notification that is repeated within five minutes is accepted and changes nothing. Later it is refused as too old.
- 2026-12-15: an AI agent writes the piece, guided by a matrix of Torgny's attitude to each party. The example given: SD very negative, C negative, S neutral leaning negative, L negative, V neutral, MP neutral. M and KD are not set. The final matrix is settled when the editorial line is written.

What Torgny says about its outlook today is short: a social-liberal magazine that believes in the freedom of the individual, a strong democracy and an open Europe, with opinionated editorials and room for those who disagree (the About page). No text gives an attitude to any party.

### Still open

- Who writes and owns the editorial line.
- Whether a perspective piece is labelled as AI-made. EPIC-07 points to Article 50(4) of the AI Act.
- Which types of analysis get a perspective piece, and how many per day or week.
- What information about a source is required before an analysis can be published.
- How editors compare versions, and what readers are told after a correction or a withdrawal.
- What to do when a cited source cannot be opened or turns out to be wrong.
