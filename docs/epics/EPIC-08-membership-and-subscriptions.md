# EPIC-08: Membership and subscriptions

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Free access, paid tiers, supporter membership, billing and subscriber entitlements. Proposed tiers and prices are hypotheses for validation, not approved commitments.

**Stories:** US-0801, US-0802, US-0803, US-0804, US-0805, US-0806, US-0807, US-0808, US-0809, US-0810

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0801: Read public content without subscribing** 📋 Planned

- As a **visitor**, in order to **ensure that I can discover the publication and decide whether it is valuable to me**, I would like to **access public Torgny content without paying**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Public content can be shared and discovered without a subscription.
  - [ ] **User experience:** Access restrictions are explained clearly when a visitor reaches subscriber-only content.
  - [ ] **Technical/product behaviour:** Public and restricted content states are explicit and consistently enforced.
  - [ ] **Business:** Registration is not required merely to read all public content.
  - [ ] Access is checked when the content is opened, not only when a link is first displayed. A public article remains accessible without account registration unless a clearly stated exception applies.
- **Dependencies:** TBD

**US-0802: Subscribe to Torgny Plus** 📋 Planned

- As a **reader**, in order to **ensure that I can access additional content and reader benefits**, I would like to **subscribe to a paid membership tier**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Plus benefits are clearly described before purchase.
  - [ ] **User experience:** The reader can review price, billing period, renewal terms and cancellation conditions.
  - [ ] **Technical/product behaviour:** Entitlements are granted only after successful subscription confirmation.
  - [ ] **Technical/product behaviour:** Subscription status and access are updated when payment or renewal status changes.
  - [ ] **Business:** Pricing, tax treatment and exact benefits remain subject to commercial validation.
  - [ ] A checkout that is abandoned, declined or interrupted does not grant paid access. Duplicate payment notifications do not create duplicate subscriptions or entitlements.
- **Dependencies:** TBD

**US-0803: Support Torgny as a supporter** 📋 Planned

- As a **reader who values Torgny**, in order to **ensure that I can contribute more to the publication's long-term independence**, I would like to **choose a higher supporter tier**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Supporter benefits and the supporting purpose are transparent.
  - [ ] **User experience:** The reader can choose the supporter tier and understand how it differs from Plus.
  - [ ] **Business:** Supporter status does not buy editorial influence, preferential treatment in debate moderation or guaranteed publication.
  - [ ] **Technical/product behaviour:** Supporter entitlements are distinct from editorial permissions.
  - [ ] Supporter status does not grant special moderation, publication or editorial rights. The supporter offer states the actual benefits and price before purchase.
- **Dependencies:** TBD

**US-0804: Manage my subscription** 📋 Planned

- As a **subscriber**, in order to **ensure that I can update billing details, understand renewal and cancel when I choose**, I would like to **manage my subscription**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The subscriber can view current plan, status, next renewal and available management actions.
  - [ ] **User experience:** Cancellation and plan changes are explained clearly.
  - [ ] **Technical/product behaviour:** Entitlements reflect the actual subscription state and applicable billing period.
  - [ ] **Business:** Cancellation does not involve deceptive or obstructive steps.
  - [ ] Cancellation and plan changes show their effective date. A cancelled subscription is not treated as immediately expired unless the applicable terms say so.
- **Dependencies:** TBD

**US-0805: Subscribe in my preferred language** 📋 Planned

- As a **Swedish- or English-speaking subscriber**, in order to **I can understand the offer and terms**, I would like to **the subscription journey and account communications in my preferred language**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Plan descriptions, checkout information and account communications are available in Swedish and English.
  - [ ] **Technical/product behaviour:** Language preference is respected where localized content exists.
  - [ ] **Business:** A subscription is valid across both language versions of Torgny, not tied to one language edition.
  - [ ] The language used for checkout and essential account communications is consistent throughout the journey. The subscription's scope remains Torgny-wide, regardless of content language.
- **Dependencies:** TBD

**US-0806: Receive member benefits** 📋 Planned

- As a **subscriber**, in order to **my subscription provides clear ongoing value**, I would like to **access to the benefits included in my plan**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Benefits may include premium articles and analysis, selected newsletters, saved reading features, member events or other explicitly defined services.
  - [ ] **User experience:** The subscriber can identify which benefits are included in their plan.
  - [ ] **Technical/product behaviour:** Access is controlled by plan entitlements.
  - [ ] **Business:** Benefits are not advertised until they are available or clearly identified as planned.
  - [ ] A benefit is available only when the subscriber's current plan includes it and the benefit is operationally available. An unavailable or discontinued benefit is not represented as currently accessible.
  - [ ] **Business:** Subscriber ad-free benefits, if offered, are enforced consistently. A user entitled to an ad-free experience is excluded from placements covered by that entitlement. (Moved from US-0901.)
  - [ ] **Technical/product behaviour:** Search respects access permissions for paid content: results exclude content the current visitor is not entitled to access. (Moved from US-0502.)
- **Dependencies:** TBD

**US-0807: Offer annual billing** 📋 Planned

- As a **subscriber**, in order to **I can pay less frequently and potentially receive a discounted rate**, I would like to **an annual payment option**.

- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Annual and monthly options can be compared before purchase.
  - [ ] **Business:** Any discount and total annual cost are clearly stated.
  - [ ] **Technical/product behaviour:** Renewal period and entitlement dates are handled correctly.
  - [ ] **Business:** Annual pricing is a commercial decision to validate.
  - [ ] The total amount, billing interval, renewal date and any discount are visible before confirmation. Switching billing periods does not create overlapping active subscriptions unintentionally.
- **Dependencies:** TBD

**US-0808: Resolve a failed or overdue payment** 📋 Planned

- As a **subscriber**, in order to **maintain or understand my membership**, I would like to **receive clear information and next steps when a payment fails**.
- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The subscriber is informed when a payment attempt fails or requires action, using an available and appropriate communication channel.
  - [ ] The message explains the current subscription state and any relevant date or grace period defined by the commercial policy.
  - [ ] The subscriber can access an available way to update payment details or retry where supported.
  - [ ] Entitlements follow the published payment and grace-period policy and are not changed based on an unconfirmed payment result.
  - [ ] The subscriber is informed when payment recovery succeeds or when access changes.
- **Dependencies:** US-0802, US-0804

**US-0809: View payment history and receipts** 📋 Planned

- As a **subscriber**, in order to **keep track of my payments**, I would like to **view my payment history and retrieve available receipts**.
- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The subscriber can view the available payment records associated with their account.
  - [ ] Each record identifies the amount, currency, date, status and relevant subscription period where available.
  - [ ] A receipt or invoice can be opened or retrieved when one has been issued.
  - [ ] Failed, pending, refunded and completed payments are distinguishable.
  - [ ] Payment information is visible only to the account holder and authorized personnel.
- **Dependencies:** US-0802, US-0804

**US-0810: Understand subscription expiry and renewal** 📋 Planned

- As a **subscriber**, in order to **avoid unexpected loss or continuation of access**, I would like to **understand when my subscription renews or expires**.
- **Epic:** EPIC-08
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The account displays the current subscription period and next renewal or expiry date where applicable.
  - [ ] The subscriber can distinguish cancellation at period end from immediate termination.
  - [ ] Entitlements remain available for the period promised by the applicable subscription terms.
  - [ ] The subscriber receives appropriate notice of a material change to renewal or expiry status.
  - [ ] The displayed status reflects confirmed subscription information and does not rely solely on a client-side assumption.
- **Dependencies:** US-0802, US-0804, US-0807


## Outstanding product decisions

  - [ ] Is Supporter a separate subscription tier or an add-on to Plus?
  - [ ] Which benefits are committed at launch, and which remain future possibilities?
  - [ ] What cancellation, refund, grace-period and failed-payment policies will apply?
  - [ ] Which currencies, tax treatments and billing markets are in scope initially?
