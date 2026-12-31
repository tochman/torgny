# What Is Stored: Getting In (U2)

What this part adds to what the first slice stores. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "First slice" is U1, and its `entities.md` still applies.

```yaml
entities:
  - name: TermsVersion
    description: One row for each version of the terms. The words are in the page, not here.
    attributes:
      - { name: version, type: date, required: true, unique: true, note: the day it applies from }
      - { name: must_be_accepted, type: boolean, required: true }
    constraints:
      - the first version must be accepted
      - rows are added by a change of the database, never by the tool
    relationships:
      - { to: TermsAcceptance, cardinality: one-to-many }
  - name: TermsAcceptance
    description: Which version a contributor has accepted, and when. Rows are only added.
    attributes:
      - { name: contributor_id, type: uuid, required: true, references: Contributor }
      - { name: version, type: date, required: true, references: TermsVersion }
      - { name: accepted_at, type: time, required: true }
    constraints:
      - one row for each contributor and version
    relationships:
      - { to: Contributor, cardinality: many-to-one }
      - { to: TermsVersion, cardinality: many-to-one }
  - name: Contributor
    description: As in the first slice. No new fields, but two of them are set at other times.
    attributes:
      - { name: accepted_at, type: time, required: false, note: set when the terms are accepted the first time }
      - { name: account_id, type: uuid, required: false, note: set when a password is chosen, or when somebody with an account accepts the terms }
    constraints:
      - account_made_for_torgny is true only for an account that was made with a link from Torgny
  - name: AccessLink
    description: As in the first slice. Now also for a forgotten password.
    attributes:
      - { name: account_id, type: uuid, required: true for password, references: the sign-in account, note: whose password the link may change }
      - { name: contributor_id, type: uuid, required: false for password, note: empty for an editor }
      - { name: valid_until, type: time, required: true, note: one hour after made_at for a password }
    constraints:
      - an account has at most one link for a password that is neither used nor stopped
      - a link whose account is deleted is deleted with it
  - name: CodeMailCount
    description: As in the first slice, and now also says what the e-mail was for.
    attributes:
      - { name: purpose, type: enum, allowed: [invitation, password], required: true, default: invitation }
```

## In Words

- **TermsVersion** decides who is asked. A small correction of the words gets a row that need not be accepted.
- **TermsAcceptance** is the proof of what each person said yes to. It is kept as long as the contributor's other records (U6 deletes them).
- **An e-mail that asks somebody to sign in** also gets a row in AccessLink, so that "skickad" and "inte skickad" work in the same way for everybody (BR2.4). Its code is in no e-mail, so nobody can use it.
