# What Is Stored: Writing and Pictures (U4)

What this part adds to what the first three parts store. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "First slice" is U1, "getting in" is U2 and "decisions" is U3. What they store still applies.

```yaml
entities:
  - name: Picture
    description: A file from a contributor, in a storage that is not open. It is never changed after it is added.
    attributes:
      - { name: text_id, type: uuid, required: true, references: ContributorText, note: the first part of its name }
      - { name: file_name, type: text, required: true, unique: true, note: a random id and .jpg or .webp }
      - { name: type, type: enum, allowed: [image/jpeg, image/webp], required: true }
      - { name: size, type: integer, required: true, max: 5 MB }
      - { name: added_at, type: time, required: true }
    constraints:
      - whose it is follows from the text. It is not stored a second time
      - who may open it is never stored. It is worked out each time (BR2)
    relationships:
      - { to: ContributorText, cardinality: many-to-one }
  - name: ContributorText
    description: As in the first two parts that store it. The fields for the main picture, which have been empty, are now used.
    attributes:
      - { name: lead_image_url, type: text, required: false, note: "/bilder/{text}/{file}, or a picture that an editor added" }
      - { name: lead_image_alt, type: text, required: to submit when there is a main picture }
      - { name: lead_image_credit, type: text, required: false }
      - { name: body, type: text, note: a picture in the text is written as in the editors' articles, with address, description, caption and photographer }
    constraints:
      - "once public, delete on and the address on the site are worked out and never stored in the text"
    relationships:
      - { to: Picture, cardinality: one-to-many }
      - { to: Article, cardinality: one-to-zero-or-one, note: the same id }
  - name: Article
    description: The editors' version, as before. It uses the contributor's pictures by their address. The files are not copied.
    attributes:
      - { name: versions, type: list, note: "the working version, the public version and the kept versions can each use a picture" }
    relationships:
      - { to: Picture, cardinality: one-to-many, note: only pictures whose text has the article's id }
```

## In Words

- **A picture belongs to one text for as long as it exists.** The text's id is in its name. That is why a picture cannot be moved to another text, or be shown with another article.
- **"Used"** means that the picture's address is the main picture, or a picture in the text, of a version. An address in an ordinary link does not count.
- **Description, caption and photographer** belong to the place where the picture is used and not to the file. An editor can change them without touching the contributor's copy.
- **Once public** means that readers have been able to open the text at some time. A text that has had a time set, but never reached it, has not been public.
- **Delete on** is the day 12 months after a text was declined, in Swedish time. It is empty for a text that has once been public.
