# EPIC-07: Political intelligence and analysis

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> External political analysis from Riksdagsmonitor and EU Parliament Monitor. Source identity, supporting references and provenance must be retained. The European Parliament MCP Server is a separate data and tool layer.

**Stories:** US-0701, US-0702, US-0703, US-0704, US-0705, US-0706, US-0707, US-0708, US-0709

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0701: Make Swedish political analyses available** 📋 Planned

- As an **editor**, in order to **support sustained coverage of the Swedish parliament and government**, I would like to **review analyses made available by Riksdagsmonitor**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Riksdagsmonitor is identified as the origin of the relevant analysis.
  - [ ] **User experience:** Editors can identify available analyses and their status.
  - [ ] **Technical/product behaviour:** The source identity, source references and available metadata are retained.
  - [ ] **Business:** The story does not prescribe whether content is received through an API, files, MCP or another mechanism.
  - [ ] An incoming analysis that is incomplete, duplicated or missing essential identity information is not silently treated as a new publishable item. Editors can distinguish source availability from editorial approval.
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

**US-0703: Preserve provenance and evidence** 📋 Planned

- As an **editor or reader**, in order to **assess where an analysis's claims come from**, I would like to **see its origin and supporting sources**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Externally generated analysis remains distinguishable from Torgny's own journalism and contributor content.
  - [ ] **User experience:** Published analysis identifies its source system and provides available source references.
  - [ ] **Technical/product behaviour:** Source identifiers, document links, timestamps and other available provenance metadata are retained.
  - [ ] **Technical/product behaviour:** Missing source information is not fabricated or presented as verified.
  - [ ] Every displayed reference corresponds to metadata actually supplied or independently added during review. A missing, malformed or unavailable reference is identified as such and is not fabricated.
- **Dependencies:** TBD

**US-0704: Review an external analysis before publication** 📋 Planned

- As an **editor**, in order to **ensure that Torgny can apply appropriate editorial standards**, I would like to **assess an external analysis before publishing it**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Editors can inspect the analysis, its references and available quality information.
  - [ ] **Business:** Editorial selection is distinct from the source system's generation of the analysis.
  - [ ] **Technical/product behaviour:** An analysis can be held, selected, rejected or marked for further review.
  - [ ] **Business:** Whether every analysis requires manual approval remains a policy decision to resolve before release.
  - [ ] An analysis cannot be published merely because it was received. The editorial decision and any required review status are visible, and rejection or hold does not delete the source record.
- **Dependencies:** TBD

**US-0705: Publish an analysis in one or both languages** 📋 Planned

- As an **editor**, in order to **ensure that it can reach the relevant audience**, I would like to **publish an external analysis in Swedish, English or both**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** A source analysis can be published in one language without requiring a second-language version.
  - [ ] **User experience:** Available language versions are linked and can be switched.
  - [ ] **Technical/product behaviour:** Original source language, translated language and translation status are retained.
  - [ ] **Technical/product behaviour:** Source provenance is preserved in every language version.
  - [ ] **Business:** Translation does not imply that the underlying analysis was independently reproduced or verified.
  - [ ] Each language version preserves the same underlying source-analysis identity. A translation is not represented as a separate independently generated analysis.
- **Dependencies:** TBD

**US-0706: Browse Swedish and European political coverage** 📋 Planned

- As a **reader**, in order to **ensure that I can follow the institutions and issues that matter to me**, I would like to **distinguish Swedish political coverage from European Parliament coverage**.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Readers can browse both coverage areas.
  - [ ] **Technical/product behaviour:** Coverage area is structured metadata, independent of publication language.
  - [ ] **Business:** Swedish coverage is not restricted to Swedish-language content, and European coverage is not restricted to English-language content.
  - [ ] Coverage area and language can be filtered independently. A reader can find Swedish coverage published in English and European coverage published in Swedish.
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


## Outstanding product decisions

  - [ ] What minimum source metadata is required before an analysis can be considered for publication?
  - [ ] Which analysis types require mandatory human review, and who is qualified to perform it?
  - [ ] How should an analysis be treated when its source system republishes or retracts it?
  - [ ] Should Torgny display an explicit AI-generated label and, if so, what wording and placement should be used?
