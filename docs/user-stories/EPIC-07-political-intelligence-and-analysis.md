# EPIC-07 — Political intelligence and analysis

**Status: Working draft**

## US-07-001 — Make Swedish political analyses available

**As an** editor, **I want** AI-generated analyses from Riksdagsmonitor to be available for consideration, **so that** Torgny can provide sustained coverage of the Swedish parliament and government.

Acceptance criteria:

- **Business:** Riksdagsmonitor is identified as the origin of the relevant analysis.
- **User experience:** Editors can identify available analyses and their status.
- **Technical/product behaviour:** The source identity, source references and available metadata are retained.
- **Business:** The story does not prescribe whether content is received through an API, files, MCP or another mechanism.

## US-07-002 — Make European Parliament analyses available

**As an** editor, **I want** AI-generated analyses from EU Parliament Monitor to be available for consideration, **so that** Torgny can provide sustained coverage of the European Parliament.

Acceptance criteria:

- **Business:** EU Parliament Monitor is identified as the analysis source.
- **User experience:** Editors can identify available analyses and their status.
- **Technical/product behaviour:** Source identity, supporting references and available metadata are retained.
- **Business:** The European Parliament MCP Server is not presented as the analysis publication itself; it is a separate data and tool layer in the ecosystem.

## US-07-003 — Preserve provenance and evidence

**As an** editor or reader, **I want** an analysis to identify its origin and supporting sources, **so that** I can assess where its claims come from.

Acceptance criteria:

- **Business:** Externally generated analysis remains distinguishable from Torgny's own journalism and contributor content.
- **User experience:** Published analysis identifies its source system and provides available source references.
- **Technical/product behaviour:** Source identifiers, document links, timestamps and other available provenance metadata are retained.
- **Technical/product behaviour:** Missing source information is not fabricated or presented as verified.

## US-07-004 — Review an external analysis before publication

**As an** editor, **I want** to assess an external analysis before publishing it, **so that** Torgny can apply appropriate editorial standards.

Acceptance criteria:

- **User experience:** Editors can inspect the analysis, its references and available quality information.
- **Business:** Editorial selection is distinct from the source system's generation of the analysis.
- **Technical/product behaviour:** An analysis can be held, selected, rejected or marked for further review.
- **Business:** Whether every analysis requires manual approval remains a policy decision to resolve before release.

## US-07-005 — Publish an analysis in one or both languages

**As an** editor, **I want** to publish an external analysis in Swedish, English or both, **so that** it can reach the relevant audience.

Acceptance criteria:

- **Business:** A source analysis can be published in one language without requiring a second-language version.
- **User experience:** Available language versions are linked and can be switched.
- **Technical/product behaviour:** Original source language, translated language and translation status are retained.
- **Technical/product behaviour:** Source provenance is preserved in every language version.
- **Business:** Translation does not imply that the underlying analysis was independently reproduced or verified.

## US-07-006 — Browse Swedish and European political coverage

**As a** reader, **I want** to distinguish Swedish political coverage from European Parliament coverage, **so that** I can follow the institutions and issues that matter to me.

Acceptance criteria:

- **User experience:** Readers can browse both coverage areas.
- **Technical/product behaviour:** Coverage area is structured metadata, independent of publication language.
- **Business:** Swedish coverage is not restricted to Swedish-language content, and European coverage is not restricted to English-language content.
