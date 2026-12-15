# Torgny — user story index

**Status: Working draft — for product review only**

The epic documents are the canonical source for user stories and acceptance criteria. Each story is maintained inside its owning epic rather than duplicated in a separate backlog file.

## Epic index

| Epic | Focus | User stories |
|---|---|---|
| [EPIC-00](../epics/EPIC-00-bug-fixes-and-minor-tasks.md) | Bug fixes and minor tasks | 0 |
| [EPIC-01](../epics/EPIC-01-editorial-publishing.md) | Editorial publishing | 10 |
| [EPIC-02](../epics/EPIC-02-contributor-publishing.md) | Contributor publishing | 12 |
| [EPIC-03](../epics/EPIC-03-community-and-debate.md) | Community and debate | 10 |
| [EPIC-04](../epics/EPIC-04-accounts-profiles-and-identity.md) | Accounts, profiles and identity | 8 |
| [EPIC-05](../epics/EPIC-05-discovery-and-personalization.md) | Discovery and personalization | 8 |
| [EPIC-06](../epics/EPIC-06-editorial-operations-and-moderation.md) | Editorial operations and moderation | 11 |
| [EPIC-07](../epics/EPIC-07-political-intelligence-and-analysis.md) | Political intelligence and analysis | 12 |
| [EPIC-08](../epics/EPIC-08-membership-and-subscriptions.md) | Membership and subscriptions | 10 |
| [EPIC-09](../epics/EPIC-09-advertising-and-sponsorship.md) | Advertising and sponsorship | 10 |
| [EPIC-10](../epics/EPIC-10-trust-privacy-and-legal-compliance.md) | Trust, privacy and legal compliance | 12 |

## Story format

The epic files follow the project convention established in Captain's Log and aligned with the Spec Kit workflow used in the Thadeus development process:

- Stable story identifiers in the form `US-XXYY`, where `XX` is the epic number and `YY` is the sequence within that epic.
- A user-centred statement following the Captain's Log convention: **As a [role], in order to [benefit], I would like to [capability].**
- Epic, status, priority and complexity metadata.
- Explicit, testable acceptance criteria, grouped by Business, User experience and Technical/product behaviour where useful.
- Error and edge-case behaviour for important flows, including failure, unavailable data, permission boundaries and state changes.
- Outstanding product decisions recorded separately; agents must not invent answers.
- Dependencies recorded separately.
- Draft status until the product owner has reviewed and accepted the story.

Priority, complexity and dependencies are marked TBD where they have not yet been decided. They must not be inferred by an agent.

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

Review one epic at a time. Do not turn draft stories into implementation tasks until the product scope, priorities and acceptance criteria have been reviewed.
