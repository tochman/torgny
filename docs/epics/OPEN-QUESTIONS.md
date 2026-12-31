# Torgny — cross-epic product decisions and scope gaps

**Status: Working document — decisions required before affected features are specified for implementation.**

This document collects questions that affect more than one epic or do not yet have a clear epic owner. Epic-specific questions remain in each epic's own document.

Do not treat an unanswered item as permission for an implementation agent to invent a product rule. When a decision is made, record it here and update every affected story.

## Contributor publishing and editorial control

- [x] Which contributor categories, if any, receive direct-publication permission? None: an editor approves every contribution, decided 2026-12-30.
- [x] Which contribution types require editorial review before publication? All of them, decided 2026-12-30.
- [x] Which edits to published contributions require renewed editorial approval? All of them, decided 2026-12-30.
- [ ] Can contributors submit co-authored work, transfer ownership or withdraw an article? **Partly decided 2026-12-30:** a submitted text can be taken back until an editor has decided, and an editor decides on a request to remove a published text (US-0201). Still open: co-authored work and transfer.
- [x] What happens to published contributions and attribution when a contributor closes or deletes their account? They stay, with name and profile, decided 2026-12-30 (US-0201).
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
- [x] Which analysis types require mandatory human review, and who is qualified to perform it? **Decided 2026-12-15:** every analysis needs a recorded decision by an editor before it can be published. Any editor can decide, and the same editor may publish (US-0704).
- [ ] How should an analysis be treated when its source system republishes, changes or retracts it? **Partly decided 2026-12-15:** a decision applies to the version that the editor read. A new version needs a new decision before it can be published, and what is already published stays as it is (US-0704). Still open: how editors compare versions (US-0707), and what readers are told after a correction or a withdrawal (US-0709).
- [x] Should Torgny display an explicit AI-generated label, and what wording and placement should be used? **Decided 2026-12-15:** yes, on every published external analysis. It says before the text that the analysis is written with AI by Riksdagsmonitor and that an editor at Torgny has chosen to publish it (US-0704). **Decided 2026-12-16:** also on Torgny's own perspective pieces. They say before the text that they are Torgny's opinion and written with the help of AI (US-0711).
- [x] How are Torgny's own perspective pieces written, checked and paid for (US-0711)? **Decided 2026-12-16:** an editor asks for a draft from a selected analysis, and Claude Opus 5.5 writes it for at most 10 US dollars per calendar month. It follows an editorial line that Claude proposes and the product owner approves, where M and KD are neutral leaning negative. Every factual claim points to a document or a finding in the received analysis, and one that does not is marked. Until the independent review is built (US-0712), an editor may publish a draft after reading it.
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

- [x] Which legal entity will operate Torgny and act as data controller? **Decided 2026-12-29:** Auctum Solutions AB (US-1002).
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
