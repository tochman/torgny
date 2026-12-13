# EPIC-07 — Political analysis and external sources

**Status: Working draft**

## Purpose

Make AI-generated political analyses from external monitoring systems available as part of Torgny's publication.

Torgny will cover Sweden and the European Union as two equally important political areas. The initial external analysis sources are:

- **Riksdagsmonitor:** analysis of the Swedish parliament and government, based on parliamentary activity and related public information.
- **EU Parliament Monitor:** analysis of the work of the European Parliament.

Both sources are intended to be reactivated and to provide AI-generated analyses for consideration and publication in Torgny.

## Scope

Potential capabilities include:

- Receiving or otherwise making analyses from both source systems available to Torgny.
- Preserving the origin and identity of each analysis.
- Retaining relevant metadata, source references and links to supporting material.
- Distinguishing Swedish political analysis from European Parliament analysis.
- Making analyses available for editorial consideration.
- Selecting analyses for publication in Torgny.
- Maintaining the relationship between an external analysis and its published representation.
- Presenting the origin of an analysis clearly to readers.
- Allowing the source landscape to expand in the future without assuming that only two sources will ever exist.

## Source distinction

Riksdagsmonitor and EU Parliament Monitor are separate analysis sources with different political and institutional areas of coverage.

The European Parliament MCP Server is a data and tool layer associated with the European Parliament monitoring ecosystem. It should not be confused with EU Parliament Monitor itself, which is the analysis and monitoring source identified for Torgny.

## Content boundary

This epic covers the lifecycle of externally produced political analysis as it becomes available to Torgny.

It does not cover Torgny's own editorial journalism, which belongs to EPIC-01, or reader- and guest-authored articles, which belong to EPIC-02.

Editorial review and internal publication controls may rely on EPIC-06. The public-facing presentation and discovery of published analyses may rely on EPIC-01 and EPIC-05.

## Editorial and provenance principles

- External AI-generated analyses must remain distinguishable from Torgny's own editorial work.
- The source of an analysis should be identifiable.
- Relevant source references and supporting material should be preserved where available.
- The publication process should not obscure that an analysis originated outside Torgny.
- Editorial selection and publication should remain distinct from the generation of the analysis itself.

## Out of scope for this definition

This epic does not prescribe:

- Whether data is exchanged through an API, files, MCP tools or another mechanism.
- Where AI analysis is generated or which models are used.
- Whether Torgny triggers analysis generation or only receives completed analyses.
- The internal architecture of Riksdagsmonitor or EU Parliament Monitor.
- A specific automated or manual publication workflow.

These are questions for later requirements analysis and technical design.

## Open questions

- Will Torgny receive completed analyses only, or should editors be able to request new analyses?
- What does an analysis package need to contain to be eligible for publication?
- Which source references and evidence must be displayed to readers?
- Should analyses be published automatically after a quality check, or always require editorial approval?
- How should corrections or updated analyses be handled?
- Should Torgny add its own editorial introduction or commentary to an external analysis?
- How should the two coverage areas be represented in navigation and content classification?
