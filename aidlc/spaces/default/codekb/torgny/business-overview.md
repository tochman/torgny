# Business Overview

## Purpose

Torgny is an online magazine about politics, ideas and Europe, for readers in Swedish and English. The long-term product adds debate, membership and advertising. What exists today is the public reading site, a tool where editors publish and invited contributors write and submit texts, the automatic receipt of analyses from Riksdagsmonitor, which editors can review and publish, and a writer that drafts Torgny's own opinion pieces from them with AI.

## Who uses it today

| Person | What they can do |
|---|---|
| Reader | Read and search everything that is published, without an account |
| Contributor | Invited by an editor. Sign in at `/redaktion` to write, save, preview and submit texts with pictures, take a submitted text back, read the editors' comment, change a returned text and submit it again, delete texts that were never public, and read a published one and copy its link (US-0201). Can suggest a change to a published text, which an editor decides about (US-0211). Sees only their own texts and never publishes. |
| Editor | Sign in at `/redaktion` to write, preview, schedule, publish, change, take down, archive and restore articles, to compare an article with its earlier versions and put one back, to link a translation to its original, to find images on Wikimedia Commons, to add and change contributors, to invite people to write and take away or give back their access, to publish, return or decline what they submit, to enter reports of errors and publish corrections, and to read received analyses, decide about them, publish them, link them to articles and ask for a draft from a selected one. Every editor can do all of this. An editor who has been given the right can also change the attitudes to the parties. |
| Administrator in the tool | An editor with the administrator right (US-0612). Can also delete an archived article permanently. |
| Administrator of Supabase | Add and remove editors, give and take away the administrator right and the right to change the attitudes, enter ads, add sources and their secrets, set the budget and the key for drafts, and change anything directly in the database |

A visitor can also write to the editors with the form on the About page (US-1013), without an account. Moderators, members and advertisers appear in the epics but have nothing to use yet.

## What works today

- A homepage filled automatically with the newest item of each kind: lead analysis, big question, two opposing views, notice, EU monitor, a contributor and an ad.
- Six listing pages: five sections (Politik, EU, Analys, Debatt, Idéer) and Sverige, which lists by coverage area. They can be filtered by format, coverage area, topic and language, nine articles at a time.
- Search across articles and contributors, with the same filters for the articles.
- Article pages with byline, date, reading time, language, images with credit, an author presentation, and a link to the other side of an opposing pair. Below the article: up to three related articles and up to three contributors who write about the same topic.
- Labels that show the format of an article and whether it is by a contributor, an external analysis or sponsored.
- On an external analysis: a statement before the text about who wrote it with AI and who chose to publish it, a link to the same analysis in the other language when that is published, and a box with its source, dates, version, documents and the sources behind its findings. On an article of Torgny's own that builds on analyses: a box that names them. On one that was drafted with AI, also a statement before the text: Torgny's opinion, written with the help of AI, with a link to the editorial line.
- An invitation to write for Torgny at `/skribenter`, with an e-mail link (US-0213), four short films and a guidebook (US-0214), and a profile page for each contributor whose profile is visible. No page lists all contributors.
- Contributor publishing by invitation (US-0201, US-0202, US-0206, US-0210), see below.
- A reading list of saved articles, kept in the reader's own browser (US-0106).
- Claps for an article, without an account (US-0311), see below.
- An About page with Torgny's outlook, an explanation of the labels, and a contact section with the company, one e-mail address (US-1007) and a form for writing to the editors (US-1013). It links to the page with the editorial line, `/redaktionell-linje`.
- A site in Swedish or English. The reader's choice is remembered on the device. Without a choice it is English when the browser asks for English and not Swedish, and otherwise Swedish; search engines always get Swedish. Articles keep the language they were written in, and of two language versions the one in the reader's language is shown.
- Going between an article and its translation, with a line that says how the translation was made, and one search hit for the two (US-0103).
- Corrections: a line by an article's date and the correction below the text, and a link on every article to report an error by e-mail (US-0607).
- By an article's date, when it was last updated, and when it was first published if it has been published again (US-0108).
- Torgny's own image look, applied automatically to ordinary photos.
- Link previews: shared links to articles and contributors show their title, text and image, also when a service asks for only a part of the page, as Facebook does (US-0002), and a contributor's text says who wrote it (US-0206).
- A tool in Swedish and English, with working versions, scheduling, image upload and a warning when somebody else has saved the same text. The editors' part was redesigned as a whole in US-0613.
- Earlier versions of an article (US-0609), archiving, restoring and permanent deletion (US-0612), see below.
- A search for images on Wikimedia Commons in the tool, for editors, with credit filled in, and AI help with search words and alt text (US-0614).
- Analyses from Riksdagsmonitor: received when the source announces them, or at the hourly read. Editors can list, search and read them with their documents, evidence and corrections, record decisions, mark addresses that no longer work, publish a selected analysis unchanged, and link analyses to articles. If a source withdraws an analysis, the articles linked to it are flagged.
- Perspective pieces: an editor asks for a draft from a selected analysis, in Swedish or English. Claude writes it in the background. The editor sees every factual claim with what it rests on, changes the text and decides whether to publish. A new version of the analysis flags the piece.
- Attitudes to the parties in the tool, at `/redaktion/partier` (US-0713): every editor sees every version with who saved it; an editor with the right saves a new one, which applies from the next draft.
- A privacy policy at `/integritetspolicy` (US-1002) and terms for contributors at `/skribentvillkor` (US-0201), both in Swedish and English.

Nothing on the site is marked as coming soon. Features that do not exist are not shown. The site has no terms for readers and no page about cookies (US-1001, US-1003); the privacy policy says what is stored in the browser.

The first analyses arrived on 2026-12-16, and the first perspective piece was written and published the same day. Nothing is received from EU Parliament Monitor.

## Business terms

| Term | Meaning |
|---|---|
| Format | The kind of piece. Eleven values: analysis, notice, EU monitor, big question, opposing view, editorial, daily briefing, explainer, interview, column and series. A contributor can suggest four: analysis, column, explainer, interview. |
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
| Decision (on an analysis) | What an editor thinks of one version of an analysis: held, selected, rejected or needs further review. A new version has no decision. |
| Evidence | What the source's AI specialists found, how sure they were, and which sources they cite |
| Provenance | The sources that readers see on an article, copied when it is published |
| Link | An editor's note that an article builds on an analysis. Readers see it when the article is published after that. |
| Perspective piece | Torgny's own opinion, drafted with AI from one version of an analysis and published by an editor (US-0711). It has the format analysis and the origin editorial. |
| Editorial line | The approved text with Torgny's outlook, which guides perspective pieces. Readers see it. It has a version number and names no party. |
| Attitudes to the parties | How Torgny leans towards each of the eight parties in the Riksdag, on a seven-step scale. Stored in the database with a version of their own, saved by editors with the right to do it, and given to the writer. Readers never see them. |
| Claim | A fact in a draft, with the documents and findings it rests on. One without support is marked for the editor. |
| Budget | The highest cost of drafts and image help in a calendar month, 10 US dollars when last checked |
| Contributor | A person invited to write, with an account tied to one profile. In the older sense, still used for every byline: a profile of a writer or a desk. Editorial pieces belong to the desk "Torgnys redaktion", which has no account. |
| Profile | What readers see of a contributor: name, role, presentation, language and perhaps a portrait. An editor writes it. It is hidden until the person's first text is public. |
| Access | Whether a person may write: invited, active or removed. Active from when the terms are accepted. |
| Contribution | A text by a contributor, with the origin "contributor" |
| Submitted, returned, declined | What has happened to a contribution between draft and publication. Called "Väntar", "Returnerad" and "Avböjd" in the tool. |
| Terms for contributors | The agreement at `/skribentvillkor`, accepted in the tool before writing. Its version is a date. |
| Editor | A person with an account who has been added by an administrator. An account alone gives no access. |
| Opposing pair | Two opinion pieces that answer the same question differently |
| Working version | The text that editors see and change. Readers see the published version until the changes are published. |
| Draft, scheduled, published | The states of an article. A published article can also have changes that are not published. Unpublishing means going back to draft. |
| Archived | A mark on an article, not a state. An archived article is a draft that cannot be changed until it is restored. |
| Correction | Torgny's own text to readers about what was wrong in an article and has changed. Called "rättelse till läsarna" in the tool. Not the same as a source's correction of an analysis, nor as publishing changes. |
| Report | What somebody has said is wrong in an article, entered by an editor. Readers never see it. The tool calls it "anmälan". |
| Restore | To take an article out of the archive. Bringing back an earlier version is called "Lägg tillbaka den här versionen" in the tool. |
| Data controller | The legal person that decides why and how personal data are handled, "personuppgiftsansvarig". Torgny's is Auctum Solutions AB, according to the privacy policy. Not the same as the responsible publisher, "ansvarig utgivare", who is not appointed either. |

## Business rules in force

- Only published articles whose time has come can be read by the public, and only published ads within their start and end time.
- A published article needs a date and at least one section. An article with a future date is scheduled and becomes public by itself.
- The tool also requires a headline, text, language, contributor, valid links and images, and alt text for every image. A missing photo credit is only pointed out.
- An article's address is locked from its first publication, and no two articles share an address, in the working versions or among the published ones. The address of a deleted article is never used again.
- Editors can neither set nor remove the labels for sponsored articles and external analyses. The second comes by itself when an analysis is prepared for publication. The label and byline of a contributor's text cannot be changed either.
- A copy of every published version is kept, with who published it and when, until the article is deleted permanently. Saved changes that were never published have no copy.
- A profile cannot be deleted by hand in the tool. Images are deleted only together with a permanently deleted article, and only when nothing else uses them. Contributors' unused pictures are deleted every night.
- Only an opposing view can be paired, and never with itself.
- Every article has one language, and one contributor unless it is an external analysis. The two languages of an external analysis link to each other by themselves. An editor links two of Torgny's own articles, which must be in different languages and keep them while they are linked.
- An ad always shows the advertising label and its sponsor, and links over https.
- The site does not track readers or measure visits. Measuring after consent is being planned (US-1014).
- A reader can give an article at most 50 claps, and an editor can turn claps off for it.
- Receiving, correcting or withdrawing an analysis never changes or publishes an article.
- An external analysis is published only after an editor has selected that very version, unchanged, and never on a schedule. A newer version or a withdrawal stops it until there is a new decision.
- Any editor can decide, and the same editor may publish. Every decision is kept. A rejection must have a note.
- An external analysis is never the lead story by itself.
- Only analyses with a text in Swedish or English are received.
- What a source did not give is shown as not given. Nothing is filled in.
- A received analysis is never deleted, and neither are its earlier versions.
- Messages from the contact form are deleted from the database 12 months after they came. E-mail is, according to the privacy policy, kept at most 12 months after the last contact, or as long as a text that came of it is on the site. Following that is manual work in the mailbox. Contributors' data has rules of its own, below. Nothing else is deleted because of its age.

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

## Contributor publishing (US-0201, US-0202, US-0206, US-0210 and a part of US-0401 and US-0601)

Deployed 2026-12-31 (pull request #44). Decided by the product owner on 2026-12-30: an editor approves every contribution before it is public; only invited people can write; contributors use their real names; a change to a published contribution goes through an editor. The terms and version 3 of the policy were approved on 2026-12-31.

The path, in short: a person writes to Torgny by e-mail; an editor invites; the person chooses a password, accepts the terms and writes; submits; an editor publishes, schedules, returns with a comment or declines with one. Every screen, label, limit and e-mail is in the scan `developer-scan.md` of the intent writers-guide. How it is built is in `architecture.md` under "Contributors and Their Texts".

| Rule | Value |
|---|---|
| Invitation link | 7 days, once. At most 20 invitation e-mails in 24 hours for everybody together. |
| Link for a new password | One hour, once. At most 3 for an account and 10 in all in 24 hours. |
| Password | At least 12 characters, at most 72 bytes, not a common one |
| Text | Headline 300, standfirst 2,000, body 200,000 characters |
| Pictures | JPEG, PNG or WebP up to 10 MB, scaled to 1,600 pixels; 50 files in a text, 100 in 24 hours |
| Needed to submit | Language, headline, standfirst, body, working links, alt text for every picture |
| Comment when returning or declining | Required, at most 2,000 characters. The writer does not see who wrote it. |
| E-mail to Torgny about a submission | At most 3 for one contributor in 24 hours |

Since 2027-01-01 the tool tells the limits for lengths and pictures before they are reached.

How long things are kept:

| What | Until |
|---|---|
| Draft or returned text, never accepted or public | The writer deletes it, or 30 days after the access was removed |
| Declined text, never public | 12 months after the decision, or 30 days after the access was removed if that is sooner and it was never accepted |
| Text that has been public or accepted | An administrator deletes it. 30 days after the access was removed it belongs to the editors. |
| Name, e-mail address, decisions, account | 12 months after the access was removed. The account only if it was made for Torgny and is not used for anything else. |
| Invitation that is never used | 12 months after it was last sent |

Limits of what is built: no open registration, no automatic saving, no several authors, no confirmation to the writer that a text has come in, and a writer cannot close the account in the tool.

**Words that differ.** US-0214 made the e-mails say "avböjt" and "schemalagd", as the tool does. Terms and policy still say "tackar nej". The terms give the 12 months for a declined text without the exceptions above.

## Changing a published text (US-0211)

Deployed 2027-01-01 (pull request #47, `docs/epics/EPIC-02-contributor-publishing.md:199-220`). A contributor corrects or improves their own text after publication by submitting a change, and an editor decides. According to the epic it has not been tried with real e-mails, a screen reader, Safari or Firefox.

- The writer explains what is changed and why. An editor publishes the change or sends it back with a comment. There is no decline. Readers see the published text as usual until then.
- One text has at most one change at a time. Headline, standfirst, body and the lead image can be changed; address, byline, label and date of publication stay.
- Before publishing, the editor says whether readers need a visible correction, and it is then published in the same step.
- Changes give e-mails as new texts do, within the same limits.
- When an editor changes a published text directly, its writer sees in the tool that it was changed, and when.
- Removing a published text is still asked for by e-mail.
- The guidebook and film 4 were corrected in the same release. They were not read again in the scan for US-0311.

How it works in the code is in `architecture.md` under "A Contributor's Text After Publication".

## Clapping for an article (US-0311)

Deployed 2027-01-02 (`docs/epics/EPIC-03-community-and-debate.md:179-191`). A reader shows appreciation by pressing the clap icon at the end of an article, without an account.

- At most 50 claps for each article and browser. Claps can be taken back.
- Everybody sees the total. An article and its linked translation share one total and one switch.
- An editor can turn claps off for an article, in the tool.
- The server keeps a random code made for each article and the number of claps. To stop mass clapping it also counts claps by a hashed IP address, which is deleted within 24 hours.
- The icon was redrawn the same day: two hands with five fingers each (commit 69cd516).

How it works is in `architecture.md` under "How Claps Work".

## Measuring visits (US-1014)

In progress since 2027-01-02 (`docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md:262-282`). Nothing is built, and the site has no Google code. The wish: see how many people read Torgny, how they find it and what they read, with Google Analytics, only for visitors who have said yes.

- The property Torgnymagasin.se exists, with measurement ID G-DNQFCLXFF2.
- Nothing may be loaded from Google or stored for it before a yes. Yes and no are equally easy, and the choice can be changed. After a withdrawn yes, measuring stops and its cookies are deleted.
- Each opened page counts once. The tool, the contributors' pages and the links in invitations and password e-mails are never measured. No search words, names, addresses or form text are sent.
- It needs a new version of the privacy policy and cookie information (US-1003, only planned). US-1004, also only planned, asks for a record of the choice with purposes, policy version and time.
- Decided 2026-12-31: the texts follow good practice in the EU and Sweden, are published first and are reviewed in late January 2027.
- Open in the epic (line 303): which figures Torgny needs, and whether a tool without cookies would give them without a question.

What the code looks like around it is in `architecture.md` under "Page Views and Navigation", what the policy must change in `code-quality-assessment.md` under "Before visits can be measured".

## Guide for writers (US-0214)

Deployed 2027-01-01 (pull request #46). A Swedish guidebook as a PDF and four short films with a Swedish AI voice from ElevenLabs show the whole path above, with pictures of the real tool and made-up people and texts only.

- Found at `/skribenter`, in the tool and in the invitation e-mail. The guidebook and the voice are in Swedish; the films have Swedish and English subtitles.
- Both show the date that they describe. The product owner approved the guidebook, the script and the films before they were published.
- The files are on Torgny's own site, so there is no new recipient and the privacy policy stays as it is.
- The films work in Chromium and Safari, and have not been tried in Firefox. The monitor checks twice a day that the files are there.
- When the tool changes, pictures, text or voice must be made again by hand. A new voice costs credits. `docs/guide/README.md` tells how.

Where the files are and what a test compares is in `code-structure.md` under "Where the guide and the films are".

## Privacy policy (US-1002)

Deployed 2026-12-29 (pull request #41) at `/integritetspolicy`, in Swedish and English. Version 2 came with the contact form and version 3 with contributor publishing. Version 4, about claps, applies from 2027-01-02. The wording is approved and a legal commitment by the company, so it changes only with the product owner's approval, and it must change when something it says is no longer true (`src/domain/privacyPolicy.ts:3-20`). A release stops when `PRIVACY_APPROVED` is not true. How the facts in the code were found is in `architecture.md` under "Personal Data Today".

| Subject | What it says |
|---|---|
| Data controller | Auctum Solutions AB publishes Torgny and is the controller. Organisation number, address and the e-mail address are given. |
| Reading | No account, visitor statistics, tracking or advertising networks, and no consent needed. The language, the reading list, the claps and, for those who sign in, the session are stored in the browser. Torgny sets no cookies of its own, but one from Cloudflare may come with pictures and articles. |
| Legal basis | Legitimate interest, for running the site and for answering e-mail; the agreement with a contributor for what they write. Journalism has special exemptions. |
| E-mail | Read by the person at the company who is responsible for Torgny; the mailbox is at one.com; deleted at most 12 months after the last contact, or kept while a text that came of it is on the site. No source protection is promised. |
| Claps | A random code and the number of claps. A hashed IP address for up to 24 hours, against mass clapping, and up to 7 days more in backups. |
| Contact form | Saved at Supabase and sent with Resend. The saved copy goes after 12 months. |
| Writing for Torgny | What an editor enters, the account (shared with Fulcrum), texts, pictures, decisions and accepted terms; that editors do not see a draft before it is submitted; the e-mails; the profile, where only the portrait is optional; that Anthropic may be used for images and drafts |
| How long | The table above, and up to 7 days in backups at Supabase |
| Recipients | A closed list: Netlify, Supabase, Resend, one.com and Anthropic, with what the transfers outside the EU rest on |
| Rights | Requests go to the same e-mail address and are answered within one month. Complaints go to Integritetsskyddsmyndigheten. |

Another address, mailbox, reader, form or provider makes it untrue, and it must then get a new version. An embedded player from a video host would be a new recipient and perhaps set cookies.

Not settled: how long editors' names and kept versions are kept, who in future approves policy texts and gives legal review, and which language version applies if they differ (open in EPIC-10). Profiling and automated decisions: none exist. US-1003 (what is stored on the device) covers a part of the same facts. How the page is built is in `code-structure.md` under "Where a text page goes".

## Provider details and contact (US-1007)

Deployed 2026-12-30 (pull request #42). The contact section on the About page names the company with its organisation number and address and shows the one e-mail address. The product owner approved the wording. The list of reasons to write, each with an e-mail link, was replaced the same day by the contact form. A person who wants to write an article is still sent to the invitation at `/skribenter`.

- One address is used for everything, read by the person at Auctum Solutions AB who is responsible for Torgny (decided 2026-12-29, EPIC-10).
- VAT number, telephone, a named person and a responsible publisher are not shown, and a test keeps it so. The publisher and a publishing certificate are US-1012, planned. `docs/legal/ansvarig-utgivare.md` notes that a publisher must be able to decide over everything that is published, which approval by an editor agrees with.
- The menu has no contact entry. Address and texts are code, so they change only with a release.
- `docs/legal/ansvarig-utgivare.md:98` notes what a commercial online service must show (8 § lagen 2002:562). It is the project's own note, dated 2026-12-15, not legal advice.
- Still open: whether and how the Digital Services Act applies, and who approves and reviews policy texts.
- The invitation says that "Redaktionen" (the editors) reads everything that comes in; the policy says that one person at the company does.

## Contact form (US-1013)

Deployed 2026-12-30 (pull request #43, `EPIC-10:238-260`). A visitor writes and sends a message in the contact section. A server function saves it in Supabase, answers, and then sends it to Torgny's mailbox with Resend.

- The visitor chooses one of six reasons (question, news tip, error in an article, personal data, complaint, illegal content) and writes a message. Name and e-mail address are optional. Wanting to write for Torgny is not a reason.
- Messages are kept for 12 months in the database and then deleted automatically.
- They are read only in the mailbox, not in the editor tool.
- Resend sends from `torgny-magasin@inbox.auctum.se` to `torgny-magasin@auctum.se`, and a reply goes to the visitor if an address was given. The sending domain, the key and the daily limit are shared with Fulcrum.
- A message that could not be sent is tried again every hour for three days. The monitor raises an alert when one has waited more than two hours.
- At most 20 messages an hour and 50 a day are accepted, for everybody together. No IP address is used.
- The link on each article (US-0607) is still an e-mail link, and article ideas still lead to the invitation.

EPIC-10 names a data processing agreement with Resend as needed; the repository does not show whether it is in place. US-1005 (requests about personal data) and US-1006 (records of processing) are only planned. A person's message is found and deleted by an administrator in the SQL editor, as `supabase/README.md` describes. How it is built is in `architecture.md` under "A Message From a Visitor".

## Language versions (US-0103)

Deployed 2026-12-22. An editor connects a translated article with its original, and readers go between them. `docs/epics/README.md:48` sets the frame: Swedish and English are equal, a translation is linked to its original and keeps its own text, address and metadata, and content may exist in one language only.

Decided 2026-12-22 (EPIC-01), and built:

- One of the two is the original. Readers see that the other is a translation and how it was made. An editor vouches for the author's approval.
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

- Readers report an error by e-mail, with a link on every article that fills in its headline and address. Torgny stores nothing about the person who reports that way. Since 2026-12-30 an error can also be reported with the contact form.
- An editor enters the report in the tool and closes it with an outcome: corrected, no error, or other. It can be opened again. A report never leads to a correction by itself.
- Factual errors that affect understanding are corrected visibly. Spelling mistakes and polished wording are not. The editor decides, and the tool shows this guideline.
- Readers see a line by the date of publication and the correction below the text, with what was changed and why. The date of publication and the place in lists stay.
- A correction belongs to one language version. The tool reminds the editor that the other can have the same error.
- A correction cannot be edited, only taken away from readers with a note.
- Reports and corrections are kept when an article is permanently deleted, with its headline and address but not its text.
- The report never says who reported. The summary is free text, so it is up to the editor to leave the person out.

How it is built is in `architecture.md` under "Updates, Corrections and Contact Today".

Related, and not built:

| Source | What it says |
|---|---|
| US-1007 (deployed) | Contact routes tell general enquiries, privacy requests and complaints apart, and promise no source protection or anonymity |
| US-0608, US-0610, US-0611 (planned) | Appeals, planning and restrictions. US-0608 limits exposure of a reporter's identity. |
| US-0709 (planned) | Editors decide what a source problem leads to; material corrections are shown "in accordance with the correction policy" |
| US-1005, US-1006 (planned) | Handling of requests and records of processing are not in place |
| `docs/legal/ansvarig-utgivare.md` | With a publishing certificate, what was published must be kept at least six months after it is removed. A permanent delete today removes every kept version. |

Open in the documents: what readers are told after a withdrawal. No document mentions a right of reply.

The tool uses "Rättad" and "Rättelser" for changes that a source has made to an analysis it sent. Torgny's own are always "rättelse till läsarna" there. On the public site "Rättad" and "Rättelser" are Torgny's own.

## Update information (US-0108)

Deployed 2026-12-25. Decided 2026-12-24 (EPIC-01), and built:

- Every change that is published on an article that readers can already see counts as an update, whatever was changed. The editor gets no extra question. The article shows "Uppdaterad" with the date of the latest one.
- Changes from before the release are shown too, as far back as the tool has kept them.
- An article that is unpublished and published again gets a new date, as before, and also shows "Först publicerad" with the original one.
- When the latest correction and the latest update are from the same day, Swedish time, only the correction is shown.
- The dates belong to one language version. Cards, lists and metadata show none of it.

## Saving an article (US-0106)

Built and released without accounts: a reader saves an article to a list at `/laslista`, which exists only in that browser. Two language versions are one item, and an article that is no longer public is said to be unavailable, without saying why. The browser stores each article's address, its other language version's address, headline and language. The addresses are sent to Torgny's function when the list is opened, to get the articles' present state, and are not stored there.

What a list that belongs to an account would need or touch:

| Source | What it says |
|---|---|
| US-0401 (in progress) | Accounts for readers are missing: registration that explains what is asked for and why, verification with a way on when it has expired, and recovery without an administrator. Verification must not reveal whether somebody else has an account. Contributors have had recovery since US-0201. |
| EPIC-04, decided 2026-12-15 | Public sign-up is closed, and the public site does not link to the sign-in |
| EPIC-04, open | Which verification is required, and what people are told about the data stored about them |
| US-0402, US-0406, US-0407, US-0408 (planned) | Settings, closing an account, privacy choices and sessions. Closing an account would have to include the reading list. |
| US-0612 | Archiving and deleting must handle saved copies without broken links or errors (EPIC-06, not met) |
| Decided 2026-12-18 | The address of an archived article does not reveal that the article existed. This pulls against explaining the state of a saved item. |
| US-1001, US-1003, US-1006 (planned) | Terms for readers, list of what is stored on the device and records of personal data do not exist |
| EPIC-08 | Names "saved reading features" as something that members may get |

What the code has today is in `architecture.md` under "Accounts Today" and "What a Reference to an Article Meets".

## Invitation to write (US-0213)

Deployed 2026-12-29. `/skribenter` invites people who miss social-liberal debate and commentary to write for Torgny, in Swedish and English, with an e-mail link to the editors, instead of listing the current contributors. The product owner approved the wording.

- No page lists all contributors. A profile is reached from bylines, the author box, the homepage card, related contributors and search.
- US-0110 decided on 2026-12-15 that the About page presents nobody by name and links to the contributors page. That link stays, with the title of the invitation as its text.
- The link opens an e-mail to `torgny-magasin@auctum.se` with the subject "Jag vill skriva för Torgny" or "I would like to write for Torgny" and no text. The page links to the privacy policy beside the address, "Så hanterar vi dina uppgifter".
- US-0214 added the films, the guidebook, what happens after the first e-mail and a link to the terms, and made the kinds of text it asks for the same as those that can be chosen in the tool.

Where it touches the code is in `code-structure.md` under "Where the contributors page is named and used".

## Archive and delete (US-0612)

Deployed 2026-12-18. Decided by the product owner the same day, and built:

- Every editor can edit, archive and restore every article.
- An administrator role is in the tool (part of US-0605). Only an administrator can delete permanently, and only an article that is archived.
- The address of an archived article shows the ordinary not-found page. It does not reveal that the article existed.
- An archived article is kept until an administrator deletes it. It cannot be changed or published until it is restored, and it comes back as an unpublished draft at the same address.
- Every archive, restore and delete is recorded with who, when and an optional reason. The record outlives the article.
- Since US-0103, archiving one of two linked versions hides it from the other's readers, and deleting it removes the link.
- A contributor's text that waits for a decision cannot be archived.

How it is built is in `architecture.md` under "Archive and Delete".

## Versions of an article (US-0609)

Deployed 2026-12-22. An editor opens "Historik", chooses an earlier version and sees what differs from the text in the form. "Lägg tillbaka den här versionen" puts the old text in the form, where it is unsaved. Nothing reaches readers until it is saved and published. The address and the label stay as they are. An archived article and an external analysis can be compared but not put back. Ordinary saves are not kept. A contributor cannot see earlier versions.

This changed a decision from 2026-12-15 that the tool does not show the copies (`docs/epics/EPIC-06-editorial-operations-and-moderation.md`, Decisions). How it is built is in `architecture.md` under "Article Versions".

## Where the plans live

`docs/FEATURES.md` gives the status of every story, `docs/epics/` the stories and acceptance criteria, and `docs/epics/OPEN-QUESTIONS.md` the undecided product questions.

| Status on 2027-01-02, from `docs/FEATURES.md` and the epics | Stories |
|---|---|
| Deployed | US-0001, US-0002, US-0101, US-0102, US-0103, US-0104, US-0105, US-0108, US-0110, US-0111, US-0201, US-0202, US-0205, US-0206, US-0210, US-0211, US-0213, US-0214, US-0311, US-0403, US-0501, US-0502, US-0506, US-0601, US-0603, US-0607, US-0609, US-0612, US-0613, US-0614, US-0701, US-0703, US-0704, US-0705, US-0706, US-0710, US-0711, US-0713, US-0901, US-1002, US-1007, US-1013 |
| In progress or partly live | US-0106 (saving an article; released, but still marked in progress), US-0401 (accounts and sign-in), US-0605 (roles), US-1014 (measuring visits; nothing built) |

EPIC-02, EPIC-04 and EPIC-06 were read again on 2027-01-01, the others on 2026-12-30. Everything else is a planned draft that has not been reviewed. What readers see of sources (US-0107), processed images (US-0109) and the editorial calendar (US-0610) build on the editor tool. Terms for readers and records of personal data (US-1001, US-1006) are also only planned.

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
- Whether a contribution can have several authors, and which verification of a person is needed (EPIC-02, EPIC-04).
- The questions about changing a published text, corrections and complaints, saving an article, the privacy policy, and provider details and contact, above.
