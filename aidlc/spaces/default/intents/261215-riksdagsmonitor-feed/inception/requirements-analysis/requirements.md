# Requirements: analyses from Riksdagsmonitor

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), `[scan]` is `../reverse-engineering/developer-scan.md`, and `[feed]` is the code for Riksdagsmonitor's US-0210 as it stood on its branch on 2026-12-15. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

## Intent analysis

Riksdagsmonitor publishes AI-written, neutral analyses of the Riksdag and the government. Torgny wants to build on them, but today an editor has to find and copy them by hand.

After this work Torgny fetches each new, corrected or withdrawn analysis by itself, with its evidence. Editors see them in the tool, can read them, and can note which Torgny articles build on them. Nothing is ever published automatically. [desc]

## Functional requirements

### FR1 Receiving notifications [US-0710]

- **FR1.1** One address shall receive notifications from all configured sources. A notification says only what happened (`published`, `changed` or `withdrawn`), the analysis id and the version. [US-0710 AC1, AC2; feed]
- **FR1.2** Torgny shall verify an HMAC SHA-256 signature over the time and the body, with that source's own secret, before it does anything else. [US-0710 AC1]
- **FR1.3** An unknown source, a missing or wrong signature, and a time more than five minutes off in either direction shall be refused. The answer does not say which of them was wrong, and nothing is fetched or stored. [US-0710 AC1, AC9]
- **FR1.4** A valid notification that arrives again within five minutes shall be accepted and change nothing. After five minutes it is refused, as in FR1.3. [Q4; US-0710 AC3, AC9]
- **FR1.5** A signed notification with an unknown event, or an id or version in the wrong form, shall be refused without a fetch. [proposal]

### FR2 Fetching [US-0710]

- **FR2.1** Content shall be fetched only from the feed address configured for the source. An address in a notification, the index or an analysis is never fetched. [US-0710 AC2]
- **FR2.2** Every hour Torgny shall read the source's index, and fetch every version it does not have. [US-0710 AC4; the interval is a proposal]
- **FR2.3** Only analyses with text in Swedish or English shall be fetched. The 519 older ones without text are left out, and are not shown as faults. [Q1]
- **FR2.4** Before anything is stored, the file shall be checked against the format in "The feed" below, and its id shall be the one asked for. Extra fields that Torgny does not know are ignored. [US-0710 AC7; US-0701 AC5]
- **FR2.5** A fetch that fails, or a file that does not pass the check, shall be recorded as failed with the reason and the time. It is not shown as a new analysis, and is tried again at the next hourly read. [US-0710 AC7]
- **FR2.6** One analysis that fails shall not stop the others. [proposal]

### FR3 Storing [US-0710, US-0701]

- **FR3.1** Each received version shall be stored once, identified by source, id and version. The same version is never stored twice. [US-0710 AC3]
- **FR3.2** A version holds everything the source gave: titles, summaries and text in both languages, page links, type, dates, covered period, documents, the specialists' findings with sources and confidence, open questions, and corrections with reasons. What the source did not give is stored as missing and never filled in. [US-0710 AC3; US-0701 AC3]
- **FR3.3** A new version shall not change or remove an earlier one. [US-0710 AC3]
- **FR3.4** When the source withdraws an analysis, it shall be marked as withdrawn with the date and reason. Versions already received are kept. [US-0710 AC6]
- **FR3.5** Receiving an analysis shall never create, change, publish or unpublish an article. [US-0710 AC5, AC6]

### FR4 The list of analyses [US-0701, Q2]

- **FR4.1** The tool shall have a page that lists received analyses, the newest first, with title, type, source, publication date and status. [US-0701 AC1, AC2]
- **FR4.2** The statuses are new, corrected (the source has published a later version than the first one received) and withdrawn. [US-0701 AC2]
- **FR4.3** The list can be filtered by status and searched by title. [proposal]
- **FR4.4** Analyses that could not be fetched shall be shown apart from the list, with id, reason and time, until a fetch succeeds. [US-0701 AC5; US-0710 AC7]
- **FR4.5** The page shall show when the source was last read successfully, and warn when that is more than three hours ago or has never happened. [proposal]
- **FR4.6** The page shall say that a received analysis has not been approved or published by Torgny. [US-0701 AC5]

### FR5 Reading an analysis [Q2]

- **FR5.1** Every analysis shall have a page in the tool with its text, documents with links, the specialists' findings with confidence and sources, open questions, dates, covered period, version, and corrections with reasons. [Q2; US-0701 AC3]
- **FR5.2** The page shall name Riksdagsmonitor as the source, link to its page, and say that the analysis is made with AI. [US-0701 AC1; feed]
- **FR5.3** The editor can switch between Swedish and English where both exist. If one is missing, the page says so. [feed]
- **FR5.4** The latest version with text is shown. For a withdrawn analysis, that is the last one received before the withdrawal, under a clear notice. [US-0710 AC6]
- **FR5.5** Headings, lists, bold, italics, links and tables shall be readable. HTML in the text is shown as text and never run, and only https links can be followed. [scan; proposal]

### FR6 Linking articles to analyses [Q3]

- **FR6.1** An editor can link an article in the tool to one or more received analyses, and remove the link. [Q3; several analyses is a proposal]
- **FR6.2** The article shows the analyses it is linked to, and an analysis shows its linked articles. [Q3]
- **FR6.3** When an analysis is withdrawn, every article linked to it shall be flagged, in the article list and on the article's page in the tool. [US-0710 AC6; Q3]
- **FR6.4** The flag stays until an editor marks it as handled or removes the link. Who did it, and when, is recorded. [proposal]
- **FR6.5** Linking an article to an analysis that is already withdrawn shall flag it at once. [proposal]
- **FR6.6** Links and flags are for editors only. They do not change the article's text, label or publication, and readers cannot see them. [US-0710 AC6; proposal]

### FR7 More than one source

- **FR7.1** A source is a configuration: a name, a feed address and a secret. EU Parliament Monitor shall be possible to add later without a new function, if its feed has the same format. [US-0710 AC8]

### FR8 Keep the stories up to date

- **FR8.1** US-0710 and US-0701 are marked as in progress when the work starts, done when it is approved, and deployed at release. Met criteria are ticked. [project rule]
- **FR8.2** The answers in this document are recorded in EPIC-07, and the two criteria in US-0710 about repeated notifications are rewritten so that they agree. [Q4]

## Non-functional requirements

- **NFR1 Access.** Only signed-in editors can read analyses, links and flags. Automated tests show that a visitor, a signed-in person who is not an editor and a removed editor can neither read nor change them, and that none of them can store an analysis.
- **NFR2 Safe handling of outside content.** A fetch takes at most 10 seconds, follows no redirects and accepts at most 2 MB. The largest analysis today is about 80 kB. Content from a source is treated as data: it is never run and never decides what address is fetched.
- **NFR3 Secrets.** A source's secret has at least 32 characters. It is never in the code, a log, an answer or the tool.
- **NFR4 Answer time.** A notification is answered within 5 seconds, since Riksdagsmonitor gives up after 10. A slow or failed fetch does not change the answer; the hourly read catches up.
- **NFR5 Accessibility and language.** The new pages meet WCAG 2.2 AA, with no serious or critical violations in axe. They work from 320 to 1920 px without horizontal scrolling of the page, and follow the choice of Swedish or English.
- **NFR6 Readers are not affected.** No code for this is loaded on public pages, and the existing Lighthouse limits pass without being loosened.
- **NFR7 Release.** Each step works with the version that is live before it, and can be rolled back without losing data. If the feed or the secret is missing, the rest of Torgny works as before.
- **NFR8 Tests.** Each functional requirement in FR1 to FR7 has at least one test. A fake source is used to show that a wrong signature, an old time, an unknown source and a replay after five minutes are refused. Existing tests pass, and line coverage stays at or above 80%. [US-0710 AC9]
- **NFR9 Monitoring.** The production monitor checks that the receiving address answers and refuses an unsigned notification. Failed fetches and missed hourly reads can be found in the tool (FR4.4, FR4.5).

## The feed

This is what Torgny will rely on. [feed]

| Part | Content |
|---|---|
| Address | `https://riksdagsmonitor.netlify.app/feed/v1`, with `index.json` and `articles/<id>.json`. Public, no key |
| Version | 16 characters derived from the content. It changes when the content does, and says nothing about order |
| Notification | POST of `{ event, id, version }`, with the headers `X-Feed-Source`, `X-Feed-Timestamp` (seconds) and `X-Feed-Signature` (`sha256=` and the HMAC of `<timestamp>.<body>`) |
| Tries | Up to three, each with a new time and signature. More than 50 changes at once give no notifications, only a changed index |
| Withdrawn | The file stays, without text and evidence |

## Constraints

- The feed is not live yet: its address answered 404 on 2026-12-15. Torgny's part can be built and tested with a fake source, but not tried for real until Riksdagsmonitor has deployed US-0210.
- **Votes:** US-0710 asks for "every cited vote". The feed has no list of votes; it says that a vote is found through its committee report. Torgny stores what the feed gives, so that part of the criterion is met only through the documents, unless Riksdagsmonitor adds votes.
- There is no test copy of Torgny. A push to `main` deploys to production, so the release needs the product owner's approval. [scan]
- The product owner has to do three things before notifications work: set the shared secret in Torgny's Supabase project, set the same secret with Torgny's address in Riksdagsmonitor's `FEED_SUBSCRIBERS`, and add Torgny's host to the allowed addresses in Riksdagsmonitor's deploy job. The hourly read works without them.

## Assumptions

- [assumption] The feed goes live in the form described above. If it changes before then, "The feed" and FR2.4 are updated first.
- [assumption] The hourly read runs in Torgny's own database. The extensions for it (`pg_cron` and `pg_net`) are offered in the live project, but not yet turned on.
- [assumption] Every editor may see, link and handle every analysis, as there is only one role.

## Out of scope

- Publishing an analysis, or making an article from one (US-0704, US-0705, US-0711)
- Holding, selecting or rejecting an analysis (US-0704)
- Showing readers which analyses an article builds on (US-0703)
- Comparing versions, and flagging articles when an analysis is corrected rather than withdrawn (US-0707)
- Receiving from EU Parliament Monitor (US-0702)
- E-mail or other messages to editors when something arrives

## Open questions

- How readers shall be told that text is made with AI is still undecided in EPIC-07. Nothing here is shown to readers, so it does not stop this work.
