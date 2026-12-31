# What Is Stored: After the Decision (U5)

What this part adds to what the first four parts store. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "First slice" is U1, "decisions" is U3 and "pictures" is U4. What they store still applies.

```yaml
entities:
  - name: OutgoingMail
    description: An e-mail about a text, waiting to be sent or already dealt with. New in this part.
    attributes:
      - { name: id, type: uuid, required: true, unique: true, note: also the key that lets the mail service refuse a second copy }
      - { name: record_id, type: id, required: while the text exists, unique: true, references: ReviewRecord, note: the event that the e-mail is about }
      - { name: kind, type: enum, allowed: [submitted, returned, declined, published, time_set, time_changed, not_published], required: true }
      - { name: text_id, type: uuid, required: while the text exists, references: ContributorText }
      - { name: language, type: enum, allowed: [sv, en], required: true, note: always sv for submitted }
      - { name: recipient, type: text, required: while it waits }
      - { name: headline, type: text, required: while it waits, max: 300 }
      - { name: contributor_name, type: text, required: while a submitted waits }
      - { name: publish_at, type: time, required: for time_set and time_changed }
      - { name: article_address, type: text, required: for published }
      - { name: created_at, type: time, required: true }
      - { name: tried_at, type: time, required: false, note: when the latest attempt began }
      - { name: sent_at, type: time, required: false }
      - { name: given_up_at, type: time, required: false }
      - { name: failure, type: code, required: false, note: why the latest attempt failed. Only ever a code }
    constraints:
      - it is waiting, sent or given up. sent_at and given_up_at are never both set
      - recipient, headline, contributor_name and article_address are empty as soon as it is sent or given up
      - at most one e-mail waits for each text and recipient
    relationships:
      - { to: ReviewRecord, cardinality: one-to-one }
      - { to: ContributorText, cardinality: many-to-one }
  - name: ContributorText
    description: As in the earlier parts. New is that an accepted text can become a draft again.
    attributes:
      - { name: take_down_unseen, type: boolean, required: true, default: false, note: whether the message about a text that was taken down is still to be shown in the list }
    constraints:
      - taken_down_at is the time of the newest record IF that record is taken_down or time_cancelled. It is worked out and not stored
    relationships:
      - { to: OutgoingMail, cardinality: one-to-many }
  - name: ReviewRecord
    description: As in decisions, with two more kinds.
    attributes:
      - { name: kind, type: enum, allowed: [submitted, taken_back, returned, declined, accepted, time_changed, taken_down, time_cancelled], required: true }
      - { name: publish_at, type: time, required: true for taken_down and time_cancelled too, note: the time of publication that no longer applies }
    relationships:
      - { to: OutgoingMail, cardinality: one-to-zero-or-one }
  - name: Article
    description: As in decisions. held_by gets one more meaning.
    attributes:
      - { name: held_by, type: enum, allowed: [editors, contributor], required: true, note: "editors, while the text is a draft, means that it was taken down and the contributor has not saved a change" }
      - { name: contributor_state, type: enum, allowed: [waiting, returned, declined, unchanged, working], required: false, note: worked out for the list of articles and never stored }
      - { name: first_published_at, type: time, required: false, note: as today. Always filled before a public text is taken down }
    constraints:
      - an article that the contributor holds is never archived
```

## How It Fits Together

```mermaid
erDiagram
  CONTRIBUTOR_TEXT ||--o| ARTICLE : "is submitted as"
  CONTRIBUTOR_TEXT ||--o{ REVIEW_RECORD : "has a story in"
  REVIEW_RECORD ||--o| OUTGOING_MAIL : "is told in"
  CONTRIBUTOR_TEXT ||--o{ OUTGOING_MAIL : "is about"
```

In text: a text has at most one article and any number of records. A record gives at most one e-mail.

## In Words

- **Who has a text that was taken down** follows from two things that are already stored: the text is a draft, and the article says who holds it. No new state is needed.

| Text | Article held by | Meaning | contributor_state |
|---|---|---|---|
| Accepted | Editors | Public, or has a time | None |
| Draft | Editors | Taken down, not changed by the contributor | unchanged, or none if the contributor has no access |
| Draft | Contributor | The contributor is working with it | working |
| Waiting | Editors | Submitted again | waiting |
| Returned | Contributor | Sent back | returned |
| Declined | Contributor | Final | declined |

- **The e-mail holds personal data only while it waits.** Afterwards the row says that something was sent, when and about which text, which is what the daily limit needs. It is deleted after 30 days (BR2.8).
- **Two new kinds of record,** `taken_down` and `time_cancelled`, because the list says different things about them. Both give the same e-mail.
- **The kept version** from each publication stays as today. The last part needs it to give editors the text back as it was last public or accepted.
