# EPIC-10: Trust, privacy and legal compliance

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Establish the public rules, transparency information and operational safeguards required to run Torgny as a public digital publication and community. This epic covers terms of use, privacy information, cookies and consent, user rights, legal contact information and the internal processes needed to keep these commitments accurate. It does not replace legal review by qualified counsel.

**Stories:** US-1001, US-1002, US-1003, US-1004, US-1005, US-1006, US-1007, US-1008, US-1009, US-1010, US-1011, US-1012, US-1013, US-1014

**Status:** Working draft — product and legal review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-1001: Read and accept the terms of use** 📋 Planned

- As a **visitor or registered user**, in order to **understand the rules and responsibilities that apply when using Torgny**, I would like to **read the current terms of use in a clear and accessible form**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The terms explain the relationship between Torgny and its users, permitted and prohibited use, account responsibilities, user-submitted content, moderation, intellectual property and the circumstances in which access may be restricted or terminated.
  - [ ] **Business:** The terms identify the service provider and provide an appropriate contact route.
  - [ ] **User experience:** The current terms are publicly accessible without requiring an account and are available in Swedish and English.
  - [ ] **User experience:** The terms are written in clear language and can be accessed from persistent locations such as the site footer and relevant registration flows.
  - [ ] **Technical/product behaviour:** Where acceptance is required to create an account or use a specific feature, the user must take an explicit affirmative action; acceptance is not inferred from browsing or from consent to cookies.
  - [ ] **Technical/product behaviour:** The system records which version a user accepted and when, where acceptance is required.
  - [ ] **Business:** Paid membership, billing, renewal, cancellation and consumer information are covered by the applicable subscription terms in EPIC-08 and are consistent with these general terms.
- **Dependencies:** US-0401, US-0604, US-0802, US-1008, US-1010

**US-1002: Read the privacy policy** 🚀 Deployed

- As a **visitor or user**, in order to **understand how Torgny handles my personal data**, I would like to **read a clear privacy policy before and while using the service**.

- **Epic:** EPIC-10
- **Status:** Deployed 2026-12-29
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** The policy identifies the data controller and provides contact details, including the data protection contact or DPO where applicable.
  - [x] **Business:** The policy explains the purposes and legal bases for processing, categories of personal data, recipients or recipient categories, retention periods or criteria, and any transfers outside the EU/EEA.
  - [x] **Business:** The policy explains applicable data subject rights, how to exercise them and how to complain to the relevant supervisory authority.
  - [x] **Business:** The policy describes relevant profiling or automated decision-making where applicable, including meaningful information about its logic and likely consequences where legally required.
  - [x] **User experience:** The policy is available in Swedish and English, is publicly accessible and uses clear language.
  - [x] **Technical/product behaviour:** The policy reflects actual product behaviour, service providers and data flows; it is not published as a generic template containing unverified statements.
  - [x] **Technical/product behaviour:** The policy can be updated and its effective date and version identified.
- **Dependencies:** US-0407, US-1006, US-1008, US-1010

**US-1003: Read the cookie policy and cookie inventory** 📋 Planned

- As a **visitor**, in order to **understand what information is stored on or accessed from my device**, I would like to **see a current cookie policy describing Torgny's cookies and similar technologies**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The policy explains the purposes of each cookie or similar technology, its category, provider, whether it is first-party or third-party, the information involved and its storage duration.
  - [ ] **Business:** The policy distinguishes technologies that are strictly necessary for a service explicitly requested by the visitor from technologies that require consent.
  - [ ] **User experience:** The policy is available in Swedish and English and is accessible without registration.
  - [ ] **Technical/product behaviour:** The inventory reflects the technologies actually used by Torgny and its embedded services, analytics, advertising and other third parties.
  - [ ] **Technical/product behaviour:** Changes to the website, tags, embedded services or vendors trigger a review of the inventory and policy.
  - [ ] **Technical/product behaviour:** The policy explains how a visitor can review or withdraw consent.
- **Dependencies:** US-0901, US-1004, US-1006, US-1008

**US-1004: Manage cookie and similar technology consent** 📋 Planned

- As a **visitor**, in order to **control optional storage and tracking on my device**, I would like to **accept, reject or select cookie purposes and change my choice later**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Consent is requested for storage or access technologies where required, before those technologies are activated.
  - [ ] **User experience:** Accepting and rejecting optional technologies are equally clear and accessible choices in the initial consent interface.
  - [ ] **User experience:** Visitors can make granular choices by purpose where appropriate, rather than being forced to accept all optional purposes together.
  - [ ] **User experience:** Visitors can reopen the settings and withdraw or change consent at any time through a persistent, easy-to-find control.
  - [ ] **Technical/product behaviour:** No optional cookie, tracking pixel, analytics or advertising technology that requires consent is activated before valid consent for its purpose has been recorded.
  - [ ] **Technical/product behaviour:** Necessary technologies remain limited to what is required for the service or function explicitly requested; they are not used to justify unrelated analytics or advertising.
  - [ ] **Technical/product behaviour:** Consent records identify the relevant choice, purposes, policy or notice version and time, and can be retrieved as evidence where required.
  - [ ] **Technical/product behaviour:** Withdrawal takes effect for future collection and access as applicable; the interface does not claim that withdrawal retroactively erases information already lawfully collected.
  - [ ] **Business:** Refusing optional cookies does not block ordinary access to public content or unrelated account functions.
- **Dependencies:** US-1003, US-1006, US-1008

**US-1005: Exercise personal data rights** 📋 Planned

- As a **person whose data Torgny processes**, in order to **exercise my rights under applicable data protection law**, I would like to **submit and follow a request concerning my personal data**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The process supports applicable requests, including access, rectification, erasure, restriction, portability and objection, as well as withdrawal of consent where consent is the legal basis.
  - [ ] **User experience:** The policy explains how to submit a request, including a route for people who do not have an account.
  - [ ] **Technical/product behaviour:** Requests can be recorded, assigned, tracked and answered by authorized personnel.
  - [ ] **Technical/product behaviour:** Identity is verified proportionately where necessary without collecting excessive additional personal data.
  - [ ] **Business:** The process supports applicable response deadlines, extensions and explanations where a request cannot be fulfilled or an exemption applies.
  - [ ] **Technical/product behaviour:** The handling of a request is documented, including the outcome and relevant actions taken across applicable systems and processors.
  - [ ] **Business:** A request is not automatically fulfilled where doing so would conflict with a valid legal retention obligation or another applicable exception; the user receives an appropriate explanation.
- **Dependencies:** US-0406, US-0407, US-1002, US-1006, US-1010

**US-1006: Maintain personal data processing and retention records** 📋 Planned

- As an **authorized privacy or operations owner**, in order to **keep Torgny's public privacy information accurate and handle personal data responsibly**, I would like to **maintain an overview of processing activities, service providers and retention rules**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Each relevant processing activity has a documented purpose, data categories, data subject categories and applicable legal basis.
  - [ ] **Business:** Relevant recipients, processors, international transfers and safeguards are recorded where applicable.
  - [ ] **Business:** Retention periods or criteria and the intended deletion or anonymization process are documented for relevant data categories.
  - [ ] **Technical/product behaviour:** Authorized personnel can review and update the processing and retention information when product features, vendors or purposes change.
  - [ ] **Technical/product behaviour:** The information can be used to verify and update the privacy policy and respond to data subject requests.
  - [ ] **Technical/product behaviour:** Access to internal processing records is restricted to authorized roles and changes are traceable.
  - [ ] **Business:** Retention is not defined as indefinite by default; any exceptions require a documented purpose and applicable basis.
- **Dependencies:** US-0406, US-0802, US-0905, US-1002, US-1005, US-1010

**US-1007: Find the service provider and contact Torgny** 🚀 Deployed

- As a **visitor or user**, in order to **know who operates Torgny and where to direct a question, tip, article idea or complaint**, I would like to **find clear provider information and appropriate contact routes**.

- **Epic:** EPIC-10
- **Status:** Deployed 2026-12-30
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Torgny publicly identifies the legal entity or person providing the service, including the required business and contact details for the markets in which it operates.
  - [x] **User experience:** Visitors can find the information without signing in, including from a persistent site location.
  - [x] **User experience:** Contact routes distinguish general enquiries, privacy requests, complaints and, where applicable, notices concerning illegal content or service decisions.
  - [x] **User experience:** Contact routes also cover the newsroom: news tips, article pitches from would-be contributors, and corrections of published articles (handled under US-0607).
  - [x] **User experience:** The "Kontakt" / "Contact" entry in the footer opens the contact information, in Swedish and English, and no longer says "Kommer snart" / "Coming soon".
  - [x] **Business:** The page does not promise source protection or anonymity for tips beyond what has been legally and technically confirmed.
  - [ ] **Technical/product behaviour:** Contact information and routes are maintained by an authorized role and can be updated without a software release where appropriate. (Decided 2026-12-29: the details stay in the code, so a change is a small release.)
  - [ ] **Business:** The published information is reviewed against applicable Swedish and EU requirements before public launch. (Remains: legal review in US-1010.)
- **Built:** The contact section on the About page names Auctum Solutions AB and lists seven routes, six of them to one e-mail address with a subject line each. The company is not registered for VAT, so no number is shown.
- **Dependencies:** US-0607, US-1001, US-1002, US-1005, US-1010

**US-1008: Manage policy versions and notify users of material changes** 📋 Planned

- As an **authorized policy owner**, in order to **keep Torgny's public commitments current and traceable**, I would like to **publish, version and communicate changes to legal and privacy documents**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Terms, privacy information, cookie information and community rules have identifiable versions and effective dates.
  - [ ] **Technical/product behaviour:** Previous published versions are retained for audit and to establish which version applied at a given time.
  - [ ] **User experience:** Users can identify the current version and access relevant previous versions where appropriate.
  - [ ] **Business:** Material changes are communicated to affected users in a manner appropriate to the change and applicable law.
  - [ ] **Technical/product behaviour:** Where renewed acceptance is required, the system can request and record it before the user continues with the affected feature.
  - [ ] **Technical/product behaviour:** A translation is not silently treated as legally equivalent if it is missing, outdated or materially inconsistent with the approved source version.
  - [ ] **Business:** Policy publication and effective dates are coordinated with actual product behaviour; a policy cannot be used to legitimize a feature that has not been reviewed or configured accordingly.
- **Dependencies:** US-1001, US-1002, US-1003, US-1009, US-1010

**US-1009: Read the community rules and content standards** 📋 Planned

- As a **reader or contributor**, in order to **understand what participation and publishing behaviour is acceptable on Torgny**, I would like to **read clear community rules and content standards**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The rules explain acceptable participation, prohibited conduct, content restrictions, reporting, moderation measures and available review or appeal routes.
  - [ ] **Business:** The rules cover both comments and debates as well as contributor articles and other user-submitted material, while distinguishing the relevant editorial standards.
  - [ ] **User experience:** The rules are publicly accessible in Swedish and English before a person registers or submits content.
  - [ ] **User experience:** Relevant rules are linked contextually from registration, contribution submission, comment and debate flows.
  - [ ] **Technical/product behaviour:** The rules are consistent with the terms of use and moderation workflows; conflicting rules are not published.
  - [ ] **Business:** The rules explain that moderation decisions are made under published standards and do not promise that every disputed statement will be removed.
- **Dependencies:** US-0301, US-0303, US-0306, US-0604, US-0608, US-1001, US-1008

**US-1010: Assess applicable legal and regulatory obligations before launch** 📋 Planned

- As a **Torgny product owner or authorized compliance owner**, in order to **understand which legal obligations apply to the service and its operating model**, I would like to **complete and maintain a documented legal applicability assessment**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The assessment considers the actual service model, operating entity, target markets, user-generated content, public discussion, advertising, subscriptions and use of third-party services.
  - [ ] **Business:** The assessment considers applicable Swedish and EU requirements, including data protection, electronic communications and cookies, consumer and subscription rules, e-commerce information requirements and the Digital Services Act where applicable.
  - [ ] **Business:** The assessment records which requirements apply, which do not apply and the reasoning or legal advice supporting those conclusions.
  - [ ] **Business:** The assessment considers whether Torgny qualifies for any size-based exemptions or modified obligations; no exemption is assumed solely because Torgny is an early-stage or small service.
  - [ ] **Business:** The assessment identifies required roles, contact points, notices, procedures, records and user-facing disclosures.
  - [ ] **Technical/product behaviour:** Requirements are mapped to affected epics and stories, with unresolved legal questions recorded as explicit launch dependencies.
  - [ ] **Business:** The assessment is reviewed by appropriately qualified legal counsel before public launch and when the service, markets or operating entity materially change.
- **Dependencies:** US-1001, US-1002, US-1003, US-1004, US-1005, US-1007, US-1009

**US-1011: Handle personal data incidents and breaches** 📋 Planned

- As an **authorized privacy or security owner**, in order to **respond responsibly when personal data may have been exposed, lost or accessed unlawfully**, I would like to **record, assess and manage personal data incidents**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Staff have a defined route for reporting suspected personal data incidents.
  - [ ] **Technical/product behaviour:** Incidents can be recorded with relevant facts, affected systems and data categories, discovery time, containment actions and responsible personnel.
  - [ ] **Business:** An authorized owner assesses whether the incident constitutes a personal data breach and whether supervisory authority or affected-person notification is required.
  - [ ] **Technical/product behaviour:** The incident record supports documenting the assessment, decision, notifications and remediation.
  - [ ] **Business:** Applicable notification deadlines and escalation requirements are included in the operational procedure.
  - [ ] **Technical/product behaviour:** Incident records are access-controlled and retained according to an approved retention policy.
  - [ ] **Business:** The process is tested before public launch and reviewed after material incidents or changes to the service.
- **Dependencies:** US-1006, US-1010

**US-1012: Appoint and show the ansvarig utgivare (responsible publisher)** 📋 Planned

- As a **Torgny product owner**, in order to **give the magazine constitutional protection and make clear who is legally responsible for what it publishes**, I would like to **hold an utgivningsbevis (publishing certificate) for the site and show who the ansvarig utgivare is**.

- **Epic:** EPIC-10
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** The decision whether to apply for a voluntary utgivningsbevis is recorded with its reasoning and reviewed by legal counsel (US-1010).
  - [ ] **Business:** The appointed publisher is a natural person who is an adult, is resident in Sweden, is not bankrupt or under a förvaltare, and has accepted the assignment in writing.
  - [ ] **Business:** Before applying, it is confirmed with Mediemyndigheten that Torgny's hosting meets the requirement that transmissions originate from Sweden.
  - [ ] **Business:** The application to Mediemyndigheten contains the site name including its domain, the operator, the place the information is provided from, the publisher, a technical description and the required proof.
  - [ ] **Business:** The publisher can decide over everything published under the certificate; nothing is published against the publisher's will.
  - [ ] **User experience:** Once the certificate is granted, the site name, the operator and the publisher are shown together, clearly and easy to find, on every page (for example in the footer), in Swedish and English.
  - [ ] **Technical/product behaviour:** What was published at any given time is documented and kept for at least six months after it is removed from the site.
  - [ ] **Technical/product behaviour:** Parts that others can change without prior moderation, such as comments, are clearly separated from the editorial content.
  - [ ] **Business:** Changes to the registered details are reported to Mediemyndigheten without delay, and renewal is planned before the ten-year validity ends.
  - [ ] The site does not claim to have an utgivningsbevis before it is granted, or after it has expired or been revoked. If the publisher leaves or is no longer eligible, a new one is appointed and reported.
  - [ ] **User experience:** The About page links to the publisher information once it exists. (Moved from US-0110.)
- **Dependencies:** US-0201, US-0301, US-0603, US-1007, US-1010
- **Background:** [Ansvarig utgivare and utgivningsbevis](../legal/ansvarig-utgivare.md) (findings checked 2026-12-15; general information, not legal advice).

**US-1013: Write to Torgny with a contact form** 🚀 Deployed

- As a **visitor**, in order to **reach Torgny without opening an e-mail program**, I would like to **write and send my message in a form on the site**.

- **Epic:** EPIC-10
- **Status:** Deployed 2026-12-30
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** The contact section on the About page has a form with name, e-mail address, what it is about, and a message, in Swedish and English. No account is needed.
  - [x] **User experience:** "What it is about" offers the reasons from US-1007 that go by e-mail today. Article ideas still lead to the invitation to write (US-0213).
  - [x] **User experience:** The visitor sees whether the message was sent. If it was not, the text stays in the form and the e-mail address is shown as another way.
  - [ ] **User experience:** The form works with keyboard and screen reader, and every error is explained at its field. (Keyboard and errors are tested; a screen reader has not been tried.)
  - [x] **User experience:** The company's details and the e-mail address remain on the page. The form links to the privacy policy, and does not promise source protection or anonymity.
  - [x] **Technical/product behaviour:** The message is saved in Supabase first, and then sent with Resend to torgny-magasin@auctum.se. The subject says what it is about, and a reply goes to the visitor.
  - [x] **Technical/product behaviour:** If the e-mail cannot be sent, the message is still saved, the failure is recorded, and someone at Torgny finds out.
  - [x] **Technical/product behaviour:** Only the server can save and read messages; the public key gives no access to them. The Resend key is a secret on the server, and message contents are not logged.
  - [x] **Technical/product behaviour:** The server checks every field and its length. Automated and repeated messages are stopped without a tracking cookie, so that the form cannot be used to flood the mailbox.
  - [x] **Business:** Before the form goes live, a new version of the privacy policy (US-1002) says that messages are saved in Supabase, that Resend sends them, how long they are kept and on what grounds data may leave the EU.
  - [x] **Business:** Saved messages are deleted automatically when their time is up, and can be found and deleted when a person asks for it (US-1005).
- **Needed before it can go live:** a data processing agreement with Resend. The sending domain inbox.auctum.se and the key are shared with Fulcrum, according to its code and notes; a real message must be tried before the form is called finished.
- **Changes earlier decisions:** Torgny stores no messages today, and US-1007 uses e-mail links. The link for reporting an error under each article (US-0607) stays an e-mail link.
- **Dependencies:** US-0213, US-0607, US-1002, US-1005, US-1006, US-1007

**US-1014: Measure visits with Google Analytics, after consent** 🚧 In progress

- As a **Torgny product owner**, in order to **see how many people read Torgny, how they find it and what they read**, I would like to **measure visits with Google Analytics, but only for visitors who have said yes**.

- **Epic:** EPIC-10
- **Status:** In progress since 2027-01-02.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** The visitor is asked, in Swedish and English, before anything is measured. Yes and no are equally easy to choose, and the choice can be changed later (US-1004).
  - [x] **Technical/product behaviour:** Nothing is loaded from Google, and no analytics cookie is set, before the visitor has said yes. After a no, everything on the site works as before.
  - [x] **Technical/product behaviour:** When a yes is withdrawn, measuring stops and the analytics cookies are deleted.
  - [x] **Technical/product behaviour:** After a yes, each page that is opened is counted once, also when the visitor moves between pages without a reload.
  - [x] **Technical/product behaviour:** The editor tool, the pages where contributors write and the links in invitations and password e-mails are never measured. No names, e-mail addresses, search words or text from forms are sent to Google.
  - [x] **Technical/product behaviour:** What Google Analytics measures automatically (such as scrolling, outbound links, site search and forms) is gone through, and what is not needed is turned off.
  - [x] **Business:** Before it goes live, a new version of the privacy policy (US-1002) and the cookie information (US-1003) say what is measured, why, for how long, and that Google receives the data. Today the policy says that Torgny sets no cookies of its own.
  - [x] **Business:** Google's data processing terms, transfers outside the EU/EEA and how long Google keeps the data are checked and recorded (US-1006, US-1010).
  - [ ] **Technical/product behaviour:** Pages still meet the limits for loading time and layout shift, with and without consent.
- **Prepared 2026-12-31:** the property Torgnymagasin.se exists in Google Analytics, with measurement ID G-DNQFCLXFF2. The site has no Google tag, so nothing is collected.
- **Decided 2027-01-02:** the question, a link in the footer for changing the choice, and a cookie section in the privacy policy are built here. The choice is saved only in the visitor's browser. What is measured is page views, whether an article is read to the end, and clicks on links to other sites. Google keeps the data for 14 months, and its automatic measuring is turned off. The property stays in the account YearWheel. A cookie page of its own (US-1003) and a record of each choice (US-1004) are left for later.
- **Built 2027-01-02, not released:** the question, the link in the footer, the counting after a yes, and version 5 of the privacy policy, which the product owner approved on the same day. Google's real script was tried in a local copy on the same day, with everything it sent stopped.
- **Policy text, decided 2026-12-31:** the privacy policy and cookie information are written after good practice in the EU and Sweden (GDPR, the Swedish Electronic Communications Act, and guidance from IMY, PTS and the EDPB). They are published first and reviewed in late January 2027. The product owner accepts that risk.
- **Dependencies:** US-1002, US-1003, US-1004, US-1006, US-1010

## Outstanding product and legal decisions

- [x] Which legal entity will operate Torgny and act as data controller? Auctum Solutions AB, decided 2026-12-29 (US-1002).
- [ ] Which countries will be targeted at initial launch, and will access be offered outside Sweden and the EU/EEA?
- [ ] Will Torgny permit users under 18, and if so, what age-related terms, privacy safeguards and consent rules apply?
- [ ] Which analytics, advertising, embedded media, payment and newsletter providers are planned? The cookie inventory and privacy policy depend on the actual services selected.
- [ ] Will Torgny use personalized advertising or analytics that require optional consent?
- [ ] Which subscription and consumer terms must be presented before purchase, and what cancellation and withdrawal rules apply?
- [ ] What is the legal applicability of the Digital Services Act to Torgny's specific service model and size?
- [ ] Which language version of each legal document will be authoritative if the Swedish and English versions differ?
- [ ] Who is responsible for approving policy text and changes, and who will provide legal review?
- [x] US-1007: Which contact addresses will be used, and who answers them? One address, torgny-magasin@auctum.se, read by the person at Auctum Solutions AB who is responsible for Torgny, decided 2026-12-29.
- [ ] US-1012: Will Torgny apply for an utgivningsbevis, and who will be ansvarig utgivare?
- [x] US-1012: Which permanent domain will be registered? torgnymagasin.se, decided 2026-12-18 (US-0001).
- [ ] US-1012: Does the current hosting (site on Netlify, database in Stockholm) meet the requirement that transmissions originate from Sweden?
- [x] US-1013: Does the form replace the e-mail links in the contact section, or stand beside them? It replaces them, and the address stays as text, decided 2026-12-30.
- [x] US-1013: How long are saved messages kept? 12 months, decided 2026-12-30. That is the limit that the privacy policy sets for e-mail that does not lead to a published text.
- [x] US-1013: Are messages read only in the mailbox, or also in the editor tool? Only in the mailbox at first, decided 2026-12-30.
- [x] US-1013: Which address does Resend send from? torgny-magasin@inbox.auctum.se. Fulcrum already sends from inbox.auctum.se with Resend, and Torgny uses the same set-up, decided 2026-12-30.
- [x] US-1014: Which figures does Torgny need, and would a tool without cookies give them without a consent question? Page views, reading to the end and links to other sites, with Google Analytics after consent, decided 2027-01-02.

## Scope boundaries

- EPIC-10 owns public legal and privacy information, consent records, privacy rights workflows and cross-service legal compliance.
- EPIC-04 owns account-level privacy and communication preferences. It should link to and use the policy and consent capabilities defined here rather than duplicate them.
- EPIC-08 owns subscription-specific commercial terms, payment, renewal, cancellation and entitlements. Those terms must be consistent with the general terms in this epic.
- EPIC-09 owns advertising and sponsorship functionality. Its actual vendors, tracking and targeting behaviour must be reflected in the cookie and privacy information here.
- EPIC-03 and EPIC-06 own community participation and moderation behaviour. The public community rules in this epic must accurately describe those workflows.
