# EPIC-07: Political intelligence and analysis

> Epic file — for an overview of all epics see [README.md](README.md).

---

> External political analysis from Riksdagsmonitor and EU Parliament Monitor. Source identity, supporting references and provenance must be retained. The European Parliament MCP Server is a separate data and tool layer.

**Stories:** US-0701, US-0702, US-0703, US-0704, US-0705, US-0706

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0701: Make Swedish political analyses available**

**As an** editor, **I want** AI-generated analyses from Riksdagsmonitor to be available for consideration, **so that** Torgny can provide sustained coverage of the Swedish parliament and government.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **Business:** Riksdagsmonitor is identified as the origin of the relevant analysis.
- [ ] **User experience:** Editors can identify available analyses and their status.
- [ ] **Technical/product behaviour:** The source identity, source references and available metadata are retained.
- [ ] **Business:** The story does not prescribe whether content is received through an API, files, MCP or another mechanism.
- **Dependencies:** TBD

**US-0702: Make European Parliament analyses available**

**As an** editor, **I want** AI-generated analyses from EU Parliament Monitor to be available for consideration, **so that** Torgny can provide sustained coverage of the European Parliament.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **Business:** EU Parliament Monitor is identified as the analysis source.
- [ ] **User experience:** Editors can identify available analyses and their status.
- [ ] **Technical/product behaviour:** Source identity, supporting references and available metadata are retained.
- [ ] **Business:** The European Parliament MCP Server is not presented as the analysis publication itself; it is a separate data and tool layer in the ecosystem.
- **Dependencies:** TBD

**US-0703: Preserve provenance and evidence**

**As an** editor or reader, **I want** an analysis to identify its origin and supporting sources, **so that** I can assess where its claims come from.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **Business:** Externally generated analysis remains distinguishable from Torgny's own journalism and contributor content.
- [ ] **User experience:** Published analysis identifies its source system and provides available source references.
- [ ] **Technical/product behaviour:** Source identifiers, document links, timestamps and other available provenance metadata are retained.
- [ ] **Technical/product behaviour:** Missing source information is not fabricated or presented as verified.
- **Dependencies:** TBD

**US-0704: Review an external analysis before publication**

**As an** editor, **I want** to assess an external analysis before publishing it, **so that** Torgny can apply appropriate editorial standards.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **User experience:** Editors can inspect the analysis, its references and available quality information.
- [ ] **Business:** Editorial selection is distinct from the source system's generation of the analysis.
- [ ] **Technical/product behaviour:** An analysis can be held, selected, rejected or marked for further review.
- [ ] **Business:** Whether every analysis requires manual approval remains a policy decision to resolve before release.
- **Dependencies:** TBD

**US-0705: Publish an analysis in one or both languages**

**As an** editor, **I want** to publish an external analysis in Swedish, English or both, **so that** it can reach the relevant audience.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **Business:** A source analysis can be published in one language without requiring a second-language version.
- [ ] **User experience:** Available language versions are linked and can be switched.
- [ ] **Technical/product behaviour:** Original source language, translated language and translation status are retained.
- [ ] **Technical/product behaviour:** Source provenance is preserved in every language version.
- [ ] **Business:** Translation does not imply that the underlying analysis was independently reproduced or verified.
- **Dependencies:** TBD

**US-0706: Browse Swedish and European political coverage**

**As a** reader, **I want** to distinguish Swedish political coverage from European Parliament coverage, **so that** I can follow the institutions and issues that matter to me.

- **Epic:** EPIC-07
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD

**Acceptance Criteria:**

- [ ] **User experience:** Readers can browse both coverage areas.
- [ ] **Technical/product behaviour:** Coverage area is structured metadata, independent of publication language.
- [ ] **Business:** Swedish coverage is not restricted to Swedish-language content, and European coverage is not restricted to English-language content.
- **Dependencies:** TBD

