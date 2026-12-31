# How Decisions Work (U3)

An editor makes a submitted text ready and publishes it, returns it or declines it. The contributor can take it back until then. Their profile becomes public together with their first text. It implements US3.2, US4.2, US4.3, US4.4, US5.1 and US5.2 and the rest of US4.1 except its pictures in `stories.md`, and builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

What is stored is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`.

## What U3 Does Not Do

| Not here | Built in |
|---|---|
| Pictures in submitted texts, and deleting a draft | U4 |
| E-mails about decisions | U5 |
| Taking down, cancelling a time, archiving and deleting a contributor's text. They are refused with a message until then (BR2.10) | U5 |
| Freeing a profile when an access is removed | U6 |

Nothing is released before all six parts are ready, so nobody meets what is missing.

## Workflows

### W1: Edit a submitted text (US4.1, US4.2)

1. The editor opens a text from Inkommet. The page is today's page for an article, with the contributor, the time, the suggestions and earlier decisions above it.
2. The editor changes what they want and saves. The name and the label are shown but cannot be changed (BR2.1).
3. The contributor sees nothing of this yet.

### W2: Publish or set a time (US4.2)

1. "Publicera nu" and "Välj tid" are today's, with today's checks. If the contributor has no profile, the check says so and links to it (BR2.6).
2. The database locks the article, the text and the contributor, and looks at the state and the revision again (BR1.3, BR2.3).
3. In the same step the article gets its time of publication, the text is accepted, the contributor gets the published version, a record is added, and the profile gets its time (BR2.7, BR4.3).
4. The page becomes the ordinary page for the article, and the text is gone from Inkommet.

**A new time** is recorded, and the profile follows (BR2.8). **Changes that are published later** go to the contributor's copy, with no new decision (BR2.9).

### W3: Return or decline (US4.3, US4.4)

1. If there are unsaved changes, the page first asks the editor to save or drop them.
2. A dialog asks for a comment. It says that saved changes go along. For declining it also says that it cannot be undone, and that the text is deleted after 12 months.
3. The database checks the comment, the state and the revision (BR2.2, BR2.3).
4. The editors' version is copied to the contributor, the article is closed, and a record is added (BR1.2, BR2.4, BR2.5).
5. The editor comes back to Inkommet, with a message.

If the dialog is closed, the comment is still there when it is opened again.

### W4: Take back (US3.2)

1. The contributor presses "Ta tillbaka" on a waiting text. No question is asked, since nothing is lost.
2. If the text still waits, it becomes a draft with the editors' saved changes (BR3.5).
3. If an editor has decided, the page shows the decision and the text in its new state.

### W5: Somebody was first (AC3.2.4, AC4.2.5)

1. An editor saves or decides about a text that is no longer theirs.
2. The database changes nothing and says what was done, by whom and when.
3. The page says "Ditt beslut gäller inte". What the editor had not saved can be copied. There is a link back to Inkommet.

If the text has been submitted again meanwhile, the editor's revision is old, and today's conflict message is shown.

### W6: A returned text (US4.3)

1. The contributor sees "Returnerad" in the list and opens the text. The comment is first, then the form.
2. If an editor had changed the text, the page says so. It does not say what was changed.
3. The contributor changes and saves as usual. The text stays returned.
4. Submitting puts it into the same article (BR1.5), last in the queue (BR1.6).

### W7: What has left the list (AC4.1.4)

1. "Inte längre här" in Inkommet lists returned, taken back and declined texts, 20 at a time.
2. "Visa besluten" shows who, when, what and the comments. The text itself cannot be opened.

### W8: A profile for a contributor (US5.2)

1. **When inviting,** the editor chooses: write the profile later, choose a free one, or write a new one. The invitation is sent first. The profile is saved or connected after that. If only that fails, the person is invited, and the message says that the profile remains to be done.
2. **Later,** "Ändra profil" in the list of contributors does the same for a person without a profile. For a person with one it opens the form.
3. A new profile is hidden, and connected in the same step (BR4.2).
4. A free profile is one that nobody has and that is not Torgny's own (BR4.4). Its earlier articles, its address and that it is visible stay as they are.
5. The contributor's texts that wait get the byline (BR4.5).

### W9: What readers see (US5.1)

A published text is an article like any other, with name, link to the profile and label (BR5.1). A hidden profile is nowhere: its address answers as one that does not exist (BR4.1).

## States

### Who holds the text

| State of the text | Held by | The contributor can | Editors can |
|---|---|---|---|
| Draft, never submitted | Contributor. There is no article | Save, submit | Nothing. They don't know of it |
| Waiting | Editors | Read, take back | Save, publish, set a time, return, decline |
| Returned | Contributor | Save, submit | See the decisions |
| Draft, taken back | Contributor | Save, submit | See the decisions |
| Declined | Nobody can change it | Read it and the comment | See the decisions |
| Accepted, with a time or public | Editors | Read | Save, publish changes, change the time |

```mermaid
stateDiagram-v2
  state "Draft" as D
  state "Waiting" as W
  state "Returned" as R
  state "Declined" as X
  state "Accepted" as A
  [*] --> D
  D --> W : submits
  W --> D : takes back
  W --> R : editor returns
  R --> W : submits again
  W --> X : editor declines
  W --> A : editor publishes or sets a time
```

In text: a draft is submitted and waits. From there the contributor can take it back, or an editor returns, declines or accepts it. A returned text can be submitted again. Nothing leads from declined. What leads from accepted is built in U5.

The contributor sees "Schemalagd" for an accepted text whose time has not come, and "Publicerad" after that.

### When a profile is visible

| Situation | visible_from |
|---|---|
| New profile for a contributor | Empty |
| A first text is published | Now |
| A first text gets a time | That time |
| A second text gets an earlier time | The earlier time |
| The time is changed before it has come | The earliest time that is left |
| The time has passed | Never changed again |

## How It Is Connected

```mermaid
erDiagram
  CONTRIBUTOR ||--o| PROFILE : "is shown as"
  CONTRIBUTOR ||--o{ CONTRIBUTOR_TEXT : writes
  CONTRIBUTOR_TEXT ||--o| ARTICLE : "is submitted as"
  CONTRIBUTOR_TEXT ||--o{ REVIEW_RECORD : "has a story in"
  PROFILE ||--o{ ARTICLE : "is the byline of"
```

In text: a contributor has at most one profile and any number of texts. A text has at most one article, with the same id, and any number of records. The byline of an article is a profile.

## Rules in Short

| Group | About |
|---|---|
| BR1 | Who holds a text, what is copied, and that the first of two people counts |
| BR2 | The decision: comment, checks, accepting, later changes |
| BR3 | Records, the two lists, and taking back |
| BR4 | When a profile is visible, and whose it is |
| BR5 | What readers see, and a corrected e-mail |

## Findings That U3 Settles

| From | Finding | How |
|---|---|---|
| Domain Design R-03 | One profile, several texts | BR4.3 takes the earliest time. BR4.6 stops hidden profiles on other articles |
| Domain Design R-04 | A text submitted before there is a profile | BR4.5 |
| Domain Design R-07 | "Accepted" and "once public" | `accepted_at` is stored. Public is worked out from the time |
| Contract Design R-03 | No call makes a hidden profile | A new call saves a profile for a contributor, hidden and connected (BR4.2) |
| Contract Design R-04 | A closed article had no data to show | The records come with headline, contributor and state (BR3.3). The page for a text that was taken down is built in U5 |
| Contract Design R-06 | Taking back has no revision, and `terms_required` | BR3.5: taking back needs neither |
| Contract Design R-08 | Which event a published change is | None. The copy is updated, and no e-mail will be sent (BR2.9) |
| Getting in, code review | The e-mail named a link that does not work for the person | BR5.3 |
| Getting in, code review | An account with an unconfirmed address | BR5.3: the person is told to write to Torgny. The editor is not told, since that would say that an account exists |
| Getting in, code review | A merge before the terms are approved blocks later releases | The code plan adds a warning to the instructions. Nothing is merged before the terms are approved |

## Changes to the Contracts

- `contributor_text` and `contributor_texts` also give the newest record, so that the list can say what happened last.
- `editorial_records` answers with headline, contributor's name, state and the records.
- `editorial_return` and `editorial_decline` answer `comment_missing` also for a comment that is too long. The page counts the characters before that.
- `editorial_connect_profile` has one more outcome, `has_texts` (BR4.4).
- A new function for editors saves a new profile for a contributor. "Lägg till skribent" keeps today's.
- Taking down, archiving and deleting answer `not_yet` for a contributor's article until U5.

## Assumptions & Open Questions

- [assumption] An editor can use a contributor's visible profile for an ordinary article, as today. It then has the label that the editor chooses.
- [assumption] A contributor's profile cannot be exchanged for another once a text has been accepted. Readers would otherwise see a published text change its writer.
- [assumption] Any editor can decide, also the one who invited the contributor.
- How long things may take, and how many people work at once, is settled in the next step, NFR Requirements.
