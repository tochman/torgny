# Torgny — product epics

**Status: Working draft**

This document establishes the initial product-area structure for Torgny. It is intended for discussion and revision. It is not an approved development backlog or an implementation specification.

The purpose of this stage is to agree on the product's main capabilities and their boundaries before defining user stories, acceptance criteria, technical design, or implementation tasks.

## Product direction

Torgny is an online political magazine with a social-liberal outlook, focused on Sweden and Europe. It combines editorial journalism and political analysis with contributions from readers and guest writers, and provides space for discussion and debate.

The product should support three distinct forms of content:

- **Torgny's editorial content:** material created or commissioned by Torgny's editorial team.
- **External political analysis:** AI-generated analyses produced by Riksdagsmonitor and EU Parliament Monitor and considered for publication in Torgny.
- **Reader and guest contributions:** articles and opinion pieces submitted by people outside the editorial team.

Comments and debate are a separate participation layer around published content.

Sweden and the European Union are two equally important areas of political coverage.

## Epic overview

| ID | Epic | Responsibility |
|---|---|---|
| EPIC-00 | Bug fixes and minor tasks | Reserved for bug fixes and small tasks that do not warrant a dedicated epic. |
| EPIC-01 | Editorial content | Editorial articles and the reader-facing publication experience. |
| EPIC-02 | Reader contributions | Articles, opinion pieces and other contributions from readers and guest writers. |
| EPIC-03 | Debate and discussions | Comments and discussion around published content. |
| EPIC-04 | User accounts and profiles | Identity, registration, authentication and user-facing profiles. |
| EPIC-05 | Discovery and navigation | Finding, browsing and navigating Torgny's content. |
| EPIC-06 | Editorial management | Editorial workflows, administration, review and moderation. |
| EPIC-07 | Political analysis and external sources | AI-generated political analysis from Riksdagsmonitor and EU Parliament Monitor, and its handling within Torgny. |

## Important boundaries

### Editorial content and editorial management

EPIC-01 concerns the content as readers experience it: articles, presentation and publication.

EPIC-06 concerns the work required to manage that content and the people interacting with the publication: editorial administration, review workflows, permissions and moderation.

### External analysis and Torgny's own journalism

EPIC-07 concerns analysis originating from external systems. Riksdagsmonitor covers Swedish parliamentary and government activity. EU Parliament Monitor covers the work of the European Parliament.

These sources are intended to be reactivated and to provide AI-generated analyses for consideration and publication in Torgny. Their analyses should remain distinguishable from journalism produced or commissioned directly by Torgny.

This epic does not yet prescribe how the systems will exchange information. API integration, file import, MCP-based workflows or other mechanisms are technical decisions for a later stage.

### Contributions and debate

EPIC-02 covers the creation and submission of reader and guest content. EPIC-03 covers discussion and comments. They are separate capabilities: submitting an article is not the same as commenting on a published article.

## Working principles for this planning stage

- Keep the epics focused on product capabilities rather than technical components.
- Avoid deciding implementation details before the product scope is agreed.
- Define user stories and acceptance criteria only after the epic structure has been reviewed.
- Keep the Swedish and European coverage areas equally represented.
- Preserve the distinction between editorial work, external AI-generated analysis, reader contributions and reader discussion.
- Treat this document and the individual epic documents as drafts that can be changed during review.

## Review questions

The following questions remain open and should be resolved through discussion:

- Is the proposed separation between editorial content and editorial management clear enough?
- Should external political analysis remain one epic, or should source management and the editorial handling of analysis be separated?
- What kinds of reader contributions should be supported initially?
- How extensive should comments and debate be in the first version?
- What profile information should be public, if any?
- How should content discovery evolve beyond basic navigation and search?

No implementation commitments are implied by the current epic structure.
