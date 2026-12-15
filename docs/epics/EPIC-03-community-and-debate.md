# EPIC-03: Community and debate

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Comments, structured debate, discussion following and participation. Torgny should encourage thoughtful participation rather than maximize comment volume or outrage, and support interaction across Swedish and English.

**Stories:** US-0301, US-0302, US-0303, US-0304, US-0305, US-0306, US-0307, US-0308, US-0309, US-0310

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0301: Comment on published content** 📋 Planned

- As a **registered reader**, in order to **ensure that I can respond and contribute to the discussion**, I would like to **comment on an article or analysis**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** An eligible reader can submit a comment on content where discussion is enabled.
  - [ ] **User experience:** Comments show their author identity and publication time.
  - [ ] **Business:** Community rules are accessible before or during participation.
  - [ ] **Technical/product behaviour:** Comments are associated with the correct content item and language context.
  - [ ] **Technical/product behaviour:** The system supports reporting and moderation of comments.
  - [ ] A comment is not duplicated when a submission is retried after an uncertain response. If comments are disabled or the content is no longer available, the participant receives a clear explanation and the comment is not posted.
- **Dependencies:** TBD

**US-0302: Reply to an argument** 📋 Planned

- As a **participant**, in order to **ensure that readers can follow which argument I am addressing**, I would like to **reply to a specific comment**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A participant can reply to an eligible comment.
  - [ ] **User experience:** Replies are visually associated with the comment they address.
  - [ ] **Technical/product behaviour:** The relationship between a reply and its parent comment is preserved.
  - [ ] **Business:** The discussion design avoids unlimited nesting or other patterns that make conversations difficult to follow; exact depth remains a product decision.
  - [ ] A reply remains linked to its intended parent comment. If the parent is hidden or removed, the thread preserves enough context to explain the reply without exposing content that moderators have removed.
- **Dependencies:** TBD

**US-0303: Participate in a structured debate** 📋 Planned

- As a **reader**, in order to **ensure that I can compare positions rather than only exchange short comments**, I would like to **participate in a debate organized around a clear question and distinct arguments**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** A debate has a defined question, description, participation rules and relevant content links.
  - [ ] **User experience:** Readers can identify the positions or arguments being discussed.
  - [ ] **User experience:** Participants can submit arguments and respond to other contributions.
  - [ ] **Technical/product behaviour:** Debate contributions retain authorship, language and timestamps.
  - [ ] **Technical/product behaviour:** The debate can be opened, closed or archived by authorized moderators.
  - [ ] A closed or archived debate cannot accept new contributions unless an authorized moderator reopens it. Participants can distinguish the debate's current status and its participation rules.
- **Dependencies:** TBD

**US-0304: Participate across languages** 📋 Planned

- As a **Swedish- or English-speaking participant**, in order to **ensure that language does not prevent participation**, I would like to **take part in a discussion where people may write in either language**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** A discussion may contain contributions in Swedish and English.
  - [ ] **User experience:** Each comment or argument identifies its original language.
  - [ ] **User experience:** A reader may request a translation where translation support is available.
  - [ ] **Technical/product behaviour:** The original comment is always retained and can be viewed.
  - [ ] **Technical/product behaviour:** Machine-translated text is identified as a translation and is never silently substituted for the original.
  - [ ] **Business:** Translation does not remove the need for moderation in the original language.
  - [ ] The original text remains available even when a translation is shown. If translation is unavailable or fails, the original contribution remains readable and the interface does not show fabricated translated text.
- **Dependencies:** TBD

**US-0305: Follow a discussion** 📋 Planned

- As a **participant**, in order to **ensure that I can return when someone responds**, I would like to **follow a discussion and receive relevant notifications**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A participant can follow or unfollow a discussion.
  - [ ] **User experience:** The participant can choose which notification types are relevant, subject to available settings.
  - [ ] **Technical/product behaviour:** Notifications link to the relevant discussion and response.
  - [ ] **Technical/product behaviour:** Users can control or disable notifications.
  - [ ] **Business:** Notifications are useful and proportionate, not designed to create compulsive engagement.
  - [ ] Notifications are sent only for events covered by the participant's active preferences. Muting or unfollowing a discussion affects future notifications and does not erase the discussion.
- **Dependencies:** TBD

**US-0306: Report a contribution** 📋 Planned

- As a **participant**, in order to **ensure that moderators can review it**, I would like to **report a comment or contribution that may violate community rules**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A participant can report content and select or describe a reason.
  - [ ] **Technical/product behaviour:** A report is recorded for authorized moderation staff.
  - [ ] **Technical/product behaviour:** The reporting user receives confirmation that the report was submitted.
  - [ ] **Business:** Reporting does not automatically imply that content is removed or that the report is upheld.
  - [ ] A participant cannot see another reporter's identity or private report. Duplicate reports can be associated with the same moderation case without creating the impression that each report has been independently upheld.
- **Dependencies:** TBD

**US-0307: Take part in a weekly question or reader pulse** 📋 Planned

- As a **reader**, in order to **ensure that I can contribute my perspective and see how other readers respond**, I would like to **respond to a recurring question about a current issue**.

- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Results are described accurately as responses from Torgny participants, not as representative public opinion unless a valid methodology supports that claim.
  - [ ] **User experience:** The reader can understand the question and response options before participating.
  - [ ] **Technical/product behaviour:** The system enforces the participation rules for each question.
  - [ ] **Technical/product behaviour:** Results can be displayed with appropriate context, sample information and closing status.
  - [ ] The participation limit and closing time are visible before submission. Results identify the number and nature of responses and are not described as representative public opinion without a separately established methodology.
- **Dependencies:** TBD

**US-0308: Edit or remove my own comment** 📋 Planned

- As a **participant**, in order to **correct a contribution or remove something I no longer wish to display**, I would like to **edit or delete my own comment where permitted**.
- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] A participant can edit or delete only comments they are authorized to manage.
  - [ ] The interface makes clear whether an edit is permitted and whether a comment has already received replies.
  - [ ] A saved edit is displayed as the current comment and is not shown as a new independent comment.
  - [ ] Deletion does not silently detach replies or destroy the context needed to understand an existing discussion; the exact display treatment follows the community policy.
  - [ ] A failed edit or deletion leaves the previously stored comment unchanged and reports the failure.
  - [ ] Moderators retain access to information required for legitimate moderation and audit purposes, subject to the applicable retention policy.
- **Dependencies:** US-0301, US-0302, US-0604

**US-0309: Control interactions with another participant** 📋 Planned

- As a **participant**, in order to **manage my own discussion experience**, I would like to **mute or block another participant where the platform allows it**.
- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The participant can apply and remove a mute or block action through a clearly explained control.
  - [ ] The interface explains the practical effect of each available action before or when it is applied.
  - [ ] Muting or blocking does not remove another participant's content for everyone else.
  - [ ] The participant can review and change their own mute or block list.
  - [ ] The feature does not replace reporting or moderator action when community rules may have been violated.
- **Dependencies:** US-0301, US-0306, US-0401

**US-0310: Appeal a moderation decision** 📋 Planned

- As a **participant**, in order to **request a fair reconsideration**, I would like to **appeal a moderation decision that affects my content or participation**.
- **Epic:** EPIC-03
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The participant can identify an eligible moderation decision and submit an appeal with an explanation.
  - [ ] The participant receives confirmation that the appeal was submitted.
  - [ ] The appeal is available to an authorized reviewer and is distinguishable from the original report.
  - [ ] The participant receives the outcome and an appropriate explanation when the review is complete.
  - [ ] An appeal does not automatically reverse the original moderation action.
  - [ ] The appeal process does not disclose private information about reporters or other participants.
- **Dependencies:** US-0306, US-0604, US-0608


## Outstanding product decisions

  - [ ] Are comments allowed only for registered users, or will any limited guest participation be considered?
  - [ ] What reply depth and thread presentation should be used?
  - [ ] Which notification events are enabled by default, and which require explicit opt-in?
  - [ ] What are the exact mute, block, appeal and moderation time-limit policies?
  - [ ] Should structured debates allow open positions, multiple positions or a neutral contribution option?
