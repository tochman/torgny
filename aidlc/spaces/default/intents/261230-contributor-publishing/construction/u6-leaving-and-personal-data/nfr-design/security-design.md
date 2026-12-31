# How It Is Kept Safe: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-12 are findings from the review of the functional design, and NR R-01 to R-10 from the review of the quality requirements, in the order they stand there.

**Where this document and the functional design or the requirements differ, this one applies.** The differences are listed under "What Is Changed Here".

## Who Has Access

Nothing new decides this. Every function for contributors, the storage and the links already ask whether the access is removed. This part only sets and empties that date, and tests each of them.

| ID | Solution |
|---|---|
| NFR1.56 | Today's check of the editor is first in each new function |
| NFR1.57 | The date is written while the person is locked. Functions that change something lock the person too and ask again. Links are stopped in the same step |
| NFR1.58 | The deleting function asks for an administrator first, as today. "Must be archived" is skipped for a contributor's text that has once been public and is not published or scheduled |
| NFR1.59 | The answer that opens the page says whether the text can be deleted for good. The page shows the button after that, and the database checks again |
| NFR1.60 | One more way in the rule for opening a picture: the text is declined, was accepted once, and the picture is in the article's own version. It does not look at the contributor's copy or at older versions |
| NFR1.61 | The jobs are procedures in the closed schema that nobody may run but the database's owner. The functions that `access` calls can be run with the server's key only |
| NFR1.62 | `access_sent` takes the lock that counts these e-mails before it changes any link. Two calls then never wait for each other's links, and the one with the newest link stops all older ones |

## Profiles and Bylines

The guard asks a new question, the same for every contributor's article (NR R-01):

| The guard looks at | The byline is allowed when it is |
|---|---|
| The editors' version of the article | The one it had before, or the writer's present profile |
| The public version, also when it is written as new | The one that the editors' version has |

The public version is always made from the editors' version, so the second line needs nothing from before. Publishing, correcting, taking down and publishing again then work whoever has the profile now.

- Saving already keeps the article's own byline. The note "the profile is missing" is not shown when the writer has been erased.
- **The erased row keeps the profile** until an editor chooses it for a new person. That step takes it from the erased row and gives it to the new one. "Is it free?" counts a profile that only an erased row has as free.
- A profile that readers can see is never hidden by the function that works out when it becomes visible. That is so today, and a test for the move is added.

## Accounts

| Step | What happens |
|---|---|
| 1. The person is erased | The row stays, and says that its account has not been dealt with |
| 2. The same or the next night, `access` asks the database for accounts to delete | The database gives an account if it carries this person's id, which only Torgny's function can have written there. That also finds one from an interrupted invitation, which was never tied to the row (NR R-04) |
| 3. The database has looked at everything that can stop it | In use in Fulcrum, an editor now or before, tied to another person, or has the address of an invited person |
| 4. `access` asks once more, for this account, and deletes it through the sign-in service | "Not found" counts as done |
| 5. The database notes that the account is dealt with | The row lets go of it, and is deleted if nothing points to it |

If the account is to be kept, or there is none, step 5 comes at once. If Fulcrum's tables cannot be read, nothing is noted and it is asked again every night.

| ID | Solution |
|---|---|
| NFR3.8 | One function answers `delete`, `keep` or `uncertain`, and is used in steps 2 and 4 |
| NFR3.9 | It looks in the database's catalogue for the schema, the two tables and the two columns before it asks them. A missing schema means "not used", and anything else that is missing means `uncertain` |
| NFR3.10 | It only reads. A test looks for Fulcrum's name in the migrations, beside anything that writes |
| NFR3.11 | The same function looks for another person with the account or the address |
| NFR4.24 | The order above |
| NFR4.25 | Looking somebody up by address or account leaves out erased rows. The address is emptied, so it is free. If somebody else gets the account, the erased row lets go of it in the same step. That it was made for Torgny is seen on the account itself |

## What Is Erased

| ID | Solution |
|---|---|
| NFR4.23 | One function for a person, which empties and deletes in the order of the locks. A rule on the table refuses an erased row that still has a name, an address or a language, and one that is not erased without them |
| NFR4.26 | "Never accepted" is asked in one function, which looks at the accepted versions |
| NFR4.27 | See "When the 12 Months Begin" |
| NFR4.28 | The function that lists pictures only a deleted text used is called here too, before the text goes. The nightly job for pictures looks a second time, as today |
| NFR4.29 | Old links are deleted, but never the newest invitation and never the newest that was sent |
| NFR4.30 | The functions return numbers and codes only. Errors are logged with the database's code and the id |
| NFR4.31 | The times stand in one place in the database, and once in the policy. A test reads both |

**Records of submissions and decisions** keep their headlines until the 12 months have passed, also for a text that editors got back after 30 days (NR R-05). Editors have seen these headlines, and the policy says how long the records are kept. The test for NFR2.17 looks for a rare word in the text, the standfirst and the pictures, and in a headline that was never submitted.

## When the 12 Months Begin

| The person | The 30 days and the 12 months count from |
|---|---|
| Accepted the terms, and an editor removed the access | The removal |
| Invited, and never accepted | The last invitation that was sent, or when they were added if none was |
| Invited again because the account was gone, and has not accepted again | The last invitation that was sent |

For the last two rows the night does one thing when 12 months have passed: it removes the access and sets the date to that of the last invitation (NR R-03). The ordinary rules then apply, and both times have already passed. The texts go first and the person after, the same night. The monitor needs no rule of its own. If an editor removed the invitation before that, the earlier of the two dates counts.

## Not Public by Mistake

| ID | Solution |
|---|---|
| NFR2.16 | No step writes in the public tables, but for a profile that nobody has seen. The guard still refuses it for articles |
| NFR2.17 | The night copies the version in the public row to both the editors' version and the contributor's copy, in one step |

The public row keeps its content when a text is taken down or a time is cancelled. It is therefore always the last version that was public or accepted.

## The E-mail Limits

| ID | Solution |
|---|---|
| NFR9.11 | The row remembers when an attempt last went without an answer. It is written when the next attempt begins, and counts for 24 hours |
| NFR9.12 | Giving access back only makes the person invited. The page then sends the invitation with today's button, which counts |

## What Is Changed Here

| Before | Applies now |
|---|---|
| Functional design BR3.6: erased 12 months after the invitation | The access is removed with the date of the invitation, and BR3.2, BR3.4 and BR3.5 do the rest |
| Functional design BR3.7: the erased row lets go of the profile | It keeps it until it is chosen |
| Functional design BR3.8: the link to an uncertain account | It is kept on the erased row and blocks nothing |
| Requirement NFR7.103: each text in exactly one line | Each text is in exactly one of the lines about what happens to it. "Som väntar" and "Ändringar som inte har godkänts" are said in addition. A declined text that was never public is only in its own line (NR R-07) |
| Requirement NFR8.9: the policy adds nothing to other pages | The page for the policy is loaded when it is opened, as the page for the terms is (NR R-08) |
| Requirements, observability: 99% within a day | Taken away. The alert after 26 hours is the goal (NR R-09) |

The product owner's decision about the lawyer is now written in `stories.md` and `requirements.md` (NR R-10).

## Assumptions & Open Questions

- [assumption] A person who is in Fulcrum with another address than in Torgny is found by the account, not by the address.
