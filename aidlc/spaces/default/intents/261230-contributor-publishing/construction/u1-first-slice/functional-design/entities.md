# What Is Stored: First Slice (U1)

The things that the first slice stores, and what must always be true about them. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "Unit" is one of the six parts of the work, U1 to U6.

```yaml
entities:
  - name: Contributor
    description: A person who has been invited to write. Everything about access starts here.
    attributes:
      - { name: id, type: uuid, required: true, unique: true, note: chosen by the page that invites }
      - { name: name, type: text, required: true, min: 1, max: 200, note: one line }
      - { name: email, type: text, required: true, unique: true, max: 254, note: trimmed and in lower case }
      - { name: message_language, type: enum, allowed: [sv, en], required: true }
      - { name: account_id, type: uuid, required: false, unique: true, references: the sign-in account }
      - { name: account_made_for_torgny, type: boolean, required: true, default: false }
      - { name: invited_by, type: uuid, required: true, references: Editor }
      - { name: invited_at, type: time, required: true }
      - { name: last_sent_at, type: time, required: false, note: when an e-mail was last taken by the mail service }
      - { name: accepted_at, type: time, required: false }
      - { name: removed_at, type: time, required: false, note: checked from U1, set by a button from U6 }
    constraints:
      - account_made_for_torgny is true only when account_id is set
      - accepted_at is set only when account_id is set
    relationships:
      - { to: AccessLink, cardinality: one-to-many }
      - { to: ContributorText, cardinality: one-to-many }
  - name: AccessLink
    description: A link that lets somebody choose a password. The code itself is never stored.
    attributes:
      - { name: fingerprint, type: text, required: true, unique: true, note: SHA-256 of the code }
      - { name: purpose, type: enum, allowed: [invitation, password], required: true, note: password is used from U2 }
      - { name: contributor_id, type: uuid, required: true for invitation, references: Contributor }
      - { name: made_at, type: time, required: true }
      - { name: valid_until, type: time, required: true, note: 7 days after made_at for an invitation }
      - { name: reserved_until, type: time, required: false, note: while somebody is choosing a password with it }
      - { name: used_at, type: time, required: false }
      - { name: stopped_at, type: time, required: false, note: replaced by a newer link, or access removed }
    constraints:
      - a contributor has at most one invitation that is neither used nor stopped
    relationships:
      - { to: Contributor, cardinality: many-to-one }
  - name: CodeMailCount
    description: One row for each attempt to send an e-mail with a code, for the limit. No address and no code.
    attributes:
      - { name: at, type: time, required: true }
    constraints:
      - rows older than 24 hours are not counted, and are removed when a new one is added
  - name: ContributorText
    description: The contributor's own copy of a text. Editors have no way to read it.
    attributes:
      - { name: id, type: uuid, required: true, unique: true, note: chosen by the page }
      - { name: contributor_id, type: uuid, required: true, references: Contributor }
      - { name: language, type: enum, allowed: [sv, en], required: false }
      - { name: headline, type: text, required: false, max: 300, note: one line }
      - { name: standfirst, type: text, required: false, max: 2000, note: one line }
      - { name: body, type: text, required: true, default: empty, max: 200000 }
      - { name: suggested_format, type: enum, allowed: [analysis, column, explainer, interview], required: false }
      - { name: suggested_section, type: enum, allowed: [politik, eu, analys, debatt, ideer], required: false }
      - { name: lead_image_url, type: text, required: false, note: always empty until U4 }
      - { name: lead_image_alt, type: text, required: false, note: always empty until U4 }
      - { name: lead_image_credit, type: text, required: false, note: always empty until U4 }
      - { name: state, type: enum, allowed: [draft, waiting, returned, declined, accepted], required: true, default: draft, note: U1 uses draft and waiting }
      - { name: revision, type: integer, required: true, default: 1, min: 1, note: up by one with every change of content }
      - { name: created_at, type: time, required: true }
      - { name: saved_at, type: time, required: true }
    relationships:
      - { to: Contributor, cardinality: many-to-one }
      - { to: Article, cardinality: one-to-zero-or-one, note: the same id }
      - { to: ReviewRecord, cardinality: one-to-many }
  - name: ReviewRecord
    description: What has happened to a text. Rows are only added.
    attributes:
      - { name: id, type: integer, required: true, unique: true }
      - { name: text_id, type: uuid, required: true, references: ContributorText }
      - { name: kind, type: enum, allowed: [submitted], required: true, note: more kinds from U3 }
      - { name: actor, type: uuid, required: true, note: the contributor or the editor }
      - { name: at, type: time, required: true }
      - { name: revision, type: integer, required: true, note: the version of the text it was about }
  - name: Article
    description: Today's working version for editors, with two new marks. U1 adds no other change to it.
    attributes:
      - { name: from_contributor, type: uuid, required: false, references: Contributor, note: empty for all of today's articles }
      - { name: held_by, type: enum, allowed: [editors, contributor], required: true, default: editors }
    constraints:
      - held_by is editors when from_contributor is empty
      - from_contributor never changes once it is set
      - an article with from_contributor has the label for contributors
```

## In Words

- **Contributor** is a person with access or an invitation. The state is worked out: invited until `accepted_at` is set, then active, and removed when `removed_at` is set.
- **AccessLink** holds only a fingerprint, so somebody who reads the database cannot use a link.
- **ContributorText** is the contributor's own copy, and **Article** is the editors'. They share an id. This keeps drafts out of every function that editors use today.
- **ReviewRecord** starts here with submissions, since the list of what waits needs the time.
- The published states and "once public" are not stored. U3 works them out from the article.
