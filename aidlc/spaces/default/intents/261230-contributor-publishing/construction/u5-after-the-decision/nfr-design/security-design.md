# How It Is Kept Safe: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

**Where this document and the functional design or the requirements differ, this one applies.** The differences are listed under "What Is Changed Here".

## Who Has the Text

Two questions that exist today decide everything, and get one new neighbour:

| Question | True for | Asked by |
|---|---|---|
| Is it open? | The editors hold the article | Everything that reads or changes a text, its versions or its pictures |
| Is it listed? | It is open, and Torgny's own or once accepted | Everything where an editor chooses among articles |
| Is it shown in the list? New | It is Torgny's own or once accepted, whoever holds it | The list of articles and nothing else |

A text that was taken down is open until the contributor's first saved change. That change sets the holder to the contributor, and from the next moment every function for editors answers as for a returned text. No function needs a rule of its own.

| ID | Solution |
|---|---|
| NFR1.48 | Today's check of the editor is first in each function, and the check of the administrator in the one that deletes. The refusal `not_yet` is removed from all four |
| NFR1.49 | "Is it open?" already guards every function that gives a text, its versions or its pictures. The list is the only one that changes, and it gives headline, language, format, name and state. A test calls every `editorial_*` function with a text that the contributor holds |
| NFR1.50 | Saving and publishing put in the byline and the label themselves, as today. Returning and declining need the state "waiting" |
| NFR1.51 | See "The Guard" |
| NFR1.52 | `contributor_opened` changes one mark, only in the caller's own text, and leaves the revision and the time alone |
| NFR1.53 | The table is in the closed schema, with row security and no rules. The functions for the queue can be run with the server's key only |
| NFR1.54 | See "The Queue" |
| NFR1.55 | The words are put together in one place. Line breaks and control characters in a headline or a name become spaces. The e-mail is plain text, and the subject is always a fixed text, with at most a date |

## The Guard

The guard looks at every direct change of a contributor's article. What is new:

| Change | Allowed when |
|---|---|
| The article is taken off the site, or into or out of the archive | The editors hold it, as every other change of theirs |
| It leaves the archive and is given to the contributor | In the same write, which goes from the editors to the contributor |
| It is deleted | The text is a draft or returned and has never been public, whoever holds it. Or it is a draft that the editors hold and that is archived |

The guard does not know who is asking. That the last case needs an administrator is checked by the function, as for every article today.

## The Queue

**One place fills it.** A trigger on the records of decisions does everything when a record is added. No function for decisions has to remember it, also not one that is written later. It:

1. gives up every e-mail that waits about the same text,
2. adds the new e-mail, if this kind of record gives one and the person has access,
3. notes that the function `mail` is to be asked to send, which happens when the step is saved.

A new record always means that what an older e-mail says is no longer the latest. One rule therefore covers both a newer e-mail and one that is no longer true (FD R-01, FD R-05). At most one e-mail waits for each text.

**One at a time.** The function asks the database for the next e-mail, sends it, says how it went, and asks again. The database takes one lock while it counts and picks, so two callers never get the same e-mail and never pass the limit together (NR R-01, NR R-04).

| The database gives the next e-mail when | |
|---|---|
| It waits, and has not been tried in the last 50 minutes | Otherwise it is skipped |
| It is less than three days old | Otherwise the hourly job gives it up |
| The contributor still has access, for an e-mail to them | Otherwise it is given up |
| Fewer than 20 have been sent, or are being sent, in the last 24 hours | Otherwise no e-mail is given |

| ID | Solution |
|---|---|
| NFR9.8 | Attempts that began in the last 24 hours and have no failure recorded are counted: those that were sent, those on their way, and those whose answer never came. The number stands in one place |
| NFR9.9 | Each limit counts its own table or its own purpose |
| NFR9.10 | Those that were never tried go first, then the one that has waited longest since its latest attempt. One that always fails therefore blocks nobody |

### The daily number at Resend

Torgny's limits add up to 100 a day: 20 for texts, 20 for invitations, 10 for passwords and 50 for the contact form. The account is shared with Fulcrum, and nobody has looked up what it allows (NR R-02). It becomes a **named step before the merge**, in the same list in `supabase/README.md` as the terms and the room in the storage:

1. The product owner, or somebody with access to Resend, looks up the number of e-mails for each day and month, and how many Fulcrum sends on a busy day.
2. If 100 and Fulcrum's number do not fit, the limits are lowered before the merge: first the contact form's from 50 to 20, then texts from 20 to 10.

If the limit at Resend is reached anyway, e-mails about texts and from the contact form wait and are tried again. An invitation says that it was not sent. A person who asks for a new password gets no e-mail and can ask again.

## Not Public by Mistake

| ID | Solution |
|---|---|
| NFR2.13 | The public row becomes a draft in the same step. Every public answer reads only published rows whose time has passed. The pictures ask the same row |
| NFR2.9 | Unchanged from the part before: copies of a picture last at most 5 minutes, also when its text is taken down |
| NFR2.14 | The time is taken away from the row, so nothing is left that can pass |
| NFR2.15 | Today's trigger on the public row works out the profile's time again. It already handles a row that is taken back |

## Personal Data

| ID | Solution |
|---|---|
| NFR4.18 | Sent and given up both empty the fields in the same write. A rule on the table refuses a row that is finished and still has any of them. The database's own hourly job gives up what is older than three days, so it happens also when `mail` is down (NR R-03) |
| NFR4.19 | `mail` logs the id and a code. The shared code for Resend never reads the answer |
| NFR4.20 | The contributor's deletion also deletes the archive's records about the text and every row in the queue. After an administrator's deletion, the headline and address remain in the archive's record, and the address in the list of addresses that are never used again. The tests name these two places (NR R-06) |
| NFR4.21 | See "Pictures from Editors" |
| NFR4.22 | Checked when the e-mail is taken |

## Pictures from Editors

The nightly cleaning deletes files in Torgny's open storage for the first time, and that cannot be undone. So it is narrow:

- Only files on today's list of deletions are considered. Nothing searches the storage for files to delete.
- Today's search for files that only one article uses moves to a function of its own. It is used both by an administrator's deletion and by a contributor's. When a contributor's deletion wrote the row, it has no editor.
- The night asks again, for each file, whether it is used anywhere: a working version, a public one, a kept version, a contributor's text, a profile or an ad. If it is used, it is taken off the list and stays.
- A row is at least an hour old before the night looks at it, so that an administrator's page can finish first, as today.
- A row leaves the list when the storage no longer has the file.

The tests try the second look for each of the six places (NR R-06).

## Fulcrum

| ID | Solution |
|---|---|
| NFR3.7 | Nothing shared is changed. The daily number at Resend is the only thing that is shared, and is handled above |

## What Is Changed Here

| Before | Applies now |
|---|---|
| Functional design BR2.5: an e-mail to the same recipient is replaced, unless an attempt is under way | Every new record about the text gives up all that wait, also one that is being sent |
| Functional design BR4.4: recorded without naming an editor | The archive's record is without an editor, and that means the contributor. Nothing shows these records but Supabase, as today, so it is checked in the database only (NR R-05) |
| Functional design BR5.2: "the first time of publication stays empty" | It is left as it was (FD R-06) |
| NFR7.90: the log says that an e-mail was given up | The row says so, with the latest code. The function is not involved (NR R-03) |
| NFR9.8: "those that are being sent" | Also those whose answer never came |

## Assumptions & Open Questions

- [assumption] An editor can paste the address of a picture that is on the list into a page and not have saved it when the night looks. The picture is then gone when the page is saved. It is rare enough to accept.
- The daily number at Resend is looked up before the merge, as described above.
