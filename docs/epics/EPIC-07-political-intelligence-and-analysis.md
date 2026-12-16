# EPIC-07: Political intelligence and analysis

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> External political analysis from Riksdagsmonitor and EU Parliament Monitor. Source identity, supporting references and provenance must be retained. The European Parliament MCP Server is a separate data and tool layer.

**Stories:** US-0701, US-0702, US-0703, US-0704, US-0705, US-0706, US-0707, US-0708, US-0709, US-0710, US-0711, US-0712, US-0713

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## Agreed order of work

Decided by the product owner on 2026-12-16:

1. **US-0705 and US-0706:** check them against their criteria and close the small gaps. Done and deployed on 2026-12-16 (pull request 24). One criterion in US-0705 waits for Riksdagsmonitor.
2. **US-0707, then US-0709:** compare new versions of an analysis, then handle source problems and corrections. They matter as soon as analyses are published and the source corrects or withdraws one.
3. **US-0711, then US-0712:** Torgny's own social-liberal analysis, then the independent review of each draft. US-0711 was built at the same time as the first step and deployed on 2026-12-16 (pull requests 22 and 23), with the editorial line approved. Editors can start drafts when the key to the AI service is set in Supabase. What is left to build is US-0712.

US-0702 (EU Parliament Monitor), US-0708 (currency of an analysis) and US-0713 (change the attitudes to the parties in the tool) have no place in this order yet.

## User Stories

**US-0701: Make Swedish political analyses available** 🚀 Deployed

- As an **editor**, in order to **support sustained coverage of the Swedish parliament and government**, I would like to **review analyses made available by Riksdagsmonitor**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-15.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Riksdagsmonitor is identified as the origin of the relevant analysis.
  - [x] **User experience:** Editors can identify available analyses and their status.
  - [x] **Technical/product behaviour:** The source identity, source references and available metadata are retained.
  - [x] **Business:** The story does not prescribe whether content is received through an API, files, MCP or another mechanism.
  - [x] An incoming analysis that is incomplete, duplicated or missing essential identity information is not silently treated as a new publishable item. Editors can distinguish source availability from editorial approval.
- **Dependencies:** TBD

**US-0702: Make European Parliament analyses available** 📋 Planned

- As an **editor**, in order to **support sustained coverage of the European Parliament**, I would like to **review analyses made available by EU Parliament Monitor**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** EU Parliament Monitor is identified as the analysis source.
  - [ ] **User experience:** Editors can identify available analyses and their status.
  - [ ] **Technical/product behaviour:** Source identity, supporting references and available metadata are retained.
  - [ ] **Business:** The European Parliament MCP Server is not presented as the analysis publication itself; it is a separate data and tool layer in the ecosystem.
  - [ ] The analysis source is identified as EU Parliament Monitor. The European Parliament MCP Server is not displayed as the author or publisher of the analysis.
- **Dependencies:** TBD

**US-0703: Preserve provenance and evidence** 🚀 Deployed

- As an **editor or reader**, in order to **assess where an analysis's claims come from**, I would like to **see its origin and supporting sources**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-16
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Externally generated analysis remains distinguishable from Torgny's own journalism and contributor content.
  - [x] **User experience:** Published analysis identifies its source system and provides available source references.
  - [x] **Technical/product behaviour:** Source identifiers, document links, timestamps and other available provenance metadata are retained.
  - [x] **Technical/product behaviour:** Missing source information is not fabricated or presented as verified.
  - [x] Every displayed reference corresponds to metadata actually supplied or independently added during review. A missing, malformed or unavailable reference is identified as such and is not fabricated.
- **Dependencies:** TBD

**US-0704: Review an external analysis before publication** 🚀 Deployed

- As an **editor**, in order to **ensure that Torgny can apply appropriate editorial standards**, I would like to **assess an external analysis before publishing it**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-16. No external analysis is published yet.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Editors can inspect the analysis, its references and available quality information.
  - [x] **Business:** Editorial selection is distinct from the source system's generation of the analysis.
  - [x] **Technical/product behaviour:** An analysis can be held, selected, rejected or marked for further review.
  - [x] **Business:** Whether every analysis requires manual approval remains a policy decision to resolve before release.
  - [x] An analysis cannot be published merely because it was received. The editorial decision and any required review status are visible, and rejection or hold does not delete the source record.
- **Notes:** Decided by the product owner on 2026-12-15:
  - Every analysis needs a recorded decision by an editor before it can be published. Any editor can decide, and the same editor may publish.
  - A decision applies to the version that the editor read. A new version needs a new decision before it can be published. What is already published stays as it is.
  - A published analysis says before the text that it is written with AI by Riksdagsmonitor, and that an editor at Torgny has chosen to publish it.
  - This story publishes the analysis unchanged, with its source, and records the decisions. The AI-written perspective comes next, in US-0711.
- **Dependencies:** TBD

**US-0705: Publish an analysis in one or both languages** 🚀 Deployed

- As an **editor**, in order to **ensure that it can reach the relevant audience**, I would like to **publish an external analysis in Swedish, English or both**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-16. Not met: original language and translation status, which Riksdagsmonitor's feed does not give (see Notes).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** A source analysis can be published in one language without requiring a second-language version.
  - [x] **User experience:** Available language versions are linked and can be switched.
  - [ ] **Technical/product behaviour:** Original source language, translated language and translation status are retained.
  - [x] **Technical/product behaviour:** Source provenance is preserved in every language version.
  - [x] **Business:** Translation does not imply that the underlying analysis was independently reproduced or verified.
  - [x] Each language version preserves the same underlying source-analysis identity. A translation is not represented as a separate independently generated analysis.
- **Notes:** Decided by the product owner on 2026-12-16:
  - The criterion about original language, translated language and translation status stays open. It waits for Riksdagsmonitor, whose feed does not say any of it. For each analysis Torgny needs:
    - the language it was first written in
    - for each other language, that it is a translation, and the status of that translation: made by machine, reviewed or approved
  - Until then, the link between the two says "Samma analys på engelska" or "Samma analys på svenska". It says nothing about a translation, an original or a check.
- **Dependencies:** TBD

**US-0706: Browse Swedish and European political coverage** 🚀 Deployed

- As a **reader**, in order to **ensure that I can follow the institutions and issues that matter to me**, I would like to **distinguish Swedish political coverage from European Parliament coverage**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-16.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Readers can browse both coverage areas.
  - [x] **Technical/product behaviour:** Coverage area is structured metadata, independent of publication language.
  - [x] **Business:** Swedish coverage is not restricted to Swedish-language content, and European coverage is not restricted to English-language content.
  - [x] Coverage area and language can be filtered independently. A reader can find Swedish coverage published in English and European coverage published in Swedish.
- **Notes:** Decided by the product owner on 2026-12-16: the first criterion counts as met with the page Sverige, the page EU and the filter for coverage area. There is no separate page for European coverage.
- **Dependencies:** TBD

**US-0707: Review new versions of political analyses** 📋 Planned

- As an **editor**, in order to **avoid publishing stale or duplicate analysis**, I would like to **identify and compare updated versions received from an analysis source**.
- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] An updated source item can be associated with the previously received analysis when a reliable identity or relationship is available.
  - [ ] Editors can distinguish a new analysis from a revised version of an existing analysis.
  - [ ] Available version dates and source metadata are retained.
  - [ ] An update does not silently overwrite an already published Torgny version.
  - [ ] Editors can decide whether the update requires review, republication or no action.
  - [ ] If the relationship to an earlier item cannot be established reliably, the system does not guess that the items are the same.
- **Dependencies:** US-0701, US-0702, US-0703, US-0704

**US-0708: Assess the currency of an analysis** 📋 Planned

- As an **editor or reader**, in order to **understand the time relevance of a political analysis**, I would like to **see when it was produced and what period or events it covers**.
- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Available production, publication and source-update dates are distinguishable.
  - [ ] The covered period or relevant event date is displayed when supplied by the source or established during editorial review.
  - [ ] Missing dates or coverage information are not invented.
  - [ ] Editors can flag an analysis for review when its context may have become outdated.
  - [ ] A freshness indicator does not imply that the analysis is factually correct or independently verified.
- **Dependencies:** US-0701, US-0702, US-0703, US-0704

**US-0709: Handle source problems and analysis corrections** 📋 Planned

- As an **editor**, in order to **maintain trust in published analysis**, I would like to **record and respond to broken, changed or disputed source material**.
- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Editors can identify a source reference that is unavailable, changed or reported as incorrect.
  - [ ] The issue can be recorded and linked to the affected analysis and language versions.
  - [ ] Editors can decide whether to add a notice, update the analysis, temporarily unpublish it or take no action.
  - [ ] Material corrections are visible to readers in accordance with the correction policy.
  - [ ] The original source reference and the editorial handling history are retained where appropriate.
  - [ ] The system does not replace a failed source with an unrelated source or claim verification that did not occur.
- **Dependencies:** US-0703, US-0704, US-0607, US-0108


**US-0710: Receive analyses from Riksdagsmonitor** 🚀 Deployed

- As an **editor**, in order to **have new and corrected analyses available as soon as they are published**, I would like to **receive them from Riksdagsmonitor automatically, with their evidence**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-15. The first analyses arrived 2026-12-16. Not met: cited votes are not stored, because Riksdagsmonitor's feed does not list them. They can be found through the cited committee reports.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Technical/product behaviour:** One ingest function accepts notifications only from configured sources. It verifies an HMAC SHA-256 signature over the timestamp and the body with that source's own secret, and refuses an unknown source, a bad signature or a timestamp more than five minutes off.
  - [x] **Technical/product behaviour:** A notification holds only the event, the analysis id and the version. Torgny fetches the content from the feed URL configured for that source, never from a URL given in the notification.
  - [ ] **Technical/product behaviour:** Each received analysis is stored as a source record keyed on source, id and version, with the text, every cited `dok_id` and vote, and the specialists' evidence as supplied. A repeated notification within five minutes, for a version already stored, is accepted and changes nothing.
  - [x] **Technical/product behaviour:** A scheduled read of the source's feed index picks up any version that no notification announced.
  - [x] **Business:** Receiving an analysis never publishes anything. It becomes available for editorial review (US-0701, US-0704).
  - [x] **Business:** A withdrawal from the source marks the source record as withdrawn and flags every Torgny article built on it for editorial handling (US-0709). Nothing is unpublished automatically.
  - [x] A fetch that fails, or content that does not match the expected format, is recorded as failed with its reason and is not treated as a new item. It is tried again on the next scheduled read.
  - [x] Adding EU Parliament Monitor as a source requires only a new source configuration, not a new function (US-0702).
  - [x] Tests with a fake source show that a bad signature, an old timestamp, an unknown source and a notification replayed after more than five minutes are all refused, and that one replayed within five minutes changes nothing.
- **Notes:** Decided by the product owner on 2026-12-15, for this story and US-0701:
  - Torgny receives only analyses that have a text in Swedish or English. The others in the source's index are left out.
  - Editors get a list of the received analyses and a page to read each one.
  - Linking an article to an analysis, and the flag on the article when the analysis is withdrawn, are built now, with this story.
  - A correct notification that is repeated within five minutes is accepted and changes nothing. After that it is refused as too old.
- **Dependencies:** US-0701, US-0703, US-0707; Riksdagsmonitor US-0210 (article feed and notifications)

**US-0711: Write a social-liberal analysis from a source analysis** 🚀 Deployed

- As an **editor**, in order to **offer readers Torgny's social-liberal reading of what happens in the Riksdag**, I would like to **have a draft written from a Riksdagsmonitor analysis and its evidence**.

- **Epic:** EPIC-07
- **Status:** Deployed 2026-12-16. The product owner has approved the editorial line and confirmed that Riksdagsmonitor is their own service, so its analyses may be used. The first piece was written and published the same day. Not met: the criteria on fair presentation and on the party matrix are written into the instructions, but nobody has judged the first piece by them.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Technical/product behaviour:** A background job, separate from the ingest function, writes the draft from the source record's findings and evidence. It does not rewrite the source's neutral text with a slant.
  - [x] **Business:** The perspective is the one set out in Torgny's written editorial line. The writer reads that document itself, never a summary of it.
  - [x] **Technical/product behaviour:** Every factual claim in the draft points to a document or a finding in the received analysis, by the id and address that the source gave. A claim without one is marked for the editor. Votes are added when Riksdagsmonitor sends them. The draft adds no facts that the source record does not support.
  - [ ] **Business:** The strongest argument of each opposing party or position is presented fairly before it is answered. No opponent is made to look foolish.
  - [x] **Business:** Opinion is written as Torgny's view and is never presented as a finding of Riksdagsmonitor.
  - [ ] **Business:** A matrix with Torgny's attitude to each Swedish political party guides the opinion in the draft: tone, emphasis and judgement. It never changes facts, and the criteria above on evidence and fair presentation apply to every party, whatever its attitude in the matrix.
  - [x] **User experience:** The attitudes to the parties are internal and are not published for now. A perspective piece is marked as Torgny's opinion and links to the editorial line.
  - [x] **Technical/product behaviour:** The draft is saved with origin editorial and status draft, with provenance naming the Riksdagsmonitor analysis, its version and a link. It is distinguishable from the source analysis itself (US-0703).
  - [x] **Business:** A draft is never published without an editorial decision (US-0704).
  - [x] **Technical/product behaviour:** The tokens and cost of each draft are recorded, and a draft that would exceed the configured budget is not started.
  - [x] When the source analysis gets a new version, every draft and published article built on it is flagged for review (US-0707) and is not rewritten automatically.
- **Notes:** Decided by the product owner on 2026-12-14: perspective pieces are written in Torgny, never in Riksdagsmonitor, which publishes only its neutral analysis. A perspective piece is Torgny's editorial content built on an external source, not an external analysis.
  Decided by the product owner on 2026-12-15: an AI agent writes the piece, guided by the party matrix above. The example given was SD very negative, C negative, S neutral leaning negative, L negative, V neutral and MP neutral. M and KD are not set. The final matrix is settled when the editorial line is written. The story follows US-0703 and US-0704.
  Decided by the product owner on 2026-12-16:
  - An editor asks for a draft with a button on the analysis, and only when the analysis is selected. Nothing else starts one.
  - Until the independent review (US-0712) is built, an editor may publish a draft after reading it.
  - After the first piece: the attitudes to the parties are not published for now. They still guide the writer, and the published editorial line says that the AI also follows internal guidelines. Editing them in the tool is US-0713.
  - After the first piece: a piece that Claude writes is an "Analys" and not a "Ledare". It keeps the attitude and the marks "Torgnys åsikt" and "Skriven med hjälp av AI".
  - Claude proposes the editorial line from the About page and the party matrix. The product owner changes and approves it before it is used or published.
  - M and KD are neutral leaning negative. The rest of the matrix is the example of 2026-12-15.
  - A published piece says that it is written with the help of AI.
  - A factual claim points to a document or a finding in the received analysis. The criterion on evidence above is reworded: it asked for a `dok_id` or a vote, but Riksdagsmonitor's feed has no votes and its document ids are not guaranteed to be dok_ids.
  - Anthropic's Claude Opus 5.5 writes the drafts, for at most 10 US dollars per calendar month.
- **Dependencies:** US-0703, US-0704, US-0710

**US-0712: Review a perspective draft before an editor decides** 📋 Planned

- As an **editor**, in order to **publish perspective pieces that are factually sound and fair to opponents**, I would like to **receive an independent review of each draft with it**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Technical/product behaviour:** Two reviewers, neither of them the writer, read each draft separately and never see each other's reports.
  - [ ] **Technical/product behaviour:** The cold reader receives only the draft. It reports what it understood, whether it could tell opinion from fact, and whether it could tell that the piece is Torgny's view based on a Riksdagsmonitor analysis.
  - [ ] **Technical/product behaviour:** The source reviewer reads the draft against the source record and reports every factual claim the evidence does not support and every opinion stated as fact.
  - [ ] **Business:** Both reviewers report any opposing position that is caricatured or left out.
  - [ ] **User experience:** The reviewers change nothing. Their findings are shown to the editor with the draft, sorted as A, B or C.
  - [ ] A draft with an A finding cannot be published until an editor has recorded a decision on that finding.
  - [ ] **Technical/product behaviour:** Publishing records the editor who approved the piece, so that editorial responsibility is identifiable.
- **Dependencies:** US-0704, US-0711

**US-0713: Change Torgny's attitude to the parties in the editor tool** ✅ Done

- As the **product owner**, in order to **keep Torgny's attitude to each party up to date without a developer**, I would like to **see and change the attitudes in the editor tool, without any effect on articles that are already written**.

- **Epic:** EPIC-07
- **Status:** Done 2026-12-16, approved by the product owner. Not yet deployed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Given a signed-in editor, when they open the page for the attitudes, then they see the current attitude to each party in the Riksdag, and who changed it last and when.
  - [x] **Business:** Only the product owner can change the attitudes for now. Given another editor, when they open the page, then they can read the attitudes but not change them, and see who can.
  - [x] **User experience:** Given a changed attitude, when the product owner saves it, then it applies from the next draft, without a new release of the site.
  - [x] **Business:** Given articles and drafts that are already written, when an attitude is changed, then their text, publication and labels stay exactly as they are. Nothing is rewritten or flagged because of the change.
  - [x] **Technical/product behaviour:** Each change makes a new version, and earlier versions are kept. An editor can see which version a piece was written from.
  - [x] **Technical/product behaviour:** Given a draft that is being written, when an attitude is changed, then that draft is finished with the version it was started with.
  - [x] **Business:** The attitudes are not published. Only editors can read them: not readers, not through the public API, and not in the site's files. From this story on they are not in the public source code either. Its history in Git is left as it is.
  - [x] **User experience:** Given that somebody else has changed the attitudes since the page was opened, when the product owner saves, then nothing is written over without the product owner being told.
- **Notes:** Asked for by the product owner on 2026-12-16. After the release, no draft can be written until the product owner has the right to change the attitudes and has saved all eight (see `supabase/README.md`).
- **Decided by the product owner on 2026-12-16:**
  - Only the product owner changes the attitudes for now. All editors can read them.
  - The rest of the editorial line, which readers see, stays outside the tool. A change to it takes a new approval and a release.
- **Dependencies:** US-0711


## Outstanding product decisions

  - [ ] What minimum source metadata is required before an analysis can be considered for publication?
  - [x] Which analysis types require mandatory human review, and who is qualified to perform it? **Decided 2026-12-15:** every analysis needs a recorded decision by an editor before it can be published. Any editor can decide, and the same editor may publish (US-0704).
  - [ ] How should an analysis be treated when its source system republishes or retracts it? **Partly decided 2026-12-15:** a decision applies to the version that the editor read. A new version needs a new decision before it can be published, and what is already published stays as it is (US-0704). Still open: how editors compare versions (US-0707), and what readers are told after a correction or a withdrawal (US-0709).
  - [x] Should Torgny display an explicit AI-generated label and, if so, what wording and placement should be used? **Decided 2026-12-15:** yes, on every published external analysis. It says before the text that the analysis is written with AI by Riksdagsmonitor and that an editor at Torgny has chosen to publish it (US-0704). Perspective pieces are a question of their own, below.
  - [x] Who writes and owns the editorial line document that describes Torgny's social-liberal outlook for US-0711? **Decided 2026-12-16:** Claude proposes the text, and the product owner changes and approves it. It is neither used nor published before that.
  - [x] Is a perspective piece labelled as AI-generated, or does named editorial responsibility cover it? **Decided 2026-12-16:** it is labelled. Before the text it says that it is Torgny's opinion and written with the help of AI ("Skriven med hjälp av AI"). Background: From 2 August 2026, Article 50(4) of the AI Act requires a disclosure for AI-generated text that informs the public on matters of public interest, unless it has been under human review and someone holds editorial responsibility; the Commission's guidelines read that exception narrowly.
  - [x] Which Riksdagsmonitor analysis types get a perspective piece, and how many per day or week? **Decided 2026-12-16:** any type, when an editor has selected the analysis and asks for a draft. There is no set number: the budget of 10 US dollars per month is the limit.
