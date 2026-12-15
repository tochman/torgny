# Torgny — cross-epic product decisions and scope gaps

**Status: Working document — decisions required before affected features are specified for implementation.**

This document collects questions that affect more than one epic or do not yet have a clear epic owner. Epic-specific questions remain in each epic's own document.

Do not treat an unanswered item as permission for an implementation agent to invent a product rule. When a decision is made, record it here and update every affected story.

## Contributor publishing and editorial control

- [ ] Which contributor categories, if any, receive direct-publication permission?
- [ ] Which contribution types require editorial review before publication?
- [ ] Which edits to published contributions require renewed editorial approval?
- [ ] Can contributors submit co-authored work, transfer ownership or withdraw an article?
- [ ] What happens to published contributions and attribution when a contributor closes or deletes their account?
- [ ] What verification is required for pseudonymous contributors, and what information is kept private?

## Community and moderation

- [ ] Is participation limited to registered users, or will any limited guest participation be considered?
- [ ] What reply depth and thread presentation should be used?
- [ ] Which notification events are enabled by default, and which require explicit opt-in?
- [ ] What are the exact mute, block, appeal and moderation time-limit policies?
- [ ] Should structured debates allow multiple positions, a neutral contribution option or open-ended arguments?
- [ ] When possible, should appeals be reviewed by someone other than the original moderator?

## Accounts, privacy and security

- [ ] Which account verification methods are required at launch?
- [ ] Which privacy choices require explicit consent, and which are handled through other lawful bases?
- [ ] What account data is retained after closure, and for how long?
- [ ] Which security events trigger user notifications?
- [ ] What public attribution remains on contributions and comments after account deletion?

## Political intelligence

- [ ] What minimum source metadata is required before an analysis can be considered for publication?
- [ ] Which analysis types require mandatory human review, and who is qualified to perform it?
- [ ] How should an analysis be treated when its source system republishes, changes or retracts it?
- [ ] Should Torgny display an explicit AI-generated label, and what wording and placement should be used?
- [ ] What is the editorial process when a cited source is inaccessible or later found to be incorrect?

## Membership and commercial model

- [ ] Is Supporter a separate subscription tier or an add-on to Plus?
- [ ] Which benefits are committed at launch, and which remain future possibilities?
- [ ] What cancellation, refund, grace-period and failed-payment policies will apply?
- [ ] Which currencies, tax treatments and billing markets are in scope initially?
- [ ] Will political advertising be prohibited, permitted under restrictions or assessed case by case?
- [ ] Which advertiser categories are prohibited or require enhanced review?
- [ ] Which campaign metrics may be shared with advertisers under the privacy policy?

## Trust, privacy and legal compliance

EPIC-10 now contains draft stories for terms of use, privacy information, cookie information and consent, personal data rights, processing and retention records, legal contact information, policy versioning, community rules, legal applicability assessment, personal data incident handling and the ansvarig utgivare. The following decisions remain open:

- [ ] Which legal entity will operate Torgny and act as data controller?
- [ ] Which countries will be targeted at initial launch?
- [ ] Will users under 18 be permitted, and what age-related safeguards are needed?
- [ ] Which analytics, advertising, embedded media, payment and newsletter providers are planned?
- [ ] Will Torgny use personalized advertising or analytics requiring optional consent?
- [ ] Who approves legal document wording and material changes?
- [ ] Which language version is authoritative if Swedish and English legal documents differ?
- [ ] What is the legal applicability of the Digital Services Act to Torgny's actual service model and size?
- [ ] Will Torgny apply for an utgivningsbevis, and who will be ansvarig utgivare (US-1012)?
- [ ] If it does, how is direct publication by contributors (US-0201) reconciled with the publisher's right to decide over all content?

## Capabilities needing an epic owner and scope

### Newsletters

The product vision includes newsletters, but the current stories do not yet define the complete reader and editorial lifecycle. Scope should consider:

- Reader subscription, preference changes and unsubscribe.
- Editorial creation, review, scheduling and delivery.
- Language versions and language preference.
- Free, paid and member-only newsletters, if applicable.
- Sponsorship placement and disclosure.
- Delivery status, bounce handling and privacy-preserving reporting.

Potential ownership spans EPIC-01, EPIC-08 and EPIC-09. Decide whether this is one dedicated epic or a set of stories distributed across those epics.

### Torgny Live

The product vision includes live digital conversations and debates. Scope should consider:

- Event creation, description, scheduling and cancellation.
- Registration, attendance and capacity.
- Participant and moderator roles.
- Live questions, audience participation and moderation.
- Accessibility, captions and language support.
- Recording, replay and post-event publication, if offered.
- Sponsorship and member access, if applicable.

Clarify how Torgny Live relates to structured debates in EPIC-03 before creating implementation stories.

### Accessibility

Accessibility is a cross-cutting product requirement, not merely a visual polish task. Establish a product-level baseline for:

- Keyboard navigation and visible focus.
- Screen-reader labels and semantic structure.
- Text resizing, contrast and readable line lengths.
- Captions or transcripts for audio and video where applicable.
- Accessible forms, errors, dialogs and interactive controls.
- Avoiding colour as the sole means of communicating meaning.

The target standard and conformance level require an explicit product decision and validation plan.

### Editorial analytics

The current contributor statistics story does not cover the editorial team's needs. Decide what measures are needed for editorial planning, readership, content performance and contributor growth, and how to avoid exposing individual reader behaviour.

### Content lifecycle and retention

Define consistent rules for archive, withdrawal, deletion, correction, account closure and retention across editorial articles, contributor articles, comments, debates, translations and external analyses.

## Guidance for Spec Kit and Thadeus

- A user story describes a user need and product outcome; it is not itself a complete implementation specification.
- Each selected story or tightly related feature should receive its own Spec Kit specification before technical planning.
- The specification must preserve the story's business rules and acceptance criteria, expand them into concrete scenarios and identify unresolved decisions.
- Technical architecture, data models, APIs, frameworks and infrastructure must not be inferred from product stories.
- An unanswered product decision must remain an explicit question or a documented release blocker, not be silently resolved by an agent.
- Keep stable story IDs when revising existing stories. New stories receive the next unused ID in their epic.
