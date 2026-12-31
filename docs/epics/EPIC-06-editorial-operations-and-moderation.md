# EPIC-06: Editorial operations and moderation

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Editorial workflows, translation review, publication controls and community moderation. Editorial and moderation decisions must be transparent, auditable where appropriate and consistently applied across both languages.

**Stories:** US-0601, US-0602, US-0603, US-0604, US-0605, US-0606, US-0607, US-0608, US-0609, US-0610, US-0611, US-0612, US-0613, US-0614

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0601: Review and manage submitted contributions** ✅ Done

- As an **editor**, in order to **ensure that Torgny can maintain clear publication standards**, I would like to **review submitted contributions**.

- **Epic:** EPIC-06
- **Status:** Done 2026-12-31, built as part of US-0201 and not yet released (PR #44). Every contribution needs an editor's approval, and nobody can publish without it.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Editors can identify new, pending, accepted, rejected and published submissions.
  - [x] **User experience:** Editors can provide a decision or feedback to the contributor.
  - [x] **Technical/product behaviour:** Submission status and relevant status changes are recorded.
  - [x] **Business:** The review policy distinguishes open self-publishing from content that requires prior editorial approval; the policy must be explicit before launch.
  - [x] A decision is recorded against the correct submission and the contributor can distinguish pending, accepted, rejected and returned-for-revision states. Repeated review actions do not create conflicting simultaneous decisions.
- **Dependencies:** TBD

**US-0602: Feature selected contributions** 📋 Planned

- As an **editor**, in order to **ensure that high-quality contributions can reach a wider audience**, I would like to **feature selected contributor articles**.

- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Featuring is an editorial decision and does not change the authorship or origin of the content.
  - [ ] **User experience:** Featured content can be highlighted in agreed placements such as the homepage or newsletters.
  - [ ] **Technical/product behaviour:** Featured status is separate from ordinary publication status.
  - [ ] **Business:** Contributors are not promised featuring in exchange for payment.
  - [ ] Featured status can be added and removed without changing authorship, publication status or contributor ownership. Expired or removed features no longer appear in featured placements.
- **Dependencies:** TBD

**US-0603: Manage editorial content and publication schedules** 🚀 Deployed

- As an **editor**, in order to **ensure that Torgny can operate a consistent editorial calendar**, I would like to **manage publication status and scheduling**.

- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-15: the editor tool at `/redaktion`.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Authorized editors can create, review, schedule, publish, update and unpublish editorial content.
  - [x] **Technical/product behaviour:** The system records relevant publication state and timestamps.
  - [x] **Technical/product behaviour:** Permissions restrict editorial actions to authorized roles.
  - [x] **Business:** Updates and corrections can be distinguished from original publication.
  - [x] Scheduling uses a clearly identified time zone and does not publish an item before its scheduled time. Failed publication is visible to authorized editors and leaves the prior public state intact.
  - [x] **User experience:** The editor can select the article's language. The language is preserved when the article is edited or republished. (Moved from US-0102.)
- **Dependencies:** TBD

**US-0604: Moderate comments and debate** 📋 Planned

- As a **moderator**, in order to **ensure that Torgny can maintain a safe and constructive community**, I would like to **review reports and take moderation actions**.

- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Moderators can review reported content and available context.
  - [ ] **User experience:** Authorized moderators can take documented actions such as dismissing a report, hiding content, removing content or escalating an issue.
  - [ ] **Technical/product behaviour:** Moderation actions and reasons are recorded for authorized review.
  - [ ] **Business:** Moderation rules are published and applied consistently across Swedish and English.
  - [ ] **Business:** Moderation decisions are not based solely on disagreement with a viewpoint.
  - [ ] Each moderation action identifies the affected content, action, reason, responsible moderator and time. A report being dismissed does not automatically remove content, and a moderation action does not silently alter unrelated content.
- **Dependencies:** TBD

**US-0605: Manage roles and permissions** 🚧 In progress

- As a **publication administrator**, in order to **ensure that editorial, moderation, contributor and commercial responsibilities remain controlled**, I would like to **assign appropriate roles**.

- **Epic:** EPIC-06
- **Status:** In progress since 2026-12-15. Live: one role, editor, which an administrator gives and takes away in Supabase. Missing: the other roles, and managing roles in the tool.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Roles distinguish readers, contributors, editors, moderators, administrators and commercial staff where required.
  - [x] **Technical/product behaviour:** Users can only perform actions permitted by their role.
  - [ ] **Technical/product behaviour:** Commercial permissions do not grant editorial control.
  - [ ] **Technical/product behaviour:** Sensitive administrative actions are auditable.
  - [ ] A user cannot grant themselves or another user permissions beyond their own authority. Role changes take effect consistently and sensitive changes retain an audit record.
- **Dependencies:** TBD

**US-0606: Review translations** 📋 Planned

- As an **editor**, in order to **ensure that the meaning and terminology of published material are preserved across languages**, I would like to **review translations**.

- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Editors can identify the original language, translated language and translation status.
  - [ ] **User experience:** Editors can edit or approve a translation without changing the original.
  - [ ] **Technical/product behaviour:** Approval status is recorded per language version.
  - [ ] **Business:** Political, legal and institutional terminology receives appropriate attention.
  - [ ] **Business:** The published translation status is not overstated.
  - [ ] An approved translation is tied to the exact language version reviewed. Editing the translation after approval changes its review state or otherwise makes the need for re-review visible.
- **Dependencies:** TBD

**US-0607: Manage corrections and complaints** 🚀 Deployed

- As an **editor**, in order to **ensure that readers can trust Torgny's handling of errors and concerns**, I would like to **manage corrections and complaints about published material**.

- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-23 (pull request #37)
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Readers can find a clear route to report a factual concern.
  - [x] **User experience:** Editors can record a correction and publish an appropriate notice.
  - [x] **Technical/product behaviour:** Material changes and correction history are recorded.
  - [x] **Business:** Corrections preserve transparency about what changed and why.
  - [x] A correction is associated with the affected publication and language version. A complaint is not automatically treated as proof of an error, and the editorial outcome is recorded.
- **Decided 2026-12-23:**
  - Readers report an error by e-mail, with a link on every article that fills in its headline and address. There is no form, and Torgny stores nothing about the person who reports.
  - Factual errors that affect understanding are corrected visibly. Spelling mistakes and polished wording are not. The editor decides, and the tool shows this guideline.
  - Readers see a line by the date of publication and the correction below the text. Other changes have their own "Updated" date (US-0108).
  - Reports and corrections are kept when an article is permanently deleted, with its headline and address but not its text.
- **Dependencies:** TBD

**US-0608: Review a moderation appeal** 📋 Planned

- As an **authorized moderator or reviewer**, in order to **apply moderation rules fairly**, I would like to **review and decide an appeal separately from the original moderation action**.
- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] An authorized reviewer can access the appeal, original decision, relevant content and recorded reason without unnecessary exposure of reporter identity.
  - [ ] The reviewer can uphold, modify or reverse the original decision, or request further review.
  - [ ] The appeal outcome and reason are recorded.
  - [ ] The participant receives the outcome through the established communication channel.
  - [ ] Where practical, an appeal is not decided solely by the same person whose decision is being challenged; the operating policy remains to be agreed.
- **Dependencies:** US-0604, US-0605, US-0310

**US-0609: Maintain editorial content versions** 🚀 Deployed

- As an **editor**, in order to **work safely on content that may already be published**, I would like to **review and manage editorial revisions and versions**.
- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-22: a working version beside the published one, a kept copy of every published version, and comparing a kept version with the text in the form and putting it back there. Linked language versions moved to US-0103.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] Authorized editors can distinguish the currently published version from an unpublished working revision.
  - [x] A working revision does not replace the public version until an authorized publication action occurs.
  - [x] The editor can identify who made a revision and when it was saved.
  - [x] The editor can compare or otherwise inspect relevant differences between versions where the product supports it.
  - [x] A failed save or publication does not silently discard the last successfully stored version.
- **Dependencies:** US-0603

**US-0610: Manage the editorial calendar** 📋 Planned

- As an **editor**, in order to **coordinate upcoming publication**, I would like to **view and manage a shared editorial calendar**.
- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Authorized editors can view planned, scheduled and published items in a calendar-oriented overview.
  - [ ] Calendar entries identify the content item, planned publication time, language, responsible editor and current status where available.
  - [ ] Authorized editors can update planning information without unintentionally publishing or changing article content.
  - [ ] Conflicting or missing scheduling information is made visible to the editor.
  - [ ] Calendar visibility follows editorial permissions and does not expose unpublished material publicly.
- **Dependencies:** US-0601, US-0603, US-0605

**US-0611: Apply and review participation restrictions** 📋 Planned

- As an **authorized moderator**, in order to **enforce community rules proportionately**, I would like to **apply, review and end temporary or permanent participation restrictions**.
- **Epic:** EPIC-06
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Authorized moderators can apply only the restriction types permitted by the moderation policy.
  - [ ] A restriction records its scope, reason, start time, duration or review condition, and responsible moderator.
  - [ ] The affected user receives an appropriate explanation and information about any appeal route.
  - [ ] Temporary restrictions end or become reviewable according to their recorded terms.
  - [ ] The system prevents a restricted account from performing the actions covered by the restriction.
  - [ ] Restrictions do not silently remove unrelated account access or paid entitlements.
- **Dependencies:** US-0604, US-0605, US-0608

**US-0612: Create, edit, archive and delete articles with role-based restrictions** 🚀 Deployed

- As a **publication administrator**, in order to **keep control over who can change or remove what Torgny has published**, I would like to **restrict who may create, edit, archive and permanently delete an article, and keep archiving separate from deleting**.
- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-18 (pull request #27). Archive, restore, permanent delete, the administrator right and the record are built. The contributor rules wait for US-0201, and comments (EPIC-03) do not exist yet.
- **Context:** Today every editor can create, change, publish and unpublish every article, and nothing can be deleted (see Decisions below). This story adds limits on who may edit, and two ways to remove an article: archive (soft delete, reversible) and hard delete (permanent).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Create:** Editors can create an article. Contributors create only their own (US-0201).
  - [ ] **Read:** Editors can see every article in the tool, including archived ones. Readers see only published articles. A contributor sees only their own drafts and archived articles.
  - [ ] **Edit:** An editor can edit any article that is not archived. A contributor can edit only their own article, and only within what US-0211 allows. Every other attempt is refused by the server, not just hidden in the interface.
  - [x] **Archive (soft delete):** An editor can archive an article. An archived article disappears from the public site, search, lists, feeds and link previews, and its address shows the not-found page. Its text, versions, images and history are kept.
  - [x] **Restore:** An editor can restore an archived article. It comes back as unpublished, with the same address, and is published again only when someone publishes it.
  - [x] **Hard delete:** Only an administrator can delete an article permanently, and only an article that is already archived. The tool asks for explicit confirmation naming the article. The text, its versions and the images used only by that article are removed, and the address is not reused by another article.
  - [x] **Archive vs delete:** The tool presents archiving as the normal way to remove an article, and keeps permanent deletion as a separate, clearly marked administrator action.
  - [x] **Audit:** Every archive, restore and hard delete records who did it, when and why. The record remains after a hard delete.
  - [ ] **Related content:** Archiving or deleting an article handles its language versions (US-0103), comments (EPIC-03) and saved copies (US-0106) consistently, without broken links or errors for readers.
    - Language versions (US-0103): when a version is archived, the other one stops linking to it but keeps the relationship, which is back for readers when the version is restored and published. When a version is permanently deleted, the relationship is deleted with it and the other article works as before.
    - Comments and saved copies do not exist yet.
- **Decided 2026-12-18:**
  - Every editor can edit, archive and restore every article, as today.
  - An administrator role is added in the tool (part of US-0605). Only an administrator can permanently delete, and only an archived article.
  - The address of an archived article shows the ordinary not-found page (404). It does not reveal that the article existed.
  - An archived article is kept until an administrator deletes it. Retention periods and legal hold come with the open question "Content lifecycle and retention".
  - Contributors have no accounts yet (US-0201), so their rules wait for that story.
- **Dependencies:** US-0603, US-0605 (roles), US-0609 (versions), US-0211, and the open question "Content lifecycle and retention".


**US-0613: Review and redesign the editor tool** 🚀 Deployed

- As an **editor**, in order to **write, review and publish articles quickly and without mistakes**, I would like **the editor tool to be reviewed as a whole and redesigned where it no longer serves the way I work**.
- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-18 (pull request #28). Decided: the product owner walks through their tasks; all of it is built in one piece of work after a clickable mockup is approved; laptop and desktop only; the "Measured" criterion is dropped.
- **Context:** The editor tool has grown story by story: the article list and editor (US-0603), contributors, source analyses and their review, AI drafts, party attitudes, and now archive and delete (US-0612). Each part was added where it fit at the time, so the tool has never been looked at as one whole.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Review first:** Before anything is changed, the tool is reviewed with the editors who use it: their most common tasks, where they get stuck, and what they work around. The findings are written down with a proposed redesign, and the product owner approves the redesign before it is built.
  - [x] **Navigation:** An editor can reach every part of the tool (articles, analyses, contributors, party attitudes) from one consistent menu, and always sees where they are.
  - [x] **Article list:** An editor can find an article by headline, state, language, format, contributor and date, and sees at a glance what needs attention (unpublished changes, flagged sources, AI drafts to review, scheduled items).
  - [x] **Article editor:** The fields, the preview, the publish actions and the source and AI information are arranged so that the most common tasks need the fewest steps, and actions that remove or publish content are clearly separated from ordinary editing.
  - [x] **Consistency:** Buttons, confirmations, messages, states and labels look and behave the same way across all pages.
  - [x] **Accessibility:** The redesigned tool meets WCAG 2.1 AA: it can be used with the keyboard alone and with a screen reader, and contrast and focus are visible.
  - [x] **Nothing lost:** Every task the tool supports today can still be done after the redesign, and the database rules on who may do what are unchanged.
  - ~~**Measured:** The tasks found in the review take fewer steps or less time after the redesign, compared with before.~~ Dropped by the product owner, 2026-12-18.
- **Dependencies:** US-0603, US-0612, US-0605

**US-0614: Find a lead image on Wikimedia Commons** 🚀 Deployed

- As an **editor**, in order to **give articles, AI drafts included, a fitting and lawful lead image without hunting for one elsewhere**, I would like **to search Wikimedia Commons from the editor tool and use the image I pick, with its credit filled in for me**.
- **Epic:** EPIC-06
- **Status:** Deployed 2026-12-18 (PR #29). Decided: the search runs through a new Supabase function; the credit stays plain text plus a link to the Commons page; public domain, CC0, CC BY and CC BY-SA can be picked; offered for the lead image and body images; the plain search and AI help are built together.
- **Context:** An article has one lead image (address, alt text, credit), uploaded by hand to Torgny's storage. The public site and its link previews only serve images from that storage. Wikimedia Commons holds only freely licensed files, and its API returns each file's licence, author, source and whether attribution is required. Wikipedia's own local files can be non-free and are not searched.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Search:** From the lead image field an editor can search Wikimedia Commons by words and sees about 12 results as thumbnails, each with its licence and author.
  - [x] **Use an image:** When the editor picks a result, the file is copied into Torgny's image storage and set as the lead image; the article never links to Wikimedia for the image itself.
  - [x] **Credit and licence:** The credit is filled in from the file's data (author, licence name, "via Wikimedia Commons", with links to the source and the licence) and shown with the image on the public page. An image whose licence is not free, or whose author or licence cannot be read, cannot be picked. (Decided: the credit links to the file's Commons page, which names the licence.)
  - [x] **Errors:** When Commons is busy or does not answer, the editor sees a clear message and can try again; nothing in the article changes.
  - [x] **Editor decides:** Only a signed-in editor can search and pick; the tool never sets an image by itself.
  - [x] **Good citizen:** Calls to Commons go through Torgny's server with an identifying User-Agent and few requests, as Wikimedia asks.
  - [x] **AI help (second step):** AI suggests search words from the headline and lead, which the editor can change, and writes a Swedish alt text for the picked image, which the editor can edit. Its cost counts against the monthly AI budget.
  - [x] **Accessibility:** The search dialog works with the keyboard and a screen reader (WCAG 2.1 AA).
- **Dependencies:** US-0603, US-0613

## Decisions

Made 2026-12-15, with the editor tool:

- There is one role, editor. Every editor can change and publish every article. "Review" in US-0603 is met by the preview; approval by a second person belongs to a later story.
- Only someone with administrator access to Supabase adds and removes editors. Removing one works at their next request.
- Changes to a published article stay in a working version until the editor presses "Publicera ändringar". The article then keeps its original date and place in the lists.
- Publishing again after unpublishing counts as a new publication with a new date. The address stays the same.
- Times are given and shown in Swedish time. A scheduled article becomes public by itself.
- The address is locked from the first publication. A contributor's address is set when they are added.
- If somebody else has saved the article meanwhile, the save is refused and nobody's text is overwritten.
- Sponsored articles and external analyses keep their label, and the tool cannot set it. (US-0904)
- Publishing requires alt text for every image. A missing photo credit is pointed out but does not stop the publication.
- A copy of every published version is kept. Editors can compare a copy with the text in the form and put it back in the form, where it is unsaved until they save it. Nothing reaches readers until they publish. The address and the label stay as they are. Ordinary saves are not kept. (US-0609, changed 2026-12-21: before that the tool did not show the copies.)
- Contributors cannot be deleted in the tool. Articles can be archived by every editor and permanently deleted by an administrator (US-0612, decided 2026-12-18); images go with a deleted article when nothing else uses them.
- An uploaded image has a public address that is hard to guess, also before the article is published. The text of a draft is never public.

## Outstanding product decisions

  - [ ] What is the exact publication policy for direct self-publishing versus editorial review?
  - [ ] Who may appoint, suspend and remove editors, moderators and commercial users?
  - [ ] Should appeals be reviewed by a different moderator whenever staffing allows?
  - [x] Which editorial changes require a visible correction notice rather than a routine update? **Decided 2026-12-23:** factual errors that affect understanding. Spelling mistakes and polished wording do not. The editor decides in each case (US-0607).
