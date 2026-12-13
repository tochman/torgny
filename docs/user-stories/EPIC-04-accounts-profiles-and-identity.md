# EPIC-04 — Accounts, profiles and identity

**Status: Working draft**

## US-04-001 — Create an account

**As a** reader, **I want** to create a Torgny account, **so that** I can participate, follow contributors and manage my preferences.

Acceptance criteria:

- **User experience:** Registration explains the information required and the account's purpose.
- **User experience:** The user can sign in and sign out.
- **Technical/product behaviour:** Account credentials and sessions are handled securely.
- **Business:** Public reading should not require registration unless a specific feature or access rule justifies it.
- **Technical/product behaviour:** Account recovery is supported through an appropriate verified process.

## US-04-002 — Manage my profile

**As a** registered user, **I want** to manage my profile, **so that** my public identity reflects how I want to participate.

Acceptance criteria:

- **User experience:** The user can edit permitted profile fields.
- **User experience:** The user can preview public profile information.
- **Business:** Public and private information are clearly distinguished.
- **Technical/product behaviour:** Private account details are not exposed through public profile pages or public APIs.

## US-04-003 — Use a preferred language

**As a** user, **I want** to choose Swedish or English as my preferred interface language, **so that** Torgny is comfortable to use.

Acceptance criteria:

- **User experience:** The user can change language preference in account settings and through the interface.
- **Technical/product behaviour:** The preference is applied consistently to navigation, interface labels and system messages.
- **Technical/product behaviour:** User-generated content retains its own language and is not altered by the interface preference.
- **Business:** Language preference does not prevent access to either language's content.

## US-04-004 — Use a public name or approved pseudonym

**As a** contributor or debate participant, **I want** to use a public name or an approved pseudonym, **so that** I can choose how I am identified publicly.

Acceptance criteria:

- **Business:** Torgny defines clear rules for pseudonyms and account accountability.
- **User experience:** The public identity is shown consistently on articles, comments and profiles.
- **Technical/product behaviour:** Private account identity remains separate from the public display name.
- **Business:** Torgny may require additional verification or restrict pseudonymous participation for specific reasons, subject to published policy.

## US-04-005 — Manage notification preferences

**As a** user, **I want** to control notifications, **so that** I receive relevant updates without unwanted messages.

Acceptance criteria:

- **User experience:** The user can manage available notification categories and delivery preferences.
- **Technical/product behaviour:** Disabled notification categories are not sent, except essential service or security notices.
- **Technical/product behaviour:** Notifications use the user's preferred interface language where translations exist.
