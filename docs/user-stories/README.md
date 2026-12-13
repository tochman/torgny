# Torgny — user stories

**Status: Working draft — for product review only**

This backlog translates the current product direction into user stories and acceptance criteria. It is intentionally a discussion document, not an approved delivery plan. Stories may be changed, split, merged, reprioritised or removed during review.

The stories describe user and business outcomes. They do not prescribe implementation technology, integration protocols, database structure or deployment architecture.

## Product principles

- Torgny is a two-language political publication and community, in Swedish and English.
- Swedish and English are equal publication languages, not separate products.
- Torgny combines editorial journalism, external political analysis, contributor publishing and reader debate.
- Contributors should have a meaningful reason to publish on Torgny and build an audience there.
- Readers should be able to move from reading to following, discussing, contributing and subscribing.
- Commercial activity must be transparent and must not compromise editorial independence.
- Sweden and the European Union are equally important areas of political coverage.
- Public content should be discoverable and shareable; registration and payment should be required only where they create clear value.
- EPIC-00 remains reserved for bug fixes and minor tasks.

## Epic index

| Epic | Focus | User story document |
|---|---|---|
| EPIC-00 | Bug fixes and minor tasks | [EPIC-00](EPIC-00-bug-fixes-and-minor-tasks.md) |
| EPIC-01 | Editorial publishing | [EPIC-01](EPIC-01-editorial-publishing.md) |
| EPIC-02 | Contributor publishing | [EPIC-02](EPIC-02-contributor-publishing.md) |
| EPIC-03 | Community and debate | [EPIC-03](EPIC-03-community-and-debate.md) |
| EPIC-04 | Accounts, profiles and identity | [EPIC-04](EPIC-04-accounts-profiles-and-identity.md) |
| EPIC-05 | Discovery and personalization | [EPIC-05](EPIC-05-discovery-and-personalization.md) |
| EPIC-06 | Editorial operations and moderation | [EPIC-06](EPIC-06-editorial-operations-and-moderation.md) |
| EPIC-07 | Political intelligence and analysis | [EPIC-07](EPIC-07-political-intelligence-and-analysis.md) |
| EPIC-08 | Membership and subscriptions | [EPIC-08](EPIC-08-membership-and-subscriptions.md) |
| EPIC-09 | Advertising and sponsorship | [EPIC-09](EPIC-09-advertising-and-sponsorship.md) |

## Story format

Each story uses:

**As a** [user or stakeholder], **I want** [capability], **so that** [benefit].

Acceptance criteria are grouped where useful into:

- **Business:** the outcome and policy the product must support.
- **User experience:** what the user can see or do.
- **Technical/product behaviour:** observable system behaviour and constraints.

Acceptance criteria are intended to be testable. They do not imply a particular technical implementation.

## Cross-cutting requirements

The following apply across relevant epics:

### Language and localization

- Swedish and English are first-class content languages.
- Every content item has an explicit language.
- A translation is linked to its source/original content and is not treated as an unrelated article.
- Language preference influences the interface and content discovery but does not prevent users from accessing the other language.
- Dates, numbers, labels, metadata, emails and transactional messages must be localized.
- User-generated content is not silently translated or altered.
- Machine translations must be identifiable as such until reviewed or approved according to editorial policy.

### Editorial transparency

- Readers can distinguish Torgny editorial content, contributor content, externally generated political analysis and sponsored content.
- Authorship, source provenance and editorial status are presented consistently.
- Commercial relationships do not confer editorial control.

### Privacy, safety and trust

- Users can understand how their public profile and contributions appear.
- Moderation rules are visible and applied consistently.
- Personal data is not exposed through public profile or analytics features without an explicit product decision and appropriate consent.
- Engagement mechanisms should reward useful participation, not volume, outrage or harassment.

## Suggested review process

Review one epic at a time. For each story, decide whether it belongs in the product, whether its scope is clear, whether the acceptance criteria describe the intended outcome, and whether it is appropriate for an initial release.

Do not turn these stories into implementation tasks until the product scope and priorities have been reviewed.
