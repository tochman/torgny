# EPIC-05: Discovery and personalization

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Search, navigation, language-aware discovery, followed topics and personalized feeds. Discovery should expose readers to relevant material without optimizing solely for clicks, outrage or time spent.

**Stories:** US-0501, US-0502, US-0503, US-0504, US-0505, US-0506, US-0507, US-0508

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0501: Browse by topic and coverage area** 🚀 Deployed

- As a **reader**, in order to **ensure that I can find material relevant to my interests**, I would like to **browse Torgny by topic and political coverage area**.

- **Epic:** EPIC-05
- **Status:** Deployed 2026-12-15: section pages, a Sverige page, and filters for format, coverage area, topic and language that combine.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Swedish and European coverage are both first-class areas.
  - [x] **User experience:** Readers can browse by topic, content type and coverage area.
  - [x] **Technical/product behaviour:** Content can have more than one relevant topic or classification.
  - [x] **Technical/product behaviour:** The same content catalogue supports both languages.
  - [x] A reader can combine relevant filters without receiving contradictory results. Empty categories and unavailable combinations are explained rather than presented as broken navigation.
- **Dependencies:** TBD

**US-0502: Search across Torgny** 🚀 Deployed

- As a **reader**, in order to **ensure that I can find articles, analyses, contributors and debates**, I would like to **search published content**.

- **Epic:** EPIC-05
- **Status:** Deployed: built, approved and released 2026-12-15, in the reader-discovery work.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Search results identify title, content type, author, language and publication date where available.
  - [x] **User experience:** Readers can filter results by language, topic, content type and coverage area. (Includes language in search, moved from US-0102.)
  - [x] **Technical/product behaviour:** Search respects publication status.
  - [x] Search results exclude drafts and unpublished content. A query with no results produces a useful empty state and allows the reader to revise filters.
- **Moved:** translated versions in search results to US-0103. Access permissions for paid content in search to US-0806.
- **Dependencies:** TBD

**US-0503: Discover content in both languages** 📋 Planned

- As a **reader**, in order to **ensure that I can benefit from the full Torgny publication**, I would like to **discover relevant Swedish and English material**.

- **Epic:** EPIC-05
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** The default experience prioritizes my preferred language while allowing discovery of the other language. (US-0104)
  - [x] **User experience:** I can switch to a strict language filter if I want only one language. (US-0104)
  - [ ] **Technical/product behaviour:** Search and discovery distinguish original content from translations.
  - [x] **Business:** The product does not create two isolated language editions. (US-0104)
  - [x] The same underlying article and its translation are identifiable as related versions. A strict language filter returns only the selected language while the default experience can still surface both languages. (US-0104)
- **Dependencies:** TBD

**US-0504: Follow topics** 📋 Planned

- As a **registered reader**, in order to **ensure that I can find new material about subjects I care about**, I would like to **follow topics**.

- **Epic:** EPIC-05
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** A reader can follow and unfollow a topic.
  - [ ] **User experience:** Followed topics are available in the reader's account.
  - [ ] **Technical/product behaviour:** New matching content can appear in the reader's personalized experience.
  - [ ] **Business:** Recommendations should include relevant context and should not rely exclusively on past reading behaviour.
  - [ ] A reader can remove a followed topic. Topic changes do not silently transfer or delete the reader's preferences without an explicit mapping or explanation.
- **Dependencies:** TBD

**US-0505: See a personalized content feed** 📋 Planned

- As a **reader**, in order to **I can find useful content efficiently**, I would like to **a feed informed by my language and followed interests**.

- **Epic:** EPIC-05
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The feed can include editorial articles, external analyses, contributor content and debates.
  - [ ] **User experience:** Content origin and type remain clear in the feed.
  - [ ] **Technical/product behaviour:** The reader can adjust language and followed topics.
  - [ ] **Business:** The feed should not optimize solely for clicks, outrage or time spent.
  - [ ] **Business:** The experience should make room for important perspectives beyond the reader's existing preferences.
  - [ ] The feed identifies content origin and language for each item. A feed with no personalized signals still provides a useful non-personalized discovery experience.
- **Dependencies:** TBD

**US-0506: Discover related content and contributors** 🚀 Deployed

- As a **reader**, in order to **ensure that one useful visit can lead me to other relevant parts of Torgny**, I would like to **discover related articles, debates and contributors**.

- **Epic:** EPIC-05
- **Status:** Deployed: built, approved and released 2026-12-15, in the reader-discovery work.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** Article pages can present relevant related content and contributor profiles.
  - [x] **Technical/product behaviour:** Relationships are based on shared topics, series, authorship or editorial selection.
  - [x] **Business:** Recommendations must not misrepresent sponsored content as an independent editorial recommendation.
  - [x] Related content links resolve to currently available items. Sponsored recommendations are clearly labelled and do not appear to be editorial endorsements.
- **Dependencies:** TBD

**US-0507: Follow political institutions and coverage areas** 📋 Planned

- As a **reader**, in order to **follow the work of institutions over time**, I would like to **follow relevant political institutions and coverage areas as well as topics**.
- **Epic:** EPIC-05
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Readers can discover and follow supported institutions or coverage areas separately from general topics.
  - [ ] The interface distinguishes an institution, a geographic coverage area and a subject topic.
  - [ ] Followed institutions and coverage areas can inform the reader's discovery experience.
  - [ ] The reader can unfollow an institution or coverage area and see the updated preference.
  - [ ] The feature does not imply that Torgny covers every activity or publication from an institution.
- **Dependencies:** US-0501, US-0504, US-0706

**US-0508: Understand why content is recommended** 📋 Planned

- As a **reader**, in order to **make informed choices about my feed**, I would like to **understand why a particular item is recommended to me**.
- **Epic:** EPIC-05
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Where a recommendation is personalized, the interface can identify a meaningful reason, such as a followed topic, contributor or institution.
  - [ ] Sponsored placement is identified separately from an editorial or personalized recommendation.
  - [ ] The reader can adjust relevant preferences from the recommendation context where such controls exist.
  - [ ] Explanations do not claim a reason that was not actually used to select the item.
  - [ ] The recommendation experience does not imply that popularity or prior engagement is the sole measure of relevance.
- **Dependencies:** US-0504, US-0505, US-0506, US-0901


## Outstanding product decisions

  - [ ] Which taxonomy distinguishes topics, institutions, geographic coverage areas, formats and content types?
  - [ ] Should recommendation controls include an explicit chronological or non-personalized feed?
  - [x] Which search fields and ranking principles are required for the first release? **Decided 2026-12-15:** search covers articles and contributors. Articles match on headline, standfirst, topic, author and body text, ranked in that order of importance, with the newest first when equal. Matching contributors are shown above the articles (US-0502).
