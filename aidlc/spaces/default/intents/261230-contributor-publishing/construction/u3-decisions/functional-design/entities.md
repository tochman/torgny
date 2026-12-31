# What Is Stored: Decisions (U3)

What this part adds to what the first two parts store. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "First slice" is U1 and "getting in" is U2. What they store still applies.

```yaml
entities:
  - name: ContributorText
    description: As in the first slice. The contributor's own copy of a text. New is that it can come back from the editors.
    attributes:
      - { name: state, type: enum, allowed: [draft, waiting, returned, declined, accepted], required: true, default: draft, note: the first slice uses only draft and waiting }
      - { name: changed_by_editor, type: boolean, required: true, default: false, note: whether an editor's saved changes came with the text when it last came back }
    constraints:
      - scheduled, published and once public are worked out from the article's time of publication and are never stored
    relationships:
      - { to: Article, cardinality: one-to-zero-or-one, note: the same id, from the first submission }
      - { to: ReviewRecord, cardinality: one-to-many }
  - name: ReviewRecord
    description: What has happened to a text, by whom and when. Rows are only added. In the first slice only submissions.
    attributes:
      - { name: kind, type: enum, allowed: [submitted, taken_back, returned, declined, accepted, time_changed], required: true }
      - { name: actor, type: uuid, required: true, note: the contributor or the editor }
      - { name: at, type: time, required: true }
      - { name: headline, type: text, required: true, note: as it was then, so that a list can show it when the text cannot be opened }
      - { name: comment, type: text, required: true for returned and declined, min: 1, max: 2000 }
      - { name: publish_at, type: time, required: true for accepted and time_changed, note: when the text becomes or became public }
    constraints:
      - only returned and declined have a comment
    relationships:
      - { to: ContributorText, cardinality: many-to-one }
  - name: Article
    description: The editors' version, as today. The marks from the first slice get their full meaning.
    attributes:
      - { name: from_contributor, type: uuid, required: false, references: Contributor, note: never changed after it is set }
      - { name: held_by, type: enum, allowed: [editors, contributor], required: true, note: contributor means closed to editors }
      - { name: accepted_at, type: time, required: false, note: the first time it was published or given a time }
    constraints:
      - an article with from_contributor always has the label for contributors
      - its byline is empty or the profile of that contributor
  - name: Contributor
    description: As in the first slice, with a profile.
    attributes:
      - { name: profile_id, type: uuid, required: false, unique: true, references: Profile }
    relationships:
      - { to: Profile, cardinality: one-to-zero-or-one }
  - name: Profile
    description: The public profile, as today, with a time from which readers can see it.
    attributes:
      - { name: visible_from, type: time, required: false, note: empty means hidden }
    constraints:
      - every profile that exists today is visible
      - a time that has passed is never changed
```

## In Words

- **ContributorText and Article** are two copies with one id. Only the one who holds the text can change it. It is copied when it changes hands, never in between.
- **ReviewRecord** is the story of a text. Editors see all of it. The contributor sees it without the editors' names.
- **The headline in a record** is needed for "Inte längre här": an editor may see that a text existed, but not what the contributor writes in it now.
- **accepted_at** says whether an article belongs in the editors' ordinary list. One that has only been submitted is in Inkommet and nowhere else.
- **The version that was submitted is not kept** once a text is accepted. The contributor then has the accepted version (FR7.10). This answers the open question in the requirements.
- **visible_from** has no job that runs at the time. Readers see the profile when the time has passed, as with an article that has a set time.
