# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds contributor publishing, debate, membership and advertising. What exists today is the public reading site, an editor tool, the automatic receipt of analyses from Riksdagsmonitor, which editors can review and publish, and a writer that drafts Torgny's own opinion pieces from them with AI.

## Who uses it today

| Person | What they can do |
|---|---|
| Reader | Read and search everything that is published, without an account |
| Editor | Sign in at `/redaktion` to write, preview, schedule, publish, change, take down, archive and restore articles, to compare an article with its earlier versions and put one back, to link a translation to its original, to find images on Wikimedia Commons, to add and change contributors, to enter reports of errors and publish corrections, and to read received analyses, decide about them, publish them, link them to articles and ask for a draft from a selected one. Every editor can do all of this. An editor who has been given the right can also change the attitudes to the parties. |
| Administrator in the tool | An editor with the administrator right (US-0612). Can also delete an archived article permanently. |
| Administrator of Supabase | Add and remove editors, give and take away the administrator right and the right to change the attitudes, enter ads, add sources and their secrets, set the budget and the key for drafts, and change anything directly in the database |

A visitor can also write to the editors with the form on the About page (US-1013), without an account.

Contributors, moderators, members and advertisers appear in the epics but have nothing to use yet. A person who writes for Torgny today sends an idea or a text by e-mail, and an editor enters it. What exists that contributor publishing (US-0201, in progress since 2026-12-30) would touch is under "Contributor publishing" below.

## What works today

- A homepage filled automatically with the newest item of each kind: lead analysis, big question, two opposing views, notice, EU monitor, a contributor and an ad.
- Six listing pages: five sections (Politik, EU, Analys, Debatt, Idéer) and Sverige, which lists by coverage area. They can be filtered by format, coverage area, topic and language, nine articles at a time.
- Search across articles and contributors, with the same filters for the articles.
- Article pages with byline, date, reading time, language, images with credit, an author presentation, and a link to the other side of an opposing pair. Below the article: up to three related articles and up to three contributors who write about the same topic.
- Labels that show the format of an article and whether it is by a contributor, an external analysis or sponsored.
- On an external analysis: a statement before the text about who wrote it with AI and who chose to publish it, a link to the same analysis in the other language when that is published, and a box with its source, dates, version, documents and the sources behind its findings. On an article of Torgny's own that builds on analyses: a box that names them. On one that was drafted with AI, also a statement before the text: Torgny's opinion, written with the help of AI, with a link to the editorial line.
- An invitation to write for Torgny at `/skribenter`, with an e-mail link (US-0213), and a profile page for each contributor. No page lists all contributors.
- A reading list of saved articles, kept in the reader's own browser (US-0106).
- An About page with Torgny's outlook, an explanation of the labels, and a contact section with the company, one e-mail address (US-1007) and a form for writing to the editors (US-1013). It links to the page with the editorial line, `/redaktionell-linje`.
- A site in Swedish or English. The reader's choice is remembered on the device. Without a choice it is English when the browser asks for English and not Swedish, and otherwise Swedish; search engines always get Swedish. Articles keep the language they were written in, and of two language versions the one in the reader's language is shown.
- Going between an article and its translation, with a line that says how the translation was made, and one search hit for the two (US-0103).
- Corrections: a line by an article's date and the correction below the text, and a link on every article to report an error by e-mail (US-0607).
- By an article's date, when it was last updated, and when it was first published if it has been published again (US-0108).
- Torgny's own image look, applied automatically to ordinary photos.
- Link previews: shared links to articles and contributors show their title, text and image, since 2026-12-29 also when a service asks for only a part of the page, as Facebook does (US-0002).
- An editor tool in Swedish and English, with working versions, scheduling, image upload and a warning when somebody else has saved the same article. It was redesigned as a whole in US-0613.
- Earlier versions of an article: every published version can be compared with the text in the form and put back in it (US-0609), see below.
- Archiving, restoring and permanent deletion of articles (US-0612), see below.
- A search for images on Wikimedia Commons in the tool, with credit filled in, and AI help with search words and alt text (US-0614).
- Analyses from Riksdagsmonitor: received when the source announces them, or at the hourly read. Editors can list, search and read them with their documents, evidence and corrections, record decisions, mark addresses that no longer work, publish a selected analysis unchanged, and link analyses to articles. If a source withdraws an analysis, the articles linked to it are flagged.
- Perspective pieces: an editor asks for a draft from a selected analysis, in Swedish or English. Claude writes it in the background. The editor sees every factual claim with what it rests on, changes the text and decides whether to publish. A new version of the analysis flags the piece.
- Attitudes to the parties in the tool, at `/redaktion/partier` (US-0713): every editor sees every version with who saved it; an editor with the right saves a new one, which applies from the next draft.
- A privacy policy in Swedish and English at `/integritetspolicy`, linked from the footer, the menu and the invitation to write (US-1002), see below.

Nothing on the site is marked as coming soon. Features that do not exist are not shown.

The site has no terms and no page about cookies (US-1001, US-1003); the privacy policy says what is stored in the browser. The company behind Torgny is named in the contact section and in the privacy policy.

The first analyses arrived on 2026-12-16, and the first perspective piece was written and published the same day. Nothing is received from EU Parliament Monitor.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series |
| Series | Only a format today. Nothing names a series or groups its parts. |
| Section | A tag that places an article in the navigation. An article can have several. |
| Coverage area | What the content is about: Europe, Sweden or the world. Optional, and independent of language and section. There is no value for the European Parliament. The Sverige page lists by coverage area, the EU page by section. |
| Topic | One optional free-text subject per article, compared exactly as written |
| Origin | Where the content comes from: editorial, contributor, external analysis or sponsored. Shown to readers as a label; on cards, editorial pieces have none. Not the same as the original of a translation. |
| External analysis | Political analysis made with AI outside Torgny's editorial team and published unchanged. Its author is its source, not a contributor. |
| Source | Another site that Torgny receives analyses from. Riksdagsmonitor is the only one. |
| Source analysis | An analysis as it was received from a source. Only editors can see it, until one of them publishes it. |
| Version (of an analysis) | One state of a source analysis. The source names it, and Torgny keeps every version. |
| Kept version (of an article) | The copy of an article that is made each time it is published, scheduled or updated. It has no number. Not the same as a version of an analysis. The tool calls it "tidigare version". |
| Language version | The same content in another language, as an article with its own address |
| Translation, original | The two sides of a link between Torgny's own articles. External analyses are never called this, since Torgny does not know which came first. |
| Mark (of a translation) | How it was made: by machine, reviewed by the editors, or approved by the author. Readers see it. An editor vouches for it. |
| Interface language | The reader's choice for menus, labels and dates. Not the same as an article's language, and not a preference for articles. |
| Status of an analysis | What the source has done: new, corrected or withdrawn. It says nothing about what Torgny thinks of the analysis. |
| Decision | What an editor thinks of one version of an analysis: held, selected, rejected or needs further review. A new version has no decision. |
| Evidence | What the source's AI specialists found, how sure they were, and which sources they cite |
| Provenance | The sources that readers see on an article, copied when it is published |
| Link | An editor's note that an article builds on an analysis. Readers see it when the article is published after that. |
| Perspective piece | Torgny's own opinion, drafted with AI from one version of an analysis and published by an editor (US-0711). It has the format analysis and the origin editorial. |
| Editorial line | The approved text with Torgny's outlook, which guides perspective pieces. Readers see it. It has a version number and names no party. |
| Attitudes to the parties | How Torgny leans towards each of the eight parties in the Riksdag, on a seven-step scale. Stored in the database with a version of their own, saved by editors with the right to do it, and given to the writer. Readers never see them. |
| Claim | A fact in a draft, with the documents and findings it rests on. One without support is marked for the editor. |
| Budget | The highest cost of drafts and image help in a calendar month, 10 US dollars when last checked |
| Contributor | A writer or a desk, with one language for the profile text. Editorial pieces belong to the desk "Torgnys redaktion". A contributor is not a user account. |
| Editor | A person with an account who has been added by an administrator. An account alone gives no access. |
| Contribution | A text by a contributor. Today it is an ordinary article with the origin "contributor", entered by an editor. |
| Opposing pair | Two opinion pieces that answer the same question differently |
| Working version | The text that editors see and change. Readers see the published version until the changes are published. |
| Draft, scheduled, published | The states of an article. A published article can also have changes that are not published. Unpublishing means going back to draft. |
| Archived | A mark on an article, not a state. An archived article is a draft that cannot be changed until it is restored. |
| Correction | Torgny's own text to readers about what was wrong in an article and has changed. Called "rättelse till läsarna" in the tool. Not the same as a source's correction of an analysis. |
| Report | What somebody has said is wrong in an article, entered by an editor. Readers never see it. The tool calls it "anmälan". |
| Restore | To take an article out of the archive. Bringing back an earlier version is called "Lägg tillbaka den här versionen" in the tool. |
| Data controller | The legal person that decides why and how personal data are handled, "personuppgiftsansvarig". Torgny's is Auctum Solutions AB, according to the privacy policy. Not the same as the responsible publisher, "ansvarig utgivare", who is not appointed either. |

## Business rules in force

- Only published articles whose time has come can be read by the public, and only published ads within their start and end time.
- A published article needs a date and at least one section. An article with a future date is scheduled and becomes public by itself.
- The tool also requires a headline, text, language, contributor, valid links and images, and alt text for every image. A missing photo credit is only pointed out.
- An article's address is locked from its first publication, and no two articles share an address, in the working versions or among the published ones. The address of a deleted article is never used again.
- Editors can neither set nor remove the labels for sponsored articles and external analyses. The second comes by itself when an analysis is prepared for publication.
- A copy of every published version is kept, with who published it and when, until the article is deleted permanently. Saved changes that were never published have no copy.
- Contributors cannot be deleted in the tool. Images are deleted only together with a permanently deleted article, and only when nothing else uses them.
- Only an opposing view can be paired, and never with itself.
- Every article has one language, and one contributor unless it is an external analysis. The two languages of an external analysis link to each other by themselves. An editor links two of Torgny's own articles, which must be in different languages and keep them while they are linked.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers.
- Receiving, correcting or withdrawing an analysis never changes or publishes an article.
- An external analysis is published only after an editor has selected that very version, unchanged, and never on a schedule. A newer version or a withdrawal stops it until there is a new decision.
- Any editor can decide, and the same editor may publish. Every decision is kept. A rejection must have a note.
- An external analysis is never the lead story by itself.
- Only analyses with a text in Swedish or English are received.
- What a source did not give is shown as not given. Nothing is filled in.
- A received analysis is never deleted, and neither are its earlier versions.
- Messages from the contact form are deleted from the database 12 months after they came. Nothing else in the database is deleted because of its age. E-mail is, according to the privacy policy, kept at most 12 months after the last contact, or as long as a text that came of it is on the site. Following that is manual work in the mailbox.

For perspective pieces:

- A draft can be asked for only from the newest version of an analysis that is selected, has findings and is not withdrawn. Only one is written at a time for each analysis and language.
- Nothing is written before the editorial line is approved, or beyond the month's budget.
- The job never publishes. An editor always does, and any editor may, after reading it. No independent review exists yet (US-0712).
- The piece keeps its format, origin and link to the analysis. The text can be changed freely.
- It cannot be scheduled before its first publication, and not be published for the first time when its analysis is withdrawn.
- The attitudes are never mentioned in the text, and the strongest argument of those it disagrees with is presented fairly.

For the attitudes to the parties:

- Every editor may see them. Only an editor whom an administrator has given the right may change them, and removing an editor takes the right away.
- Every save is a new version; nothing is changed or removed. A draft records the version it got, and a change applies from the next draft.

An article that an editor has written can build on any analysis, also one that is undecided, rejected or withdrawn. No rule stops its publication.

## Privacy policy (US-1002)

Deployed 2026-12-29 (pull request #41): a short policy at `/integritetspolicy`, in Swedish and English, about how Torgny handles personal data today, including the e-mails from people who want to write. Version 2 applies from 2026-12-30 and came with the contact form. The wording is approved and a legal commitment by the company, so it changes only with the product owner's approval, and it must change when something it says is no longer true (`src/domain/privacyPolicy.ts:3-9`). How the facts in the code were found is in `architecture.md` under "Personal Data Today".

What the code shows:

- Readers have no accounts, and the database holds nothing about them, except a message that somebody has sent with the contact form. There is no analytics, tracking, outside advertising network, embed or outside font, and the code sets no cookies.
- Two things are stored in the reader's own browser: the language, when the reader has chosen it, and the articles in the reading list. They stay until the reader removes them.
- To answer a request, Torgny's function gets search words, filters, the reader's language and the addresses in the reading list. Torgny does not store them.
- E-mail about errors in an article and about writing for Torgny goes from the reader's own mail program to one address, `torgny-magasin@auctum.se`, and does not pass through the site or the database. A message from the contact form is saved in the database and sent to the same address.
- Contributors' names, texts and portraits are public. Editors' names, and who did what in the tool, are kept for the editors only.
- The site is served by Netlify, and content comes from Supabase, whose database the documents place in Stockholm. Editors' AI help uses Anthropic.

What the policy settles:

| Subject | What it says |
|---|---|
| Data controller | Auctum Solutions AB publishes Torgny and is the controller. Organisation number, address and the e-mail address are given. |
| Legal basis | Legitimate interest, for running the site and for answering e-mail. Journalism has special exemptions. |
| E-mail | Read by the person at the company who is responsible for Torgny; the mailbox is at one.com; deleted at most 12 months after the last contact, or kept while a text that came of it is on the site. No source protection is promised. |
| Contact form | Saved at Supabase and sent with Resend. The saved copy goes after 12 months. |
| Writing for Torgny | Name, text and, "if you wish", a presentation and a picture are shown and remain until Torgny removes them. Anthropic may be used for images and drafts. |
| Recipients | Netlify, Supabase, Resend, one.com and Anthropic, with what the transfers outside the EU rest on |
| Rights | Requests go to the same e-mail address and are answered within one month. Complaints go to Integritetsskyddsmyndigheten. |

Not settled: how long editors' names and kept versions are kept, who in future approves policy texts and gives legal review, and which language version applies if they differ (open in EPIC-10).

Profiling and automated decisions: none exist for readers. The story depended on US-0407, US-1006, US-1008 and US-1010, which are all only planned. US-1003 (what is stored on the device) covers a part of the same facts. How the page is built is in `code-structure.md` under "Where a text page goes".

## Provider details and contact (US-1007)

Deployed 2026-12-30 (pull request #42). The contact section on the About page names the company with its organisation number and address and shows the one e-mail address. The product owner approved the wording. The list of reasons to write, each with an e-mail link, was replaced the same day by the contact form (US-1013, below). A person who wants to write an article is still sent to the invitation at `/skribenter`.

- One address is used for everything, read by the person at Auctum Solutions AB who is responsible for Torgny (decided 2026-12-29, EPIC-10).
- VAT number, telephone, a named person and a responsible publisher are not shown, and a test keeps it so. The publisher and a publishing certificate are US-1012, planned.
- The menu has no contact entry. Address and texts are code, so they change only with a release.
- `docs/legal/ansvarig-utgivare.md:98` notes what a commercial online service must show (8 § lagen 2002:562). It is the project's own note, dated 2026-12-15, not legal advice.
- Still open: whether and how the Digital Services Act applies, and who approves and reviews policy texts.
- The invitation says that "Redaktionen" (the editors) reads everything that comes in; the policy says that one person at the company does.

The privacy policy describes one address, one mailbox and one reader of it. Another address, provider, form or reader makes it untrue, so the policy must then get a new version.

## Contact form (US-1013)

Deployed 2026-12-30 (pull request #43, `EPIC-10:238-260`), together with version 2 of the privacy policy. A visitor writes and sends a message in the contact section. A server function saves it in Supabase, answers, and then sends it to Torgny's mailbox with Resend.

- The visitor chooses one of six reasons (question, news tip, error in an article, personal data, complaint, illegal content) and writes a message. Name and e-mail address are optional.
- Messages are kept for 12 months in the database and then deleted automatically.
- They are read only in the mailbox, not in the editor tool.
- Resend sends from `torgny-magasin@inbox.auctum.se` to `torgny-magasin@auctum.se`, and a reply goes to the visitor if an address was given. The sending domain, the key and the daily limit are shared with Fulcrum.
- A message that could not be sent is tried again every hour for three days. The monitor raises an alert when one has waited more than two hours.
- At most 20 messages an hour and 50 a day are accepted, for everybody together. No IP address is used.
- The link on each article (US-0607) is still an e-mail link, and article ideas still lead to the invitation.

EPIC-10 names a data processing agreement with Resend as needed; the repository does not show whether it is in place.

US-1005 (requests about personal data) and US-1006 (records of processing) are only planned. A person's message is found and deleted by an administrator in the SQL editor, as `supabase/README.md:229-236` describes.

How it is built is in `architecture.md` under "A Message From a Visitor".

## Contributor publishing (US-0201, with parts of US-0202, US-0210, US-0401 and US-0601)

In progress since 2026-12-30. Nothing is built. This section says what is decided and what the product has today.

Decided by the product owner on 2026-12-30:

- An editor approves every contribution before it is public. Contributors never publish directly.
- Only invited people can write. There is no open registration.
- Contributors use their real names for now.
- A change to a published contribution goes through an editor.
- The first version covers sign-in for invited people, writing in Swedish or English, drafts, preview and submission, and an editor who publishes, returns with a comment or declines.
- A new version of the privacy policy and terms for contributors are needed before it goes live.

**What the product has today**

| Subject | Today |
|---|---|
| Accounts | Only editors use accounts. An administrator makes each one by hand in Supabase and then adds the person as an editor. A person with an account who is not an editor sees only a page that says so. |
| Invitation, forgotten password | No page for either. A forgotten password is reset by an administrator in Supabase. |
| Contributor | A public profile that an editor writes: name, role, language and presentation are all required, a portrait is optional. It is visible to everybody as soon as it is saved. It has no link to an account and no e-mail address. |
| Whose text it is | An editor chooses the contributor and the label "contributor" on an article. The tool records which editor created and saved it. |
| States | Draft, scheduled and published, and archived. Nothing is submitted, returned or declined, and there is nowhere to write a comment to the author. |
| Similar decisions | Editors already decide about received analyses, with a note that is required for a rejection, and every decision is kept. |
| Writing tool | The editor tool has the text field, images, preview and saving that a writer would need. There is no automatic saving; it warns about unsaved text. |
| History | Only published versions are kept, not earlier drafts. |
| Messages to people | Torgny sends e-mail only to its own mailbox, never to an editor or a contributor. |
| Changes to published texts | Already possible for editors: saved changes wait until an editor publishes them. |

**What readers and writers are told today that this work would touch**

| Text | What it says | Why it matters |
|---|---|---|
| Privacy policy, "När du skriver för Torgny" (`privacyPolicy.ts:65-70`, `:128-133`) | Name, text and, if the person wishes, a presentation and picture are shown until Torgny removes them | Says nothing about accounts, sign-in data, drafts, texts that are returned or declined, or comments. A presentation is said to be optional, but the database requires one. |
| "Du behöver inget konto" (`:38`, `:101`) | Under "När du läser Torgny" | Still true for readers |
| "Det som sparas i din webbläsare" (`:45-51`, `:108-114`) | Language and reading list | Does not name the sign-in session, which exists for editors already |
| "Vi får det du skriver…" and 12 months (`:54-62`, `:117-125`) | About e-mail and the form | Says that a text that is not published is removed 12 months after the last contact. A text submitted in a tool would need a rule of its own. |
| The invitation at `/skribenter` | Send an idea or a finished text by e-mail; the editors read everything and decide; Torgny cannot pay for texts today | Leads to e-mail, not to a tool. The wording is approved by the product owner. |
| About page | Contributors' pieces are by independent writers, and the opinions are their own | Stays true |

There are no terms for contributors, and no page for them.

`docs/legal/ansvarig-utgivare.md` notes that a responsible publisher must be able to decide over everything that is published. Approval by an editor agrees with that; direct publication would not. Who the publisher is remains open (US-1012).

**Open in the documents** (`docs/epics/OPEN-QUESTIONS.md`, EPIC-02, EPIC-04): what happens to a person's texts and name when the account closes, how long drafts and declined texts are kept, whether a contribution can be withdrawn or have several authors, which verification of a person is needed, and who approves legal texts.

How it looks in the code is in `architecture.md` under "What Contributor Publishing Meets".

## Language versions (US-0103)

Deployed 2026-12-22. An editor connects a translated article with its original, and readers go between them. `docs/epics/README.md:48` sets the frame: Swedish and English are equal, a translation is linked to its original and keeps its own text, address and metadata, and content may exist in one language only.

Decided 2026-12-22 (EPIC-01), and built:

- One of the two is the original. Readers see that the other is a translation and how it was made. An editor vouches for the author's approval, since contributors have no accounts.
- When either text changes after the mark was set, the tool warns the editor. The mark stays until an editor sets it again. Approval of an exact text is US-0606.
- A search without a language filter shows two linked, published versions as one hit, with a link to the other language.
- A new, changed or removed link applies at once, without publishing.
- External analyses keep their own link (US-0705).
- Lists, the homepage and counts showed the versions separately at first. Since US-0104 they show one.

How it is built is in `architecture.md` under "Connecting Language Versions". US-0104 (below), US-0106 (saved articles), US-0203 and US-0204 (translations by contributors and with AI) and US-0503 (discovery in both languages) build on it.

## Preferred language (US-0104)

Deployed 2026-12-23. Decided 2026-12-22 (EPIC-01), and built:

- The language switch chooses both the language of the site and which language version is shown. There is no second setting.
- Two language versions are shown as one, in the reader's language, on the homepage, in lists, on contributor pages, in counts, in related articles and in search. In search, the two languages of an external analysis are still two hits.
- An article that exists only in the other language keeps its place, and its card on the homepage names its language. Related articles in the reader's language come first.
- A reader who has never chosen gets a guess from the browser, which is not stored. A choice always goes before it.
- A filter on one language shows every article in that language. A shared address opens the version that was asked for.

US-0503 (planned) had four of its criteria met by this. US-0402 (planned) keeps the preference in account settings, and US-0505, US-0508, US-0405 and US-0805 expect one for feeds, explanations, notifications and the subscription journey. US-1003 (planned) needs a list of what is stored on the device.

How it is built is in `architecture.md` under "What a Reader's Language Affects".

## Corrections and complaints (US-0607)

Deployed 2026-12-23. Decided the same day (EPIC-06), and built:

- Readers report an error by e-mail, with a link on every article that fills in its headline and address. Torgny stores nothing about the person who reports that way. Since 2026-12-30 an error can also be reported with the contact form, whose messages are stored for 12 months (US-1013).
- An editor enters the report in the tool and closes it with an outcome: corrected, no error, or other. It can be opened again. A report never leads to a correction by itself.
- Factual errors that affect understanding are corrected visibly. Spelling mistakes and polished wording are not. The editor decides, and the tool shows this guideline.
- Readers see a line by the date of publication and the correction below the text, with what was changed and why. The date of publication and the place in lists stay.
- A correction belongs to one language version. The tool reminds the editor that the other can have the same error.
- A correction cannot be edited, only taken away from readers with a note.
- Reports and corrections are kept when an article is permanently deleted, with its headline and address but not its text.

How it is built is in `architecture.md` under "Updates, Corrections and Contact Today".

The report in the tool never says who reported. The e-mail itself stays in the mailbox, for as long as the privacy policy says. The summary in the tool is free text, so it is up to the editor to leave the person out.

Related, and not built:

| Source | What it says |
|---|---|
| US-1007 (deployed) | Contact routes tell general enquiries, privacy requests and complaints apart, and promise no source protection or anonymity |
| US-0608, US-0610, US-0611 (planned) | Appeals, planning and restrictions. US-0608 limits exposure of a reporter's identity. |
| US-0709 (planned) | Editors decide what a source problem leads to; material corrections are shown "in accordance with the correction policy" |
| US-1002 (deployed), US-1005, US-1006 (planned) | The privacy policy names the controller, the legal basis and how long e-mail is kept. Handling of requests and records of processing are not in place. |
| `docs/legal/ansvarig-utgivare.md` | With a publishing certificate, what was published must be kept at least six months after it is removed. A permanent delete today removes every kept version. |

Open in the documents: what readers are told after a withdrawal, and how long anything but e-mail is kept. No document mentions a right of reply.

The tool uses "Rättad" and "Rättelser" for changes that a source has made to an analysis it sent. Torgny's own are always "rättelse till läsarna" there. On the public site "Rättad" and "Rättelser" are Torgny's own.

## Update information (US-0108)

Deployed 2026-12-25. Decided 2026-12-24 (EPIC-01), and built:

- Every change that is published on an article that readers can already see counts as an update, whatever was changed. The editor gets no extra question. The article shows "Uppdaterad" with the date of the latest one.
- Changes from before the release are shown too, as far back as the tool has kept them.
- An article that is unpublished and published again gets a new date, as before, and also shows "Först publicerad" with the original one.
- When the latest correction and the latest update are from the same day, Swedish time, only the correction is shown.
- The dates belong to one language version.

Cards, lists and metadata show none of it. How it is built is in `architecture.md` under "Updates, Corrections and Contact Today".

## Saving an article (US-0106)

Built and released without accounts: a reader saves an article to a list at `/laslista`, which exists only in that browser. Two language versions are one item, and an article that is no longer public is said to be unavailable, without saying why. The browser stores each article's address, its other language version's address, headline and language. The addresses are sent to Torgny's function when the list is opened, to get the articles' present state, and are not stored there.

The table was made before that, when the list was meant to belong to an account. It holds what such a list would need or touch:

| Source | What it says |
|---|---|
| US-0401 (in progress) | Accounts for readers are missing: registration that explains what is asked for and why, verification with a way on when it has expired, and recovery without an administrator. Verification must not reveal whether somebody else has an account. |
| EPIC-04, decided 2026-12-15 | Only editors have accounts, public sign-up is closed, the public site does not link to the sign-in, and an administrator resets passwords |
| EPIC-04, open | Which verification is required, and what people are told about the data stored about them. The second is to be settled before anybody outside the founding team gets an account. |
| US-0402, US-0406, US-0407, US-0408 (planned) | Settings, closing an account, privacy choices and sessions. Closing an account would have to include the reading list. |
| US-0612 | Archiving and deleting must handle saved copies without broken links or errors (EPIC-06, not met) |
| Decided 2026-12-18 | The address of an archived article does not reveal that the article existed. This pulls against explaining the state of a saved item. |
| US-1001, US-1003, US-1006 (planned), US-1002 (deployed) | Terms, list of what is stored on the device and records of personal data do not exist. The privacy policy does, and names the reading list. |
| EPIC-08 | Names "saved reading features" as something that members may get |

What the code has today is in `architecture.md` under "Accounts Today" and "What a Reference to an Article Meets".

## Invitation to write (US-0213)

Deployed 2026-12-29. `/skribenter` invites people who miss social-liberal debate and commentary to write for Torgny, in Swedish and English, with an e-mail link to the editors, instead of listing the current contributors. The product owner approved the wording.

- No page lists all contributors. A profile is reached from bylines, the author box, the homepage card, related contributors and search.
- US-0110 decided on 2026-12-15 that the About page presents nobody by name and links to the contributors page. That link stays, with the title of the invitation as its text.
- Contributors still have nothing to use themselves (US-0201 is in progress, not built), so the invitation promises only that the editors read everything that comes in and decide what is published.
- The link opens an e-mail to `torgny-magasin@auctum.se` with the subject "Jag vill skriva för Torgny" or "I would like to write for Torgny" and no text. The page asks for ideas or finished texts. Since US-1002 it links to the privacy policy beside the address, "Så hanterar vi dina uppgifter".

Where it touches the code is in `code-structure.md` under "Where the contributors page is named and used".

## Archive and delete (US-0612)

Deployed 2026-12-18. Decided by the product owner on 2026-12-18, and built:

- Every editor can edit, archive and restore every article.
- An administrator role is in the tool (part of US-0605). Only an administrator can delete permanently, and only an article that is archived.
- The address of an archived article shows the ordinary not-found page. It does not reveal that the article existed.
- An archived article is kept until an administrator deletes it. It cannot be changed or published until it is restored, and it comes back as an unpublished draft at the same address.
- Every archive, restore and delete is recorded with who, when and an optional reason. The record outlives the article.
- Contributors have no accounts yet, so their rules wait for US-0201.
- Since US-0103, archiving one of two linked versions hides it from the other's readers, and deleting it removes the link.

How it is built is in `architecture.md` under "Archive and Delete".

## Versions of an article (US-0609)

Deployed 2026-12-22. An editor opens "Historik", chooses an earlier version and sees what differs from the text in the form. "Lägg tillbaka den här versionen" puts the old text in the form, where it is unsaved. Nothing reaches readers until it is saved and published. The address and the label stay as they are. An archived article and an external analysis can be compared but not put back. Ordinary saves are not kept.

This changed a decision from 2026-12-15 that the tool does not show the copies (`docs/epics/EPIC-06-editorial-operations-and-moderation.md`, Decisions). Linked language versions moved to US-0103.

How it is built is in `architecture.md` under "Article Versions".

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions.

| Status on 2026-12-30, from `docs/FEATURES.md` | Stories |
|---|---|
| Deployed | US-0001, US-0002, US-0101, US-0102, US-0103, US-0104, US-0105, US-0108, US-0110, US-0111, US-0205, US-0213, US-0403, US-0501, US-0502, US-0506, US-0603, US-0607, US-0609, US-0612, US-0613, US-0614, US-0701, US-0703, US-0704, US-0705, US-0706, US-0710, US-0711, US-0713, US-0901, US-1002, US-1007, US-1013 |
| In progress or partly live | US-0106 (saving an article; released since, but still marked in progress on 2026-12-30), US-0201 (contributor publishing, started 2026-12-30), US-0401 (accounts and sign-in), US-0605 (roles) |

Everything else is a planned draft that has not been reviewed. What readers see of sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on the editor tool. Terms and records of personal data (US-1001, US-1006) are also only planned. The only accounts are those of editors.

### Analyses from other sites

Receiving (US-0710), showing to editors (US-0701), provenance (US-0703), review (US-0704), language versions (US-0705) and coverage (US-0706) are live. One part of US-0710 is not met: cited votes are not stored, because the source's feed does not list them. EPIC-07 notes that they can be found through the cited committee reports. One part of US-0705 is not met either: original language and translation status, which the feed does not give.

Planned after that: EU Parliament Monitor (US-0702), comparing versions of an analysis (US-0707), how current an analysis is (US-0708) and source problems (US-0709).

### Perspective pieces

US-0711 is live. US-0712, planned, adds two independent reviewers. How a draft is made is in `architecture.md`, under "How a Draft Is Written".

Decided by the product owner:

- 2026-12-14: perspective pieces are written in Torgny, and Riksdagsmonitor publishes only its neutral analysis. Such a piece is Torgny's editorial content, not an external analysis.
- 2026-12-15: a correct notification that is repeated within five minutes is accepted and changes nothing. Later it is refused as too old.
- 2026-12-16: Claude proposes the editorial line, and the product owner changes and approves it.
- 2026-12-16: a perspective piece is labelled as written with AI.
- 2026-12-16: any type of analysis can get one. There is no set number; the budget is the limit.
- 2026-12-16: the attitudes to the parties are internal. They were taken out of the public line, which is why it has a version 2.
- 2026-12-16: a perspective piece is an analysis and not an editorial.

### Still open

- Whether the rest of the editorial line shall be changed in the tool too (US-0713).
- What information about a source is required before an analysis can be published.
- How editors compare versions of an analysis (US-0707), and what readers are told after a correction or a withdrawal.
- What to do when a cited source cannot be opened or turns out to be wrong.
- Retention periods and legal hold for archived articles, translations among them (open question "Content lifecycle and retention").
- The questions about corrections and complaints, about saving an article, about the privacy policy, and about provider details and contact, above.
