# Torgny — product epics

**Status: Working draft**

This document defines the current product-area proposal. Each epic is maintained in its own file under this directory, and **the epic file is the canonical home for its user stories and acceptance criteria**.

The structure is intended for discussion and revision. It is not an approved delivery plan or implementation specification.

## Product direction

Torgny is a two-language political publication and community with a social-liberal outlook, focused on Sweden and Europe. It combines editorial journalism, political analysis, independent contributor publishing and meaningful reader debate.

Torgny should be both a publication people want to read and a platform where people want to publish their own ideas, build an audience and take part in discussions.

The product supports four distinct content and participation areas:

- **Torgny editorial:** journalism and content created or commissioned by the editorial team.
- **External political analysis:** AI-generated analyses originating from Riksdagsmonitor and EU Parliament Monitor.
- **Contributor publishing:** articles, opinion pieces and other material published by independent contributors and guest writers.
- **Community and debate:** comments, structured debates and other reader participation around published content.

Commercially, Torgny is intended to combine free public reach, paid memberships and subscriptions, advertising, sponsorships and potentially events or special publications.

## Product decision log

Cross-epic unresolved decisions and capabilities that still need scope ownership are tracked in [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md). Each epic also maintains its own specific open questions.

## Epic overview

| ID | Epic | Responsibility | Stories |
|---|---|---|---:|
| EPIC-00 | [Bug fixes and minor tasks](EPIC-00-bug-fixes-and-minor-tasks.md) | Defects and small self-contained corrections. | 0 |
| EPIC-01 | [Editorial publishing](EPIC-01-editorial-publishing.md) | Editorial content, reader experience and language versions. | 10 |
| EPIC-02 | [Contributor publishing](EPIC-02-contributor-publishing.md) | Contributor publishing, profiles and audience building. | 12 |
| EPIC-03 | [Community and debate](EPIC-03-community-and-debate.md) | Comments, structured debate and participation. | 10 |
| EPIC-04 | [Accounts, profiles and identity](EPIC-04-accounts-profiles-and-identity.md) | Accounts, identity, profiles and preferences. | 8 |
| EPIC-05 | [Discovery and personalization](EPIC-05-discovery-and-personalization.md) | Search, navigation and personalized discovery. | 8 |
| EPIC-06 | [Editorial operations and moderation](EPIC-06-editorial-operations-and-moderation.md) | Editorial workflows, translation review and moderation. | 11 |
| EPIC-07 | [Political intelligence and analysis](EPIC-07-political-intelligence-and-analysis.md) | Riksdagsmonitor and EU Parliament Monitor analysis. | 12 |
| EPIC-08 | [Membership and subscriptions](EPIC-08-membership-and-subscriptions.md) | Membership, subscriptions, billing and entitlements. | 10 |
| EPIC-09 | [Advertising and sponsorship](EPIC-09-advertising-and-sponsorship.md) | Advertising, sponsorships and campaigns. | 10 |
| EPIC-10 | [Trust, privacy and legal compliance](EPIC-10-trust-privacy-and-legal-compliance.md) | Public terms, privacy, cookies, consent, user rights and legal compliance. | 12 |

## Cross-cutting product principles

### Swedish and English

Swedish and English are equal publication languages from the beginning. They are not separate products or isolated editions. Every content item has an explicit language. Translations are linked to their original content while retaining their own language-specific text, URL and metadata. Content may be published in one language only. Readers can prioritize a preferred language while still discovering and accessing material in the other language.

The language of an article is independent of its political coverage area. Swedish political coverage may be published in English, and European coverage may be published in Swedish.

### Contributor-led growth

Contributor publishing is a central product capability and a potential growth mechanism. Contributors should have a public profile, stable article links, discoverability, the ability to build a following, useful aggregate statistics and ways to engage with readers. The product should help contributors bring their own networks to Torgny and help those readers discover more of the publication.

### Editorial transparency

Readers should be able to distinguish editorial content, contributor content, externally generated political analysis and sponsored material. Authorship, provenance and commercial relationships must be clear.

### Community quality

Torgny should encourage thoughtful participation rather than maximize comment volume or outrage. Community rules, reporting and moderation must work across both languages.

### Commercial independence

Advertising and sponsorship can support the publication, but commercial relationships must not buy editorial conclusions, editorial prominence or moderation outcomes. Sponsored content must be clearly identified.

### Open access and subscriptions

Public content should be shareable and discoverable. Paid membership should offer clear additional value rather than unnecessarily blocking discovery. A subscription should apply to Torgny as a whole, not only one language.

## Boundaries between epics

- EPIC-01 covers editorial content and its reader-facing publication experience. EPIC-06 covers internal editorial workflows.
- EPIC-02 covers contributor publishing and the contributor's tools. EPIC-06 covers editorial review and moderation controls.
- EPIC-03 covers reader discussion. EPIC-02 covers full articles and opinion pieces.
- EPIC-07 covers the lifecycle and provenance of externally generated political analyses. Their public presentation may use capabilities in EPIC-01 and discovery capabilities in EPIC-05.
- EPIC-08 covers subscription products and entitlements. EPIC-09 covers advertising and sponsorship.
- EPIC-10 covers the public legal and privacy framework and the operational capabilities needed to support it. Other epics remain responsible for their domain behaviour and must stay consistent with EPIC-10.
- EPIC-00 remains reserved for bug fixes and minor tasks.

## Political coverage and external sources

Sweden and the European Union are equally important areas of coverage. Riksdagsmonitor is the source for AI-generated analysis of the Swedish parliament and government. EU Parliament Monitor is the source for AI-generated analysis of the European Parliament. The European Parliament MCP Server is a separate data and tool layer and should not be confused with EU Parliament Monitor itself.

The epic structure does not prescribe whether data is exchanged through APIs, files, MCP tools or another mechanism. Those are technical decisions for later analysis.

## Capabilities requiring product scoping

The following capabilities appear in the wider product vision but are not yet represented by a complete, approved set of user stories. They must be scoped before being treated as committed product functionality:

- **Newsletters:** reader subscription and preferences, editorial composition and scheduling, delivery, unsubscribe handling, and any paid or sponsored newsletter benefits. Ownership may span editorial, membership and sponsorship.
- **Torgny Live:** event creation, registration, attendance, moderation, recordings or post-event publication. The relationship between live events and structured debates must be clarified before assigning stories.
- **Accessibility:** cross-product requirements for keyboard operation, assistive technology, contrast, text resizing, captions and accessible interaction patterns. These should be treated as cross-cutting acceptance requirements and, where needed, dedicated stories.
- **Editorial analytics:** newsroom-level measures for reach, reading, contributor activity and content performance, with privacy-preserving definitions and reporting.
- **Content lifecycle and retention:** archive, withdrawal, deletion, account closure and retention rules must be consistent across editorial, contributor and community content.

Do not force these capabilities into an existing epic merely to increase story counts. Confirm ownership and scope first.

## Planning status

All stories are drafts. Priorities, complexity, dependencies, release assignments and implementation scope must be reviewed before development planning. The epic documents use the story structure established in Captain's Log so that the material remains compatible with the project's future Thadeus workflow.
