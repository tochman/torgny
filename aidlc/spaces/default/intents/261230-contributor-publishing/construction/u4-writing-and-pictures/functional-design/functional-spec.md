# How Writing and Pictures Work (U4)

The contributor adds pictures, sees all their texts, looks at a text as readers will see it, and deletes what they will not finish. A picture opens and closes together with its text. It implements US2.2, US2.3, US2.4 and US2.5, and the pictures in US3.1, US4.1 and US5.4 in `stories.md`, and builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

What is stored is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`.

## What U4 Does Not Do

| Not here | Built in |
|---|---|
| Taking down a text, and the message about it. The rule that then closes the pictures is here (BR2.4) | U5 |
| Deleting declined texts after 12 months, and texts after an access is removed. The day is shown here | U6 |
| Deleting a text that has once been public, by an administrator | U5 |

## Workflows

### W1: Add a picture (US2.3)

1. The contributor chooses a file, as the main picture or with "Bild" above the text.
2. The page checks the type and the size, scales the picture down and draws it again (BR1.1, BR1.2).
3. If the text has never been saved, the page saves it first (BR1.4).
4. The file is sent. The storage asks the database whether this person may add it to this text (BR1.3).
5. The picture is shown at the field. The contributor writes a description and who took it.
6. The address is part of the text when the text is saved. A picture that is never saved in a text is deleted a night later (BR6.5).

If any step fails, the picture that was there before stays, and so does everything that is written.

### W2: Open a picture while the text is not public (US2.3, US4.1)

1. The tool sees an address under `/bilder/` in a text.
2. It fetches the file with the person's sign-in, straight from the storage, and shows it. The address itself is never opened, because it answers only for public pictures.
3. The storage asks the database (BR2.2, BR2.3).
4. While it is fetched, its place is kept. If it fails, the page says so in its place, and the rest of the text is shown.

### W3: Open a picture as a reader (US2.3)

1. The page for readers shows the address `/bilder/{text}/{picture}` like any other picture. So do lists and link previews.
2. The server function asks the database whether the article is public right now and uses the picture (BR2.4).
3. If it does, the picture is sent, and a copy may be saved near the reader for a short time. Otherwise the answer is that it does not exist, and nothing is saved.

A text with a set time needs nothing at that time: the first request after it gets the pictures.

### W4: Submit a text with pictures (US3.1)

1. The page checks the descriptions, and the database checks them again (BR3.1).
2. The database checks that each picture belongs to the text and exists (BR3.2).
3. If something is missing, the draft is saved, and each line in the list of problems leads to its field.
4. The editors' article gets the same addresses. No file is copied (BR3.3).

### W5: An editor works with the pictures (US4.1)

1. The article page shows the main picture and the pictures in the preview (W2).
2. The editor can change the description and photographer, remove a picture, or put in one of Torgny's own, as in every article.
3. A removed picture is still in the submitted version, so the editor can undo and save again.
4. When the text is published, only the pictures in the public version open for readers (BR2.5).
5. If the text goes back, the contributor gets the pictures as the editor saved them.

### W6: Mina texter (US2.2)

1. The list shows every text with headline, language, state, and what happened last and when.
2. A scheduled text says when it is published, and a declined one which day it is deleted.
3. A draft or returned text opens as a form. The others open to read, with their pictures.
4. A published text has a link to the site.

### W7: Preview (US2.4)

1. The contributor presses "Förhandsgranska". Nothing is saved.
2. The page shows the text as it is in the form, with the same part that shows the article to readers.
3. "Tillbaka till texten" shows the form again, with everything as it was, and the focus on the button.

### W8: Delete a text (US2.5)

1. The contributor presses "Radera". A question names the text, and says that its pictures and comments go too.
2. If they say no, or close the question, nothing happens.
3. If they say yes, the database looks at the state, the revision and whether the text has been public (BR6.1).
4. The text, the editors' article and the record are deleted in one step (BR6.2). Nobody can open the pictures after that.
5. The page goes to the list with "Texten är raderad." The files are deleted the following night (BR6.5).

| What can go wrong | What happens |
|---|---|
| The text was changed in another tab | Nothing is deleted. The page says so, and the contributor can load the newer version |
| The text was submitted in another tab | Nothing is deleted. The page shows that it waits |
| No answer | The page asks whether the text is still there (BR6.4) |
| An editor had "Visa besluten" open | The next thing they do says that the text is gone |

A new text that has never been saved has no "Radera". The contributor just leaves the page.

### W9: The nightly cleaning

1. The database lists the files that may be deleted (BR6.5).
2. The storage deletes them. The database cannot delete files itself, so a server function does this part.
3. The run is recorded. If it fails, the next night takes up what remains, and the monitor says so.

## States

U4 adds one way out to the states in the part before: a draft or a returned text that has never been public can be deleted.

```mermaid
stateDiagram-v2
  state "Draft" as D
  state "Waiting" as W
  state "Returned" as R
  state "Declined" as X
  state "Scheduled" as S
  state "Published" as P
  [*] --> D
  D --> W : submits
  W --> D : takes back
  W --> R : editor returns
  R --> W : submits again
  W --> X : editor declines
  W --> S : editor sets a time
  W --> P : editor publishes
  S --> P : the time comes
  D --> [*] : deletes
  R --> [*] : deletes
```

In text: a draft is submitted and waits. It can then be taken back, returned, declined, given a time or published. A scheduled text is published when its time comes. A draft and a returned text can be deleted by the contributor.

### Who can open a picture that the text uses

| State of the text | The contributor | Editors | Readers |
|---|---|---|---|
| Draft or returned | Yes | No | No |
| Waiting | Yes | Yes | No |
| Declined | Yes | No | No |
| Scheduled | Yes | Yes | No |
| Published | Yes | Yes | Yes, if the public version uses it |
| Taken down (U5) | Yes | As long as they hold the text | No |
| Deleted | No | No | No |

A person whose access is removed is refused in every row, but can still open what is public.

## Rules in Short

| Group | About |
|---|---|
| BR1 | Adding a picture |
| BR2 | Who may open a picture |
| BR3 | Pictures in a submitted text |
| BR4 | The list, and texts to read |
| BR5 | The preview |
| BR6 | Deleting texts and files |
| BR7 | Two corrections to the part before |

## Findings That U4 Settles

| From | Finding | How |
|---|---|---|
| Domain Design R-01 | The editors' copy was not deleted | BR6.2 |
| Units Generation R-01 | U4 closes pictures of a text that U5 takes down | BR2.4 looks only at what is public. U5 has to do nothing for the pictures |
| Contract Design R-05 | Nobody could delete the files | W9: the database says which, and a server function deletes them |
| Decisions, code review | The wrong profile could not be exchanged | BR7.2 |
| Decisions, code review | A contributor's headline and introduction could be sent to the AI service | BR7.1 |
| Decisions, code review | Few tests for name, label and language | The code plan adds tests for lists, page and language of a contributor's article (AC5.1.1, AC5.1.2) |

## Changes to the Contracts

- `contributor_text` and `contributor_texts` also give `article_address`, `delete_on` and `once_public`.
- `contributor_submit` has two new reasons at a picture: the description is missing, and the picture cannot be used.
- `contributor_delete` answers `not_found` also when the same person has already deleted the text.
- The storage lets an editor open a picture in the submitted version too, not only in the working one, so that a removal can be undone.
- The check before publication has one new reason: the picture belongs to another text.
- The list of contributors says whether a profile can still be exchanged.

## Assumptions & Open Questions

- [assumption] A picture that an editor adds to a contributor's text is one of Torgny's own, in the open storage, as today. FR5.3 is about the contributor's pictures.
- [assumption] The preview gives the name that readers will see: the one in the profile, or the one in the invitation if there is no profile.
- [assumption] A contributor's published picture can remain in a copy that a reader or a search engine has saved. Torgny cannot call it back.
- How long a copy may be saved near the reader, how many pictures a text can have, and how much one person can upload are settled in the next step, NFR Requirements.
- Whether Netlify's image service can use `/bilder/` for link previews is settled in Infrastructure Design.
