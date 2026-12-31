# How It Is Protected: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Everything that was required of the first three parts still applies, and the numbers go on from there. FD R-01 to R-07 are the findings from the review of this part's functional design, in the order they stand in `reviews/review-01.md`. Where a requirement here says more than the functional design, this document decides.

## What Is New to Protect

| What | From whom |
|---|---|
| A picture in a text that is not public | Everybody but the contributor, and editors while they hold the text |
| A picture that was taken away before publication | Readers |
| The storage | Files that are not pictures, too many files, and files from people without access |
| Readers | A file that pretends to be a picture and runs code on Torgny's own address |
| A text that has been public | Being deleted by its writer |

## Who May Open and Add a Picture

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.37 | The storage for contributors' pictures is not open. Every request is decided by the database. A visitor, another contributor, a person whose access is removed, a person who has not accepted the terms and somebody with only a Fulcrum account are refused, both directly and through /bilder/ | Database test for each case. The test of the whole chain with real files |
| NFR1.38 | An editor can open a picture while the editors hold the text, if it is used in the submitted version, the working version, the public version or a kept version. The submitted version is the contributor's own copy, which nobody can change while the editors hold the text (FD R-05) | Database test for each version, and for a picture that none of them uses |
| NFR1.39 | A picture can be added only to one's own draft or returned text, with a name of the right form, as JPEG or WebP of at most 5 MB. Nobody can replace, rename, move or list files that are not theirs, and nobody can delete one from the tool | Database test for each case and each state |
| NFR1.40 | A text can have at most 50 files, and one person can add at most 100 in 24 hours. The page says which limit was reached | Database test at the limit |
| NFR1.41 | A file is always sent to readers as the kind of picture its name says, with a rule that the browser may not guess another kind and may not run anything in it | Test of the answer's headers, with a file that contains a web page |
| NFR1.42 | /bilder/ gives the same answer, with the same headers, for a picture that does not exist, one that is not public, and an address of the wrong form | Test that compares the answers |
| NFR1.43 | Only the site's own nightly job can start the cleaning. A call from anybody else, also a signed-in editor, is refused (FD R-07) | Test of the function without the secret, and with a wrong one |
| NFR1.44 | A submitted text can use no address but its own files, and those that editors have already put in it. Another site's address, another text's picture and a file that does not exist are refused | Database test for each |

## Not Public by Mistake

| ID | Requirement | How it is checked |
|---|---|---|
| NFR2.8 | A picture opens for readers only while the article with the same id is public and its public version uses it. This is tested as draft, waiting, returned, declined, with a time that has not come, public, public with the picture removed, public with the picture only in unpublished changes, and taken down | Database test for each row |
| NFR2.9 | A copy of a contributor's picture outside Torgny's storage is used for at most 5 minutes without asking again. This applies to the site's own copies and to the image service that makes link previews. If the image service cannot keep to that, link previews use Torgny's standard picture for texts with a contributor's picture (FD R-06) | Test of the headers. The setting is checked after the release |
| NFR2.10 | An answer that refuses is never saved, so that a picture opens as soon as its text is public | Test of the headers |
| NFR2.11 | The preview has no address, and its pictures are given to the page as local copies that nobody else can open. They are dropped when the page is closed | Component test |
| NFR2.12 | A profile cannot use an address under /bilder/, and an article cannot be published with a picture that belongs to another text | Database test |

## Deleting

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.45 | Once public has one definition, in one function: the article has a time for its first publication, or it is published and its time has passed. The part after the decision fills in that time before it takes anything down (FD R-03) | Database test, also for a set time that has passed without anybody opening the article since |
| NFR1.46 | The guard in the database lets a contributor's article and its public row be deleted only when the contributor holds the text and it has never been public. Every other deletion is still refused (FD R-04) | Database tests that try to delete directly in the tables as the owner, in each state |
| NFR1.47 | Deleting refuses a visitor, an editor, another contributor and a person whose access has been removed. Another person's text answers as one that does not exist | Database test for each case |

## Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.13 | Position and other hidden information are gone before the file leaves the computer, also when the browser cannot make WebP | Today's test of the preparation, with a file that has a position |
| NFR4.14 | No log has a picture's address, a description or a headline. The cleaning logs only how many files it deleted | Test that catches the log |
| NFR4.15 | After a deletion, nothing in the database has the headline, the text, a comment or a description. What is left is the file until the next night, which nobody can open | Database test that looks for a rare word in every table |
| NFR4.16 | No headline, introduction or picture from a contributor is sent to the AI service, whatever the state of the text | Database test of the answer to the function, for a waiting and an accepted text |
| NFR4.17 | Contributors get their own public name for the preview, also while the profile is hidden. They get its address, role and portrait only when the profile is visible (FD R-01) | Database test with a hidden and a visible profile |

## Fulcrum

| ID | Requirement | How it is checked |
|---|---|---|
| NFR3.6 | The new storage has its own name and its own rules. The rules name that storage only, so nothing changes for files in Fulcrum's or in Torgny's open storage | Test that compares the rules for the other storages before and after |

## What Is Changed Here

- **Decisions, NFR2.5:** a contributor could not see anything of their own hidden profile. Now the name is given (NFR4.17).

## Assumptions & Open Questions

- [assumption] Somebody who goes around the page and sends a file directly can leave hidden information in it. It is then their own choice about their own picture.
- [assumption] Five minutes is short enough after a text is taken down. A reader who has already opened the picture can always have saved it.
