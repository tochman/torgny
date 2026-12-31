# How It Works After the Decision (U5)

Contributors and Torgny's mailbox get e-mails about texts, and a text that is taken down goes back to its writer. It implements US4.5, US5.3 and US5.4 in `stories.md`, except the pictures in US5.4, which were built before. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

What is stored is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`.

## What U5 Does Not Do

| Not here | Built in |
|---|---|
| Closing the pictures of a text that is taken down. They follow what is public | U4, built |
| Removing access, and what then happens to texts. The rule for a text that is taken down afterwards is here (BR3.7) and is tested with prepared data | U6 |
| Deleting permanently without archiving first, and reading a declined text from the list of articles | U6 |
| The date when a text becomes the editors' again after an access was removed | U6 |

## Workflows

### W1: An e-mail about a text (US4.5, US5.3)

1. A text is submitted, or an editor decides something. The change, its record and the e-mail in the queue are saved in one step (BR2.1).
2. The person sees the result at once. Sending starts after that (BR2.2).
3. The sender takes the e-mail, checks the limit and that the person still has access (BR1.5, BR2.6), writes it from fixed words and sends it.
4. When it is sent, the name, the address and the headline are removed from the queue (BR2.7).

| What can go wrong | What happens |
|---|---|
| The mail service says no or does not answer | The e-mail waits and is tried every hour for three days (BR2.3) |
| The answer was lost, but the e-mail was sent | The next attempt has the same key, and the mail service refuses the copy (BR2.4) |
| The limit is reached | The e-mail waits (BR2.6) |
| Something newer happened to the text | The newer e-mail takes its place (BR2.5) |
| It has waited for more than two hours | The monitor raises an alert (BR2.9) |
| Three days have passed | It is given up. The tool shows what was decided |

### W2: Take down or archive a published text (US5.4)

1. The editor presses "Avpublicera" or "Arkivera". The question says that the text becomes the contributor's draft and that they get an e-mail. If there are changes that are not published, it says that they are removed (BR3.4).
2. The database locks the article, the text and the contributor, and looks at the state and the revision (BR4.5).
3. In one step the text leaves the site and becomes a draft as it was last published, with a record and an e-mail (BR3.1).
4. Its pictures close by themselves, because nothing public uses them.
5. The editor sees the same text, now with the label "Hos skribenten, inte ändrad".

### W3: Cancel a time (US5.4)

1. The editor presses "Gör till utkast igen". For a contributor's text a question is asked first.
2. As W2, but the text has never been public (BR3.2). The profile's time is worked out again.
3. If the time came while the question was open, the text has been public. The page says so (BR3.3).

### W4: The contributor goes on (US5.4)

1. An e-mail and a message in "Mina texter" say that the text is not published. The message leads to the text and is gone when it has been opened (BR3.6).
2. The contributor opens the form, with the text as it was last public or accepted.
3. The first saved change closes the text to editors (BR4.3). If it was archived, it leaves the archive (BR4.4).
4. Submitting puts it among those that wait, also if nothing was changed. If it is accepted, it has the same address as before (BR4.6).

A text that has once been public has no "Radera". One whose time was cancelled can be deleted (BR5.2).

### W5: An editor goes on instead (US5.4)

1. The editor opens the text from the list of articles, on the same page as before.
2. As long as the contributor has not saved a change, the editor can save, preview, publish and set a time (BR4.1).
3. What the editor saves reaches the contributor's draft at once (BR4.2).
4. If it is published again, the contributor gets an e-mail, and the draft becomes a published text to read.

### W6: Both at once (US5.4)

| First | Then | What the second person sees |
|---|---|---|
| The contributor saves a change | An editor saves, publishes, archives or restores | "Skribenten arbetar med texten". What was not saved can be copied |
| An editor saves | The contributor saves | Today's conflict message, with the choice between the two versions |
| An editor publishes | The contributor saves or submits | That the text is public again. What was not saved can be copied |
| The contributor submits | An editor saves or publishes | Today's conflict message. The text now waits for a decision |
| An editor takes it down | Another editor does the same | What happened, and by whom. One record and one e-mail |

### W7: A text that the contributor has (US5.4)

1. The list of articles shows it with a label (BR4.7).
2. Clicking it opens a page with the headline, the contributor and the earlier decisions, and why the text cannot be read (BR4.8).
3. When it is submitted again, the label is "Väntar på beslut", and it opens as a submitted text.

### W8: Delete permanently (US5.4)

1. An administrator opens an archived article and presses "Radera permanent", as today. The question also says that the text disappears for the contributor.
2. The article, the contributor's copy, the records and e-mails that wait are deleted in one step (BR5.1).
3. If the contributor had the text open, the next thing they do says that it is gone. What they wrote can be copied.

### W9: Every hour and every night

- **Every hour:** e-mails that wait are tried again, and those older than three days are given up (BR2.3).
- **Every night:** old rows in the queue are deleted (BR2.8), and the cleaning of pictures also takes the files that a deleted text left in Torgny's own storage (BR5.3).

Each can run again without harm.

## States

```mermaid
stateDiagram-v2
  state "Draft, held by the contributor" as D
  state "Waiting" as W
  state "Returned" as R
  state "Declined" as X
  state "Accepted" as A
  state "Taken down, held by the editors" as T
  [*] --> D
  D --> W : submits
  W --> D : takes back
  W --> R : editor returns
  R --> W : submits again
  W --> X : editor declines
  W --> A : editor publishes or sets a time
  A --> T : editor takes down, archives or cancels the time
  T --> A : editor publishes again or sets a time
  T --> D : contributor saves a change
  T --> W : contributor submits unchanged
  T --> [*] : administrator deletes, or the contributor if never public
```

In text: an accepted text can be taken down. From there an editor can publish it again, the contributor can save a change and hold it, or submit it as it is, and an administrator can delete it when it is archived. If it has never been public, the contributor can delete it. The other steps are as before. For the contributor, "taken down" is an ordinary draft.

### E-mails

| What happened | To | Kind |
|---|---|---|
| Submitted, also again | The mailbox | submitted |
| Returned | The contributor | returned |
| Declined | The contributor | declined |
| Published, also again, and now instead of at a set time | The contributor | published |
| Got a time | The contributor | time_set |
| Got another time | The contributor | time_changed |
| Taken down, archived while public, or the time cancelled | The contributor | not_published |
| The time comes | Nobody. The e-mail about the time has said it | |

## Rules in Short

| Group | About |
|---|---|
| BR1 | Who gets which e-mail, and what it says |
| BR2 | The queue: one step with the decision, new attempts, the limit, and what is removed |
| BR3 | Taking down, archiving and cancelling a time |
| BR4 | Who can do what with a text that was taken down |
| BR5 | Deleting, and the words before declining |

## Findings That U5 Settles

| From | Finding | How |
|---|---|---|
| Domain Design R-03 | The profile's time when a time is cancelled | BR3.2 |
| Domain Design R-05 | A text that was archived | BR4.4 |
| Domain Design R-08 | The name in the e-mail to the mailbox | BR2.7 |
| Contract Design R-04 | A page for a text that editors cannot read | BR4.8, W7 |
| Decisions, NFR6.5 | The second wording for declining | BR5.4 |
| Pictures, NFR1.45 | The first time of publication before a text is taken down | BR3.1 |
| Pictures, code review R-01 | Pictures from editors stayed after a contributor had deleted the text | BR5.3 |

## Changes to the Contracts

- `record.kind` gets one more value, `time_cancelled`.
- `contributor_text` and `contributor_texts` give `taken_down_at`, and whether the message is still to be shown. A new call for the contributor says that the text has been opened.
- `editorial_unpublish`, `editorial_archive`, `editorial_restore` and `editorial_delete` no longer answer `not_yet`. When the contributor holds the text they answer `state_changed` with `contributor_state`, and so do saving and publishing. The word `closed` in C4 is not used.
- `editorial_unpublish` says whether the text had been public or only had a time.
- `editorial_list` gives `contributor_state` for texts that have been accepted.
- `outgoing_mail` also has the record's id and the article's address. The headline is removed together with the address.
- `mail` has the actions `status` and `send`, as agreed.

## Alternatives Rejected

- **Close the text to editors at once when it is taken down.** Simpler, with one holder in every state, but an editor who took down a text by mistake could not put it back. You chose the other way in Refined Mockups.
- **Refuse to take down a text with changes that are not published.** Nothing would be lost by mistake, but a text that must go quickly would first need another step. The question says what is removed instead.
- **Send the e-mail before answering the editor.** No queue would be needed, but a slow mail service would delay every decision, and a failed e-mail would be lost.
- **Use the contact form's queue.** Its messages are kept for 12 months and have other fields and another limit. Only the call to the mail service is shared.

## Assumptions & Open Questions

- [assumption] Changes that an editor has saved but not published are removed when a contributor's text is taken down. The draft is "as it was last published" (AC5.4.1), and an editor publishes it "as it was" (AC5.4.6).
- [assumption] A contributor who submits a taken-down text and takes it back holds it after that, also if nothing was changed.
- [assumption] The contributor gets no e-mail when an administrator deletes a text. Requirement FR9.1 does not name it, and they were told when it was taken down.
- [assumption] An e-mail that was given up is not shown to anybody. The monitor has raised an alert at least five times by then.
- [assumption] A profile stays visible when the only text of its contributor is taken down, as decided earlier: a time that has passed is never changed.
- For U6: the automatic deletion must leave out texts that have been accepted and that the editors hold (BR3.7).
- How many e-mails a day are allowed, and how quickly sending starts, is settled in the next step, NFR Requirements.
