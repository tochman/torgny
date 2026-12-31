# What Is Stored: Leaving and Personal Data (U6)

What this part adds to what the first five parts store, and when each thing is deleted. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. What the earlier parts store still applies.

```yaml
entities:
  - name: Contributor
    description: As in the earlier parts. New is that the personal data can be erased while the row remains.
    attributes:
      - { name: name, type: text, required: until erased_at is set }
      - { name: email, type: text, required: until erased_at is set, unique: true }
      - { name: message_language, type: enum, allowed: [sv, en], required: until erased_at is set }
      - { name: removed_at, type: time, required: false, note: as before. Now set and emptied by editors }
      - { name: erased_at, type: time, required: false, note: when the personal data was deleted. New }
      - { name: account_id, type: uuid, required: false, note: "after erased_at only while the account waits to be deleted or is uncertain" }
    constraints:
      - IF erased_at is set THEN name, email and message_language are empty, and removed_at is set
      - an erased contributor never gets access again. The same person can be invited as a new contributor
    relationships:
      - { to: Profile, cardinality: one-to-zero-or-one }
      - { to: ContributorText, cardinality: one-to-many }
      - { to: TermsAcceptance, cardinality: one-to-many }
      - { to: AccessLink, cardinality: one-to-many }
  - name: ReviewRecord
    description: As in the earlier parts, with one more kind.
    attributes:
      - { name: kind, type: enum, allowed: [submitted, taken_back, returned, declined, accepted, time_changed, taken_down, time_cancelled, access_removed], required: true, note: "access_removed is a waiting text that came back because an editor removed the access. The actor is the editor" }
    relationships:
      - { to: ContributorText, cardinality: many-to-one }
  - name: Article
    description: As in the earlier parts. contributor_state gets one more value.
    attributes:
      - { name: contributor_state, type: enum, allowed: [waiting, returned, declined, unchanged, working, left], required: false, note: "worked out and never stored. left is a text that a person without access holds, until it becomes the editors'" }
      - { name: editors_from, type: date, required: for left, note: "worked out: 30 days after removed_at" }
    relationships:
      - { to: ContributorText, cardinality: one-to-one }
  - name: Profile
    description: As in decisions.
    attributes:
      - { name: updated_at, type: time, required: true, note: "as today. Also set when the profile becomes free, so that its 12 months begin then" }
    relationships:
      - { to: Contributor, cardinality: one-to-zero-or-one }
  - name: CleaningRun
    description: One night's deletion of texts, people and accounts. New.
    attributes:
      - { name: id, type: id, required: true, unique: true }
      - { name: step, type: enum, allowed: [texts, people, accounts], required: true }
      - { name: began_at, type: time, required: true }
      - { name: succeeded_at, type: time, required: false, note: empty when something in the step failed }
      - { name: deleted, type: integer, required: false, min: 0, note: how many. No ids }
    constraints:
      - rows are deleted after 90 days
```

## How It Fits Together

```mermaid
erDiagram
  CONTRIBUTOR ||--o{ CONTRIBUTOR_TEXT : "writes"
  CONTRIBUTOR ||--o| PROFILE : "is shown to readers as"
  CONTRIBUTOR ||--o{ TERMS_ACCEPTANCE : "has accepted"
  CONTRIBUTOR ||--o{ ACCESS_LINK : "gets in with"
  CONTRIBUTOR_TEXT ||--o| ARTICLE : "is submitted as"
  CONTRIBUTOR_TEXT ||--o{ REVIEW_RECORD : "has a story in"
```

In text: a contributor has at most one profile, and any number of texts, accepted versions of the terms and links. A text has at most one article and any number of records.

## How Long Each Thing Is Kept

This table is what the privacy policy says (BR5.2) and what the tests compare it with.

| What | Kept until | Rule |
|---|---|---|
| Draft, returned text | The contributor deletes it, or 30 days after the access was removed | BR3.2 |
| Declined text that has never been public | 12 months after the decision, or 30 days after the access was removed, if that is earlier | BR3.1, BR3.2 |
| Accepted text, and one that has once been public | An administrator deletes it | BR3.3, BR4.1 |
| Changes that were not submitted, in such a text | 30 days after the access was removed | BR3.4 |
| Pictures | Within two nights after the text, or after nothing uses them | Pictures, BR6.5 |
| Name, e-mail address, language for messages | 12 months after the access was removed | BR3.5 |
| Submissions, decisions and comments | With the text, or 12 months after the access was removed | BR3.5 |
| An invitation that never led to accepted terms | 12 months after it was last sent | BR3.6 |
| A link for getting in | 30 days after it stopped being valid. The newest invitation stays as long as the person | BR3.9 |
| An e-mail about a text | Its personal data until it is sent or given up, at most three days. The row 30 days more | After the decision, BR2.7, BR2.8 |
| Which terms were accepted, and when | Not deleted. After 12 months there is no name with it | BR3.5 |
| A profile that has been public | An editor removes it | FR11.4 |
| A profile that has never been public | With the person, or 12 months after it became free | BR3.7 |
| The account | With the person, if Torgny made it and nobody else uses it | BR3.8 |

## In Words

- **What remains of a person after 12 months** is a row with an id and dates. The published texts and the accepted terms point to it. IF nothing points to it THEN the row goes too.
- **No date for deletion is stored.** It is worked out from when the access was removed, when the text was declined or when the invitation was sent. Giving the access back therefore stops everything at once.
- **The version that the contributor submitted is not kept** when an editor has published another. That was an open question in the requirements. The contributor's copy becomes the accepted version, as decisions built it, and the record has only the headline.
- **`left`** is needed because the page for editors would otherwise say that a person who cannot get in is working on the text.
