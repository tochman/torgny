# How It Is Protected: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Everything that was required of the first two parts still applies, and the numbers go on from there. FD R-01 to R-09 are the findings from the review of this part's functional design, in the order they stand in `reviews/review-01.md`. Where a requirement here says more than the functional design, this document decides.

## What Is New to Protect

| What | From whom |
|---|---|
| A new contributor's profile, before the first text is public | Everybody who is not an editor |
| A text that an editor has not decided about | Being published by any other way than an editor's decision |
| A text that the contributor holds | Editors |
| Which editor decided, and what editors have changed before they decide | The contributor |
| Who wrote a text | Being changed by anybody |

## Who May Do What

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.28 | Every new function for editors refuses a visitor, a signed-in person without access, a contributor, and a person who is no longer an editor | Database test for each function and each case |
| NFR1.29 | Taking back refuses a visitor, an editor, another contributor and a person whose access has been removed. Another contributor's text answers as one that does not exist | Database test for each case |
| NFR1.30 | Checks are made in one order: may the person do this, is it the same call again, does the state allow it, and last, is the revision the newest (FD R-05) | Database tests where two of them fail at once |
| NFR1.31 | Functions that read an article answer `not_found` when editors do not hold it. Save, publish, set a time, return and decline answer `state_changed` with what happened (FD R-05) | Database test of every function that takes the id of an article, for each state |
| NFR1.32 | A guard in the database, below the functions, refuses a change or a publication of a contributor's article that editors do not hold, a change of whose it is, and another label or byline than the contributor's own. It replaces the guard of the first slice, which refused everything (FD R-06) | Database tests that try to write directly to the tables as the owner |
| NFR1.33 | While a text waits it cannot be marked as a translation. Once accepted it can, as other articles. It can never be linked to an analysis, since it is one person's own text (FD R-06) | Database tests for waiting and accepted |
| NFR1.34 | The database sets the byline and the label of a contributor's article itself. What a page sends for them is not used, and is no error (FD R-02) | Database test that sends another byline and label |
| NFR1.35 | Taking down, cancelling, archiving and deleting a contributor's article answer `not_yet` and change nothing | Database test for each |
| NFR1.36 | The contributor's answers never have an editor's name or id, and do not say whether an editor has changed a text that still waits | Test that looks for the editor's name and id in every answer to a contributor |

## Profiles

| ID | Requirement | How it is checked |
|---|---|---|
| NFR2.3 | The database's own rule for reading profiles gives a visitor only those whose time has come. The site, the search and direct calls all go through it. Functions that read with the owner's rights are for editors only, or repeat the rule | Database test as a visitor. A test that lists every function that reads profiles with the owner's rights, and fails when a new one is not in the list |
| NFR2.4 | A hidden profile is in no public answer: its address, the list, the search, the count of articles, a link preview, the feed | The same rare word as in the first slice, now in name, role, text and topics, looked for in all of them |
| NFR2.5 | A contributor who is signed in sees no hidden profile, also not their own. The time itself is given to editors only | Database test. A visitor cannot ask for the column |
| NFR2.6 | A submitted text, a comment and a record are in no public answer, also after the text is accepted with a time that has not come | The rare word in text and comment, before and after |
| NFR2.7 | Whoever has the exact address of a portrait can open the picture, as for all pictures today. The address is random, and nobody can list them | The test of the rules for pictures from earlier |

## Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.10 | No log has a comment, a headline or a name. An error in the database is logged with the function and a code | Test that catches the log |
| NFR4.11 | The records hold the editor's id, the time, the headline and the comment. They are listed for the privacy policy in U6 | The list in the record of this part |
| NFR4.12 | The words above the comment tell the editor that the contributor will read it | Test of the words |

## Fulcrum and E-mails

This part changes no shared setting and no account, and sends no new e-mail. The corrected words in the invitation do not change how many are sent.

## Assumptions & Open Questions

- [assumption] A public answer can be kept by a browser for as long as today. A profile and its first text get the same time, so neither is seen without the other for longer than that.
- [assumption] "Torgny's own" profiles are the editorial desk, `torgnys-redaktion`, and the EU monitor, `torgny-eu-monitor`. They are the only ones that are not persons (FD R-07).
