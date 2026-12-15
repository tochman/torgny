# EPIC-09: Advertising and sponsorship

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Display advertising, newsletter sponsorship, sponsored content, partnerships and campaign management. Commercial activity must not compromise editorial independence or be confused with independent journalism.

**Stories:** US-0901, US-0902, US-0903, US-0904, US-0905, US-0906, US-0907, US-0908, US-0909, US-0910

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0901: Display clearly identified advertisements** 🚀 Deployed

- As a **advertiser**, in order to **ensure that I can reach relevant readers**, I would like to **place display advertisements in agreed Torgny placements**.

- **Epic:** EPIC-09
- **Status:** Deployed 2026-12-15: ads are labelled ANNONS with their sponsor, and show only in their placement and active period.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Available placements are defined.
  - [x] **User experience:** Advertisements are visibly identified as advertising.
  - [x] **Technical/product behaviour:** Ads are distinguishable from editorial and contributor content.
  - [x] An advertisement cannot appear in an unapproved placement or outside its active campaign period.
- **Moved:** commercial terms to US-0905. Compliance with law, platform policy and Torgny's advertising standards to US-0908 and US-0910. Ad-free reading for subscribers to US-0806.
- **Dependencies:** TBD

**US-0902: Sponsor a newsletter** 📋 Planned

- As a **sponsor**, in order to **ensure that my organization can reach an audience interested in its subject**, I would like to **sponsor an eligible newsletter placement**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Sponsorship format, placement, audience description and delivery volume are agreed in advance.
  - [ ] **User experience:** Sponsored placements are clearly labelled in the newsletter.
  - [ ] **Technical/product behaviour:** Sponsor material is associated with a campaign and can be measured using approved aggregate metrics.
  - [ ] **Business:** Newsletter sponsorship does not grant control over editorial content.
  - [ ] The sponsor, placement and delivery period are visible in the agreed newsletter format. Reporting distinguishes sent, delivered, opened and clicked measures where those measures are available.
- **Dependencies:** TBD

**US-0903: Sponsor a thematic series or event** 📋 Planned

- As a **sponsor**, in order to **ensure that I can associate my organization with a subject relevant to the audience**, I would like to **support a clearly defined thematic series or event**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The sponsorship scope and sponsor visibility are agreed and disclosed.
  - [ ] **User experience:** Readers can identify the sponsor and understand that the activity is sponsored.
  - [ ] **Business:** The sponsor cannot dictate editorial conclusions, suppress independent viewpoints or approve unrelated editorial content.
  - [ ] **Technical/product behaviour:** Sponsorship metadata and campaign dates can be managed by authorized commercial staff.
  - [ ] The sponsorship disclosure remains visible in all agreed event or series materials. Sponsor recognition does not imply editorial approval of the sponsor or its position.
- **Dependencies:** TBD

**US-0904: Publish sponsored content transparently** 📋 Planned

- As a **commercial partner**, in order to **ensure that the commercial relationship is visible to readers**, I would like to **submit or commission clearly labelled sponsored material**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Sponsored content is governed by a published policy and applicable law.
  - [ ] **User experience:** Sponsored material is labelled prominently before and during reading, not only in fine print.
  - [ ] **User experience:** The sponsor is identified.
  - [ ] **Technical/product behaviour:** Sponsored status cannot be removed by ordinary editorial formatting or accidentally omitted from content listings.
  - [ ] **Business:** Sponsored content is not represented as independent journalism or as an ordinary contributor article.
  - [ ] Sponsored status and sponsor identity remain visible in article pages, cards, search results and share previews. Removing sponsorship requires an authorized decision and does not convert the material into independent editorial content.
- **Dependencies:** TBD

**US-0905: Manage commercial campaigns** 📋 Planned

- As an **authorized commercial user**, in order to **ensure that Torgny can sell and fulfil advertising and sponsorship agreements**, I would like to **manage campaigns and placements**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Authorized staff can record campaign details, placements, creative assets, dates and status.
  - [ ] **Technical/product behaviour:** Campaigns run only in approved placements and during agreed dates.
  - [ ] **Technical/product behaviour:** Commercial permissions are separate from editorial permissions.
  - [ ] **Business:** Campaign delivery and reporting follow the agreed commercial terms.
  - [ ] A campaign cannot be activated without the required approved creative, placement, schedule and commercial authorization. Paused, ended or rejected campaigns are not delivered.
  - [ ] **Business:** Commercial terms for the available placements are defined. (Moved from US-0901.)
- **Dependencies:** TBD

**US-0906: Review campaign performance** 📋 Planned

- As a **advertiser or sponsor**, in order to **ensure that I can assess the value of the placement**, I would like to **receive understandable campaign reporting**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Reporting uses agreed, meaningful aggregate metrics.
  - [ ] **Technical/product behaviour:** Reports do not expose identifiable reader-level data unless a lawful, explicit basis and product policy permit it.
  - [ ] **User experience:** Reporting defines each metric and its measurement period.
  - [ ] **Business:** Performance reporting does not imply that advertising caused editorial coverage or audience opinions.
  - [ ] Reports state the reporting period, metric definitions and known limitations. Small or privacy-sensitive audiences are aggregated or withheld according to the reporting policy.
- **Dependencies:** TBD

**US-0907: Maintain a commercial and editorial firewall** 📋 Planned

- As a **reader**, in order to **ensure that I can distinguish journalism from commercial messages**, I would like to **trust that advertising and sponsorship do not determine Torgny's editorial conclusions**.

- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Torgny maintains a clear policy separating commercial and editorial decision-making.
  - [ ] **Technical/product behaviour:** Commercial roles cannot silently alter editorial decisions, article conclusions or moderation outcomes.
  - [ ] **User experience:** Sponsored and advertising material is consistently disclosed.
  - [ ] **Business:** Political advertising and sensitive sponsorship categories receive a separate policy and legal review before being offered.
  - [ ] Commercial staff cannot approve editorial conclusions or change moderation outcomes through commercial permissions. Any exceptional conflict or attempted interference can be escalated and recorded.
- **Dependencies:** TBD

**US-0908: Review and manage advertising creative** 📋 Planned

- As an **authorized commercial user**, in order to **ensure that advertisements are suitable before delivery**, I would like to **submit, review, approve or reject campaign creative**.
- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Authorized staff can associate creative assets with the relevant advertiser, campaign and placement.
  - [ ] Creative assets have a review status that is distinguishable from campaign status.
  - [ ] Only approved creative can be scheduled for delivery.
  - [ ] Rejected creative has a recorded reason and can be replaced without losing the review history.
  - [ ] Creative changes made after approval require the review required by the advertising policy.
  - [ ] Advertisements retain their required sponsor and advertising disclosures in every supported placement.
  - [ ] **Business:** Advertising must comply with applicable law, platform policy and Torgny's own advertising standards. (Moved from US-0901; political and sensitive advertising is covered by US-0910.)
- **Dependencies:** US-0901, US-0905

**US-0909: Manage advertiser and sponsor records** 📋 Planned

- As an **authorized commercial user**, in order to **manage commercial relationships consistently**, I would like to **maintain advertiser and sponsor information and its relationship to campaigns**.
- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Authorized staff can create and update advertiser or sponsor records with the information required by the commercial process.
  - [ ] Campaigns and sponsorships can be associated with the relevant organization.
  - [ ] Contact and contractual information is not exposed publicly through advertisements or editorial pages.
  - [ ] Changes to advertiser status or eligibility can be reflected in campaign review.
  - [ ] Access to commercial records follows the separation between commercial and editorial permissions.
- **Dependencies:** US-0905, US-0907

**US-0910: Review political and sensitive advertising eligibility** 📋 Planned

- As an **authorized commercial and policy reviewer**, in order to **protect Torgny's independence and comply with applicable requirements**, I would like to **assess political or otherwise sensitive advertising before it is accepted**.
- **Epic:** EPIC-09
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] Political and other designated sensitive advertising categories are subject to an explicit policy before sale or publication.
  - [ ] An advertiser or campaign in a designated category cannot bypass the required review.
  - [ ] The review records the decision, responsible role, relevant disclosure requirements and reason.
  - [ ] Rejected or restricted campaigns cannot be delivered through ordinary campaign scheduling.
  - [ ] Public disclosures meet the applicable policy and legal requirements.
  - [ ] The story does not assume that political advertising will be accepted; whether it is permitted remains an explicit product and policy decision.
  - [ ] **Business:** Political and sensitive advertising must comply with applicable law, platform policy and Torgny's own advertising standards. (Moved from US-0901; other advertising is covered by US-0908.)
- **Dependencies:** US-0901, US-0905, US-0907


## Outstanding product decisions

  - [ ] Will political advertising be prohibited, permitted under restrictions or assessed case by case?
  - [ ] Which advertiser categories are prohibited or require enhanced review?
  - [ ] Which ad placements are excluded from ad-free membership benefits, if any?
  - [ ] Which campaign performance metrics may be shared with advertisers under the privacy policy?
