# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds contributor publishing, debate, published political analyses, membership and advertising. What exists today is the public reading site, an editor tool, the automatic receipt of analyses from Riksdagsmonitor, and a way for editors to judge and publish them.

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
- A list of contributors and a profile page for each.
- An About page with Torgny's outlook, an explanation of the labels, and one contact e-mail address.
- An interface in Swedish or English, remembered on the device. Articles always stay in the language they were written in.
- Torgny's own image look, applied automatically to ordinary photos.
- An editor tool in Swedish and English, with working versions, scheduling, image upload and a warning when somebody else has saved the same article.
- Analyses from Riksdagsmonitor: received when the source announces them, or at the hourly read. Editors can list, search and read them with their documents, evidence and corrections, and link them to articles. If a source withdraws an analysis, the articles linked to it are flagged.
- Decisions on analyses: an editor holds, selects, rejects or asks for further review of one version, and can mark a reference as unavailable. A selected version can be published unchanged, in Swedish, English or both, as one article per language.
- Sources for readers: a published analysis says before the text that it is written with AI by its source and chosen by an editor, and lists its source, dates, version, documents and references after it. An article of Torgny's own lists the analyses it builds on.
- Link previews with the page's own title, text and image when an address is shared.

Nothing on the site is marked as coming soon. Features that do not exist are not shown.

The list of analyses stays empty until Riksdagsmonitor's own feed is live. The epic says that no analysis had been published on 2026-12-16. Nothing is received from EU Parliament Monitor.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series |
| Series | Only a format today. Nothing names a series or groups its parts. |
| Section | A tag that places an article in the navigation. An article can have several. |
| Coverage area | What the content is about: Europe, Sweden or the world. Optional, and independent of language and section. There is no value for the European Parliament. The Sverige page lists by coverage area, the EU page by section. |
| Topic | One optional free-text subject per article, compared exactly as written |
| Origin | Where the content comes from: editorial, contributor, external analysis or sponsored. Shown to readers as a label; on cards, editorial pieces have none. |
| External analysis | Political analysis made with AI outside Torgny's editorial team, published unchanged. Its source is its author, and it has no contributor. |
| Source | Another site that Torgny receives analyses from. Riksdagsmonitor is the only one. |
| Source analysis | An analysis as it was received from a source, before any editorial decision. Only editors can see it. |
| Version | One state of a source analysis. The source names it, and Torgny keeps every version. |
| Status of an analysis | What the source has done: new, corrected or withdrawn. It says nothing about what Torgny thinks of the analysis. |
| Decision | What an editor has decided about one version of an analysis: selected, held, needs review or rejected. A new version has none. |
| Provenance | The sources that readers see, copied to the article when it is published |
| Evidence | What the source's AI specialists found, how sure they were, and which sources they cite |
| Link | An editor's note that an article builds on an analysis. Readers see it once the article is published or published again. |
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
- The labels for sponsored articles and external analyses can be neither set nor removed in the tool.
- A copy of every published version is kept, with who published it and when.
- Articles, contributors and images cannot be deleted in the tool.
- Only an opposing view can be paired, and never with itself.
- Every article has one language, and one contributor unless it is an external analysis. Readers cannot see that two articles are language versions of the same thing. For an analysis, only the tool knows.
- An analysis can be published only if an editor has selected that version, it is the latest one and the source has not withdrawn it. It cannot be scheduled, and its text, language, format and source cannot be changed.
- An analysis needs no coverage area to be published. Without one it is missing on the Sverige page and under the coverage filter.
- An analysis is never the lead story on the homepage by itself.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers.
- Receiving, correcting or withdrawing an analysis never changes or publishes an article.
- Only analyses with a text in Swedish or English are received.
- What a source did not give is shown as not given. Nothing is filled in.
- A received analysis is never deleted, and neither are its earlier versions.

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions.

| Status on 2026-12-16 | Stories |
|---|---|
| Deployed | US-0101, US-0102, US-0105, US-0110, US-0111, US-0205, US-0403, US-0501, US-0502, US-0506, US-0603, US-0701, US-0703, US-0704, US-0710, US-0901 |
| In progress, partly live | US-0401 (accounts and sign-in), US-0605 (roles), US-0609 (versions) |
| Planned in the list, but mostly built | US-0705 (language versions of an analysis), US-0706 (Swedish and European coverage) |

Everything else is a planned draft that has not been reviewed. Corrections (US-0108, US-0607), sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on the editor tool. Terms, privacy information and records of personal data (US-1001, US-1002, US-1006) are also only planned. The only accounts are those of editors.

### Analyses from other sites

Receiving (US-0710), showing them to editors (US-0701), deciding and publishing (US-0704) and sources for readers (US-0703) are live. One part of US-0710 is not met: cited votes are not stored, because the source's feed does not list them.

What remains of the two stories about language and coverage:

- **US-0705**: readers cannot go from one language version of an analysis to the other, and nothing tells them that the two are the same analysis. Original language and translation status are not known, because the source's feed does not give them.
- **US-0706**: an analysis gets no coverage area when it is prepared. Whether the EU page with the coverage filter is enough for European coverage is a product choice.

Planned after that: comparing versions (US-0707), how current an analysis is (US-0708), source problems (US-0709), and Torgny's own perspective drafts (US-0711, US-0712). Linking translations of Torgny's own articles is US-0103.

Decided by the product owner:

- 2026-12-14: perspective pieces are written in Torgny, and Riksdagsmonitor publishes only its neutral analysis.
- 2026-12-15: a correct notification that is repeated within five minutes is accepted and changes nothing. Later it is refused as too old.
- 2026-12-15: every analysis needs a recorded decision by an editor before it is published. Any editor can decide, and the same editor may publish. A decision applies to the version that was read.
- 2026-12-15: every published analysis says before the text that it is written with AI by its source, and that an editor has chosen it.

Still open:

- What information about a source is required before an analysis can be published.
- How editors compare versions, and what readers are told after a correction or a withdrawal.
- How AI-written perspective pieces are labelled.
