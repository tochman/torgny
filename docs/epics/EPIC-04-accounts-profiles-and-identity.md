# EPIC-04: Accounts, profiles and identity

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Registration, authentication, user identity, profiles and preferences. Public profile information must remain distinct from private account information.

**Stories:** US-0401, US-0402, US-0403, US-0404, US-0405, US-0406, US-0407, US-0408

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0401: Create an account** 🚧 In progress

- As a **reader**, in order to **ensure that I can participate, follow contributors and manage my preferences**, I would like to **create a Torgny account**.

- **Epic:** EPIC-04
- **Status:** In progress since 2026-12-15. Live: sign-in and sign-out for editors. Built with US-0201 and not yet released (PR #44): accounts for invited contributors, who choose a password from a link by e-mail and can get a new link if they forget it. Missing: accounts for readers, open registration and verification.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** Registration explains the information required and the account's purpose.
  - [ ] **User experience:** The user can sign in and sign out.
  - [ ] **Technical/product behaviour:** Account credentials and sessions are handled securely.
  - [x] **Business:** Public reading should not require registration unless a specific feature or access rule justifies it.
  - [ ] **Technical/product behaviour:** Account recovery is supported through an appropriate verified process.
  - [ ] An account is not treated as verified until the required verification step is completed. Repeated or expired verification attempts produce a clear recovery path without exposing whether another user's private account exists.
- **Dependencies:** TBD

**US-0402: Manage my profile** 📋 Planned

- As a **registered user**, in order to **ensure that my public identity reflects how I want to participate**, I would like to **manage my profile**.

- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The user can edit permitted profile fields.
  - [ ] **User experience:** The user can preview public profile information.
  - [ ] **Business:** Public and private information are clearly distinguished.
  - [ ] **Technical/product behaviour:** Private account details are not exposed through public profile pages or public APIs.
  - [ ] A profile preview reflects only fields marked public. Clearing an optional public field removes it from the public profile without deleting unrelated account information.
  - [ ] **User experience:** The user can change language preference in account settings, and it is applied consistently after sign-in. (Moved from US-0403.)
- **Dependencies:** TBD

**US-0403: Use a preferred language** 🚀 Deployed

- As a **user**, in order to **ensure that Torgny is comfortable to use**, I would like to **choose Swedish or English as my preferred interface language**.

- **Epic:** EPIC-04
- **Status:** Deployed 2026-12-15: the Swedish/English switch changes the interface and is remembered on the device.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** The user can change language preference through the interface.
  - [x] **Technical/product behaviour:** The preference is applied consistently to navigation, interface labels and system messages.
  - [x] **Technical/product behaviour:** User-generated content retains its own language and is not altered by the interface preference.
  - [x] **Business:** Language preference does not prevent access to either language's content.
  - [x] The selected interface language is applied consistently after navigation. Content language and interface language remain separate values.
- **Moved:** language preference in account settings, and applying it after sign-in, to US-0402.
- **Dependencies:** TBD

**US-0404: Use a public name or approved pseudonym** 📋 Planned

- As a **contributor or debate participant**, in order to **ensure that I can choose how I am identified publicly**, I would like to **use a public name or an approved pseudonym**.

- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Torgny defines clear rules for pseudonyms and account accountability.
  - [ ] **User experience:** The public identity is shown consistently on articles, comments and profiles.
  - [ ] **Technical/product behaviour:** Private account identity remains separate from the public display name.
  - [ ] **Business:** Torgny may require additional verification or restrict pseudonymous participation for specific reasons, subject to published policy.
  - [ ] The same public identity is used consistently across the user's profile, contributions and comments. A change to public identity does not expose the private identity or break historical attribution.
- **Dependencies:** TBD

**US-0405: Manage notification preferences** 📋 Planned

- As a **user**, in order to **ensure that I receive relevant updates without unwanted messages**, I would like to **control notifications**.

- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **User experience:** The user can manage available notification categories and delivery preferences.
  - [ ] **Technical/product behaviour:** Disabled notification categories are not sent, except essential service or security notices.
  - [ ] **Technical/product behaviour:** Notifications use the user's preferred interface language where translations exist.
  - [ ] A disabled optional category does not generate its corresponding notification. Essential account-security and service notices are clearly distinguished from optional engagement or marketing messages.
- **Dependencies:** TBD

**US-0406: Close or delete my account** 📋 Planned

- As a **registered user**, in order to **stop using Torgny and exercise control over my account**, I would like to **request account closure or deletion**.
- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The user can find and initiate the account-closure or deletion process from an authenticated account context.
  - [ ] The consequences for profile information, contributions, comments, subscriptions and retained records are explained before confirmation.
  - [ ] The user must explicitly confirm an irreversible deletion request.
  - [ ] The system communicates whether the request is pending, completed or cannot be completed and why.
  - [ ] Content that remains published after account closure follows a documented attribution and pseudonymization policy rather than exposing deleted private account data.
  - [ ] Any legally or operationally required retention is explained and limited to the applicable purpose.
- **Dependencies:** US-0401, US-0402, US-0205, US-0301, US-0804

**US-0407: Manage privacy and communication choices** 📋 Planned

- As a **user**, in order to **understand and control how Torgny uses my information**, I would like to **review and change available privacy and communication preferences**.
- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The user can review the privacy and communication choices that apply to their account.
  - [ ] The account experience links to the current privacy policy and explains how to submit a personal data rights request.
  - [ ] Account communication preferences are kept distinct from cookie consent; accepting one does not imply consent to the other.
  - [ ] Optional communications, such as marketing newsletters, are distinguishable from essential service and security messages.
  - [ ] The user can change optional communication preferences without losing access to unrelated account functions.
  - [ ] The system records the current choice and the relevant change history where required.
  - [ ] The interface does not imply that consent is required where another lawful basis applies; legal basis and exact consent wording remain subject to policy and legal review.
- **Dependencies:** US-0401, US-0405, US-0805, US-1002, US-1004, US-1005

**US-0408: Review account security and active sessions** 📋 Planned

- As a **registered user**, in order to **protect my account**, I would like to **review relevant security activity and manage active sessions**.
- **Epic:** EPIC-04
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] The user can review the active sessions or devices made available by the account security experience.
  - [ ] The user can end an active session other than the current session where supported.
  - [ ] Important account-security events are communicated through an appropriate channel.
  - [ ] The user is guided through a verified recovery process if access is lost.
  - [ ] Security information shown to the user does not expose authentication secrets or another user's data.
  - [ ] A completed session-revocation action takes effect and is not reported as successful before confirmation.
- **Dependencies:** US-0401


## Decisions

Made 2026-12-15, with the editor tool:

- Only editors have accounts. Reading requires no account, and the public site has no link to the sign-in page.
- Editors sign in with e-mail and password at `/redaktion`. Two-step sign-in is not included.
- An administrator creates accounts and resets passwords in Supabase. Public sign-up is closed.
- A failed sign-in gives the same message whether the address or the password is wrong.
- The e-mail address, name and sign-in data are all that is stored about an editor. Readers never see them.

## Outstanding product decisions

  - [ ] Which account verification methods are required at launch?
  - [ ] What public attribution remains on contributions and comments after account deletion?
  - [ ] Which privacy choices require explicit consent, and which are handled through other lawful bases?
  - [ ] Which account-security events should trigger notifications?
  - [ ] What are editors told about the data stored about them? There is no privacy policy yet (US-1002). To be settled before anyone outside the founding team gets an account.
