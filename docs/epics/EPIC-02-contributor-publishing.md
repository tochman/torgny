# EPIC-02: Contributor publishing

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Self-publishing, contributor profiles, audience building and contributor tools. Contributor publishing is a central growth mechanism: contributors need a credible place to publish, build an audience and bring readers to the wider publication.

**Stories:** US-0201, US-0202, US-0203, US-0204, US-0205, US-0206, US-0207, US-0208, US-0209, US-0210, US-0211, US-0212, US-0213, US-0214

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0201: Create and publish a contribution** 🚀 Deployed

- As a **registered contributor**, in order to **ensure that I can share my ideas with readers on Torgny**, I would like to **write and publish an article or opinion piece**.

- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-31 (PR #44). 11 quality targets can only be checked on the live site. The product owner approved the terms for contributors and the privacy policy on 2026-12-31.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Contribution formats and publishing rules are clearly defined.
  - [x] **User experience:** A contributor can create, edit, preview and submit or publish a contribution according to their publishing permissions.
  - [x] **User experience:** The contribution displays the contributor's byline and profile.
  - [x] **Technical/product behaviour:** The contribution is classified as contributor content and is not misrepresented as Torgny editorial content.
  - [x] **Technical/product behaviour:** Published contributions have stable public URLs.
  - [x] **Technical/product behaviour:** The system records publication and update information.
  - [x] A submission requiring review is not publicly accessible before approval. A direct-publication action is available only when the contributor's permission explicitly allows it.
- **Decided 2026-12-30:**
  - An editor approves every contribution before it is public. No contributor has permission to publish directly.
  - Only people whom Torgny invites can write. There is no open registration.
  - Contributors write under their real names for now. Pseudonyms come later (US-0404).
  - Changes to a published contribution go through an editor (US-0211).
  - The first version covers invited sign-in, writing in Swedish or English, drafts, preview, submission, and an editor who publishes, returns with a comment or declines. It takes in parts of US-0202, US-0210, US-0401 and US-0601.
  - Every editor can invite contributors and remove their access. Contributors sign in with a password they choose from a link by e-mail, and accept the terms before they write.
  - Contributors can add their own pictures. A picture is not public before its text is.
  - A contributor can take back a text until an editor has decided. An editor may change anything without asking. A text that goes back carries the editor's saved changes.
  - A published text that an editor takes down becomes the contributor's draft again. The contributor is told by e-mail. An editor can publish it again until the contributor has saved a change.
  - Contributors write inside the editor tool, at the same address as editors, and see only their own pages. Editors find submitted texts under a menu item of their own.
  - An editor writes the profile, and it is shown first with the contributor's first published text.
  - When somebody stops writing, published texts stay with name and profile. Unpublished texts are deleted after 30 days, and the e-mail address and the record of decisions after 12 months. Declined texts are deleted after 12 months.
  - A text that has once been public is never deleted automatically. Only an administrator can delete it, after it has been taken down.
  - An invitation is valid for 7 days, and a link for a forgotten password for one hour. An editor can stop an invitation.
  - A former contributor's sign-in account is deleted together with the e-mail address, unless it is used in Fulcrum or belongs to an editor.
- **Needed before it can go live:** a new version of the privacy policy (US-1002) and short terms for contributors. **Changed 2026-12-31:** both are written after good practice in the EU and Sweden and go live without a lawyer's check. They are reviewed in late January 2027. The product owner accepts that risk.
- **Dependencies:** US-0205, US-0401, US-0601, US-0603, US-1002

**US-0202: Publish in my chosen language** 🚀 Deployed

- As a **contributor**, in order to **ensure that I can contribute in the language in which I express myself best**, I would like to **write in Swedish or English**.

- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-31, built as part of US-0201 (PR #44).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Both languages are available to contributors.
  - [x] **User experience:** The contributor selects the language of a contribution.
  - [x] **Technical/product behaviour:** The selected language is stored with the contribution and used in discovery and metadata.
  - [x] **Technical/product behaviour:** A contributor may publish in one language without providing a translation.
  - [x] Changing the interface language does not change the contribution's selected publication language. A language value is required before submission and is visible in the preview.
- **Dependencies:** TBD

**US-0203: Provide a translation** 📋 Planned

- As a **contributor**, in order to **ensure that I can reach readers in both language communities**, I would like to **provide a second-language version of my article**.

- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The contributor can associate a translation with an existing contribution.
  - [ ] **Business:** The original and translation remain identifiable as versions of the same contribution.
  - [ ] **Technical/product behaviour:** Each language version retains its own text, language metadata and URL.
  - [ ] **Technical/product behaviour:** Changes to one version do not silently overwrite the other.
  - [ ] **Technical/product behaviour:** The translation's review status is visible to the contributor and relevant editors.
  - [ ] The translation is not treated as a separate unrelated contribution. Updating one language version does not silently modify or republish another version.
- **Dependencies:** TBD

**US-0204: Request AI-assisted translation** 📋 Planned

- As a **contributor**, in order to **ensure that I can make my work available to readers in the other language**, I would like to **request an AI-assisted translation**.

- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The contributor can request a translation into the other supported language.
  - [ ] **User experience:** The generated text can be reviewed and edited before publication.
  - [ ] **Business:** The contributor remains responsible for approving their contribution's meaning and intended position, subject to Torgny's publishing rules.
  - [ ] **Technical/product behaviour:** Generated translations are marked as unreviewed until an authorized person approves them.
  - [ ] **Technical/product behaviour:** The original text remains unchanged by translation.
  - [ ] **Technical/product behaviour:** Translation failures or incomplete output are reported rather than silently published.
  - [ ] The generated translation is never published automatically as a result of the generation request. If generation fails or returns incomplete text, the original remains intact and the contributor can retry or cancel.
- **Dependencies:** TBD

**US-0205: Build a public author profile** 🚀 Deployed

- As a **contributor**, in order to **readers can understand who I am and discover my work**, I would like to **a public author profile**.

- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-15: public profile pages with portrait, role, biography, topics and published articles, marked with the language of their text.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** The profile can display a name or approved pseudonym, biography, areas of interest and published contributions.
  - [x] **Business:** Public profile fields are distinct from private account information.
  - [x] **Technical/product behaviour:** The profile has a stable, shareable URL and language-appropriate metadata.
  - [x] A public profile does not expose private contact, authentication or account-recovery information. An unpublished contribution is not listed among public works.
- **Moved:** the contributor editing permitted fields and controlling optional ones, to US-0212.
- **Dependencies:** TBD

**US-0206: Share my published work** 🚀 Deployed

- As a **contributor**, in order to **ensure that I can bring readers from my own networks to Torgny**, I would like to **share a public link to my article**.

- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-31 (PR #44). Live since US-0111: stable addresses, and previews with title, summary and image. New: the preview of a contributor's text says who wrote it, and contributors can copy the link in Mina texter. The site has no sitemap.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Each published article has a copyable and shareable URL.
  - [x] **User experience:** Shared links produce an appropriate title, summary and image preview where available.
  - [x] **Business:** Shared pages identify Torgny and the author without obscuring authorship.
  - [x] **Technical/product behaviour:** URLs remain stable and language-specific versions resolve correctly.
  - [x] **Technical/product behaviour:** Public articles can be indexed by search engines unless a legitimate editorial or legal restriction applies.
  - [x] A share preview reflects the selected language version and current public metadata. A private, draft or unpublished contribution does not produce a public preview of its body.
- **Dependencies:** TBD

**US-0207: Follow a contributor** 📋 Planned

- As a **reader**, in order to **ensure that I can discover when that person publishes new work**, I would like to **follow a contributor**.

- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A reader can follow and unfollow a contributor.
  - [ ] **User experience:** The reader can see the contributors they follow.
  - [ ] **Technical/product behaviour:** Following is associated with the reader's account.
  - [ ] **Technical/product behaviour:** A contributor's new public work can appear in the follower's personalized discovery experience.
  - [ ] **Business:** Following does not guarantee editorial prominence or payment.
  - [ ] A reader cannot follow the same contributor more than once. Unfollowing removes the contributor from the reader's followed list and stops future follow-based recommendations or notifications according to the reader's settings.
- **Dependencies:** TBD

**US-0208: See my contribution performance** 📋 Planned

- As a **contributor**, in order to **ensure that I can understand whether readers are finding and engaging with it**, I would like to **see meaningful statistics about my published work**.

- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The contributor can see available aggregate measures such as article views, reading engagement and comments.
  - [ ] **Business:** Metrics are presented as feedback, not as a ranking that rewards sensationalism or volume.
  - [ ] **Technical/product behaviour:** Contributors can only access statistics for content they are authorized to view.
  - [ ] **Technical/product behaviour:** Privacy thresholds and aggregation prevent disclosure of individual readers' private behaviour.
  - [ ] Metrics identify their measurement period and definitions. Data is not shown as real-time or complete when the underlying measurement is delayed, unavailable or aggregated.
- **Dependencies:** TBD

**US-0209: Publish a recurring column or series** 📋 Planned

- As a **regular contributor**, in order to **ensure that readers can follow a continuing line of thought**, I would like to **group my articles into a column or series**.

- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A contributor with appropriate permission can associate articles with a named column or series.
  - [ ] **User experience:** Readers can navigate between items in the series.
  - [ ] **Technical/product behaviour:** Series metadata is searchable and available to discovery features.
  - [ ] **Business:** Editorial selection or featuring remains separate from the contributor's ability to maintain an approved series.
  - [ ] A series contains only contributions the owner is authorized to associate with it. Removing an article from a series does not delete the article or change its authorship.
- **Dependencies:** TBD

**US-0210: Save and manage contribution drafts** 🚀 Deployed

- As a **contributor**, in order to **work on an article over time**, I would like to **save, reopen and manage unpublished drafts**.
- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-31, built as part of US-0201 (PR #44).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] A contributor can create a draft without making it publicly accessible.
  - [x] A contributor can reopen and continue editing a draft they own or are authorized to edit.
  - [x] The contributor can distinguish drafts, submitted contributions, scheduled contributions and published contributions.
  - [x] A draft remains associated with its author, selected language and content format.
  - [x] A failed save is clearly reported and does not silently replace the last successfully saved version.
  - [x] Drafts are not included in public search, feeds, author profiles or share previews.
- **Dependencies:** US-0201, US-0202, US-0401

**US-0211: Edit a published contribution** 🚀 Deployed

- As a **contributor**, in order to **correct or improve my published work**, I would like to **submit or make edits to an article after publication**.
- **Epic:** EPIC-02
- **Status:** Deployed 2027-01-01 (PR #47). Not tried with real e-mails, a screen reader, Safari or Firefox.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] The contributor can edit only contributions they are authorized to manage.
  - [x] The system applies the publication and review rules that govern the contributor's account and the contribution.
  - [x] Readers are not shown a partially saved edit as a completed publication.
  - [x] A material change can be distinguished from a minor correction where the editorial policy requires it.
  - [x] The published contribution retains its stable URL, authorship and content-origin classification after an approved edit.
  - [x] The contributor receives a clear result when an edit is saved, rejected or requires editorial review.
- **Decided 2027-01-01:**
  - The writer explains what is changed and why. An editor publishes the change, or sends it back with a comment. Readers see the published text as usual until then.
  - Before publishing, the editor chooses whether readers need a visible correction.
  - Changes give e-mails as new texts do, within the same limits.
  - When an editor changes a published text, its writer sees in the tool that it was changed, and when.
  - Removing a published text is still asked for by e-mail.
  - The guidebook and film 4 are corrected in the same release.
- **Dependencies:** US-0201, US-0210, US-0601, US-0607

**US-0212: Manage my public contributor presentation** 📋 Planned

- As a **contributor**, in order to **present a recognizable public identity**, I would like to **manage my profile image, biography, links and areas of interest**.
- **Epic:** EPIC-02
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] A contributor can add, replace or remove an avatar or profile image within the platform's published content rules.
  - [ ] A contributor can edit optional biography, public links and areas of interest.
  - [ ] The contributor can preview the public presentation before saving changes.
  - [ ] Profile changes do not break existing article attribution or stable profile links.
  - [ ] Private account information is never exposed as a public profile field by default.
  - [ ] Image upload failures and unsupported image formats are explained without losing the previously saved profile image.
  - [ ] **User experience:** The contributor can edit the profile information they are allowed to control. (Moved from US-0205.)
  - [ ] **Technical/product behaviour:** The contributor can control optional public profile fields, subject to platform rules. (Moved from US-0205.)
- **Dependencies:** US-0205, US-0402, US-0404

**US-0213: Be invited to write for Torgny** 🚀 Deployed

- As a **reader who misses social-liberal voices in the public debate**, in order to **know that I can contribute to Torgny and how to go about it**, I would like to **be met by an invitation to write on the contributors page**.

- **Epic:** EPIC-02
- **Status:** Deployed 2026-12-29 (pull request #40).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Given a reader opens `/skribenter`, when the page is shown, then it presents an invitation in Swedish that speaks to people who miss social-liberal debate and commentary on current affairs, and asks them to write for Torgny.
  - [x] **User experience:** Given a reader opens `/skribenter`, when the page is shown, then the list of current contributors is not shown.
  - [x] **User experience:** Given a reader wants to write, when they follow the invitation, then they have a clear way to contact the editors.
  - [x] **User experience:** Given a reader uses the site in English, when they open the page, then the invitation is shown in English.
  - [x] **Technical/product behaviour:** Given a published article, when a reader follows its byline, then the contributor's own profile page (US-0205) still works.
  - [x] **Technical/product behaviour:** Links to the page, its title and its share preview describe the invitation, not a list of contributors.
  - [x] **Business:** The product owner approves the wording before it is published.
- **Decided 2026-12-29:**
  - The page opens with the question "Saknar du socialliberala röster i debatten?".
  - The page says that the editors read everything and decide what is published, and that Torgny cannot pay for texts today.
  - The menu item is still "Skribenter" ("Contributors" in English).
  - The invitation is in Swedish and in English, because every text on the site exists in both languages.
- **Dependencies:** US-0205

**US-0214: Learn how to write for Torgny** 🚀 Deployed

- As a **writer or contributor**, in order to **know how to join, write and get my text published without asking for help**, I would like to **read a PDF guidebook and watch a video that show the full process**.

- **Epic:** EPIC-02
- **Status:** Deployed 2027-01-01 (PR #46). The films work in Chromium and in Safari; not tried in Firefox.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Content:** The guidebook and the video both show the full process in order: getting in touch, the invitation, choosing a password and accepting the terms, writing and adding pictures, previewing, submitting, the editors' decision, changing a returned text, and what happens after publication.
  - [x] **Content:** They explain what affects the writer: who decides what is published, that Torgny cannot pay for texts today, the limits in the tool, and where the terms and the privacy policy are.
  - [x] **User experience:** Given a writer opens the guidebook, when they look for a step, then they find it through a table of contents, with pictures of the real tool.
  - [x] **User experience:** The guidebook is a PDF that can be read on a phone, printed, and used with a screen reader.
  - [x] **User experience:** The video has a Swedish voice-over made with ElevenLabs, and Swedish subtitles, so that it can be followed without sound.
  - [x] **Technical/product behaviour:** The pictures and recordings use made-up people and texts. No real person's name, address or unpublished text is shown.
  - [x] **Technical/product behaviour:** The voice is one that Torgny may use publicly, and does not imitate a real person without their consent.
  - [x] **Technical/product behaviour:** The sources (text, script, pictures and recordings) are kept, so that both can be updated when the tool changes. Both show which date they describe.
  - [x] **Business:** The product owner approves the guidebook, the script and the finished video before they are published.
- **Decided 2027-01-01:**
  - They are found in all three places: openly on `/skribenter`, in the invitation e-mail and in the tool.
  - The guidebook and the voice are in Swedish. The films also have English subtitles.
  - The films are on Torgny's own site, so the privacy policy stays as it is.
  - Four short films, one for each part of the process, instead of one.
- **Dependencies:** US-0201, US-0210, US-0213, US-0601


## Outstanding product decisions

  - [x] Which contributor categories, if any, receive direct-publication permission? None: an editor approves every contribution, decided 2026-12-30.
  - [x] Which edits to a published contribution require editorial review before the revised version is public? All of them, decided 2026-12-30.
  - [ ] Can a contributor transfer, co-author or withdraw a contribution, and under what policy?
  - [ ] What is the policy for pseudonymous contributors and profile verification?
