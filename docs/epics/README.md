# Torgny — product epics

**Status: Working draft**

This document defines the current product-area proposal. The detailed draft user stories and acceptance criteria are maintained separately in [docs/user-stories](../user-stories/README.md).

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

## Epic overview

| ID | Epic | Responsibility |
|---|---|---|
| EPIC-00 | Bug fixes and minor tasks | Reserved for defects and small tasks that do not warrant a dedicated epic. |
| EPIC-01 | Editorial publishing | Editorial content, publication experience and language versions. |
| EPIC-02 | Contributor publishing | Self-publishing, contributor profiles, audience building and contributor tools. |
| EPIC-03 | Community and debate | Comments, structured debate, discussion following and participation. |
| EPIC-04 | Accounts, profiles and identity | Registration, authentication, user identity, profiles and preferences. |
| EPIC-05 | Discovery and personalization | Search, navigation, language-aware discovery, followed topics and personalized feeds. |
| EPIC-06 | Editorial operations and moderation | Editorial workflows, translation review, publication controls and community moderation. |
| EPIC-07 | Political intelligence and analysis | External political analysis from Riksdagsmonitor and EU Parliament Monitor. |
| EPIC-08 | Membership and subscriptions | Free access, paid tiers, supporter membership, billing and subscriber entitlements. |
| EPIC-09 | Advertising and sponsorship | Display advertising, newsletter sponsorship, sponsored content, partnerships and campaign management. |

## Cross-cutting product principles

### Swedish and English

Swedish and English are equal publication languages from the beginning. They are not separate products or isolated editions.

Every content item has an explicit language. Translations are linked to their original content while retaining their own language-specific text, URL and metadata. Content may be published in one language only. Readers can prioritize a preferred language while still discovering and accessing material in the other language.

The language of an article is independent of its political coverage area. Swedish political coverage may be published in English, and European coverage may be published in Swedish.

### Contributor-led growth

Contributor publishing is a central product capability and a potential growth mechanism. Contributors should have a reason to publish on Torgny: a public profile, stable article links, discoverability, the ability to build a following, useful aggregate statistics and ways to engage with readers.

Contributors bring their own networks and readers to Torgny. The product should help those readers discover more of the publication and become participants or subscribers.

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
- EPIC-00 remains reserved for bug fixes and minor tasks.

## Political coverage and external sources

Sweden and the European Union are equally important areas of coverage.

- Riksdagsmonitor is the source for AI-generated analysis of the Swedish parliament and government.
- EU Parliament Monitor is the source for AI-generated analysis of the European Parliament.

The European Parliament MCP Server is a separate data and tool layer and should not be confused with EU Parliament Monitor itself.

This epic structure does not prescribe whether data is exchanged through APIs, files, MCP tools or another mechanism. Those are technical decisions for later analysis.

## Planning status

The user stories in [docs/user-stories](../user-stories/README.md) are an initial translation of the current product vision into testable outcomes. They remain drafts.

Review the epic boundaries and stories before prioritizing releases or defining implementation tasks. Do not treat illustrative subscription prices, commercial packages or proposed formats as approved business decisions.
