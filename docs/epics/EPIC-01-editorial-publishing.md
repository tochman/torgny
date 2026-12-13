# EPIC-01: Editorial publishing

> Epic file — for an overview of all epics see [README.md](README.md).

---

> Editorial content, the reader-facing publication experience and language versions. Editorial articles should be distinguishable from contributor submissions, external political analyses and sponsored material.

**Stories:** US-0101, US-0102, US-0103, US-0104, US-0105, US-0106

**Status:** Working draft — product review required. Stories in this epic are draft requirements, not approved implementation scope.

## User Stories

**US-0101: Read editorial articles**

**As a** reader, **I want** to read editorial articles in a clear, accessible format, **so that** I can understand issues shaping Sweden and Europe.

**Acceptance Criteria:**

- [ ] **Business:** Editorial articles are distinguishable from contributor submissions, external political analyses and sponsored material.
- [ ] **User experience:** An article presents its headline, standfirst or summary, body, author/byline, publication date and relevant topic information.
- [ ] **User experience:** The article can be shared through a stable public URL.
- [ ] **Technical/product behaviour:** The article page exposes its publication language and relevant metadata.
- [ ] **Technical/product behaviour:** The reading experience works on common mobile and desktop screen sizes.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD

**US-0102: Publish in Swedish or English**

**As an** editor, **I want** to publish an article in Swedish or English, **so that** Torgny can serve both language communities as equal audiences.

**Acceptance Criteria:**

- [ ] **Business:** Swedish and English are supported publication languages from the outset.
- [ ] **User experience:** The editor can select the article's language.
- [ ] **Technical/product behaviour:** Every published article has one explicit primary language.
- [ ] **Technical/product behaviour:** Language selection is available to search, navigation, metadata and presentation.
- [ ] **Technical/product behaviour:** The system does not assume that every article must have a second-language version.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD

**US-0103: Connect translated versions**

**As an** editor, **I want** to associate a translated article with its original, **so that** readers can switch language without losing the relationship between versions.

**Acceptance Criteria:**

- [ ] **Business:** A translation is a language version of the same content item, not an unrelated article.
- [ ] **User experience:** Readers can see and select available language versions.
- [ ] **User experience:** If no translation exists, the interface does not imply that one is available.
- [ ] **Technical/product behaviour:** Each version retains its own language-specific URL and metadata.
- [ ] **Technical/product behaviour:** The relationship between original and translation is maintained when either version is updated or unpublished.
- [ ] **Technical/product behaviour:** A translation can be marked as machine-produced, editor-reviewed or author-approved.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD

**US-0104: Read content in a preferred language**

**As a** reader, **I want** Torgny to prioritize my preferred language, **so that** I can find relevant content comfortably while retaining access to other-language material.

**Acceptance Criteria:**

- [ ] **Business:** Language preference is a presentation and discovery preference, not a restriction on access.
- [ ] **User experience:** Readers can change their preferred language.
- [ ] **User experience:** When a translation exists, readers can move between language versions.
- [ ] **Technical/product behaviour:** The preference affects relevant navigation and content recommendations.
- [ ] **Technical/product behaviour:** A reader can still discover and open content in the other language.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD

**US-0105: Present recurring editorial formats**

**As a** reader, **I want** to recognize recurring editorial formats, **so that** I can quickly find the kinds of coverage I value.

**Acceptance Criteria:**

- [ ] **Business:** Torgny can organize editorial content into recurring formats such as daily briefings, explainers, interviews, columns, thematic series and opposing views.
- [ ] **User experience:** A format is identifiable on article cards and article pages where relevant.
- [ ] **Technical/product behaviour:** Format is structured metadata and can be used in discovery.
- [ ] **Technical/product behaviour:** The initial set of formats can be configured without changing the underlying article-reading experience.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD

**US-0106: Save an article**

**As a** registered reader, **I want** to save an article, **so that** I can return to it later.

**Acceptance Criteria:**

- [ ] **User experience:** A reader can save and remove an article from a personal reading list.
- [ ] **User experience:** Saved articles are available from the reader's account.
- [ ] **Technical/product behaviour:** A saved item points to the content identity and opens the appropriate available language version.
- [ ] **Technical/product behaviour:** Unpublished or deleted content is not presented as if it were still publicly available.

- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Dependencies:** TBD


