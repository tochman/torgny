# How It Is Protected: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Everything that was required of the first five parts still applies, and the numbers go on from there. FD R-01 to R-12 are the findings from the review of this part's functional design, in the order they stand in `reviews/review-01.md`. **Where this document says more than the functional design, or something else, this document decides.**

## What Is New to Protect

| What | From what |
|---|---|
| Texts and pictures | A person whose access is removed |
| Texts that have been public or accepted, and profiles that readers have seen | Being deleted by itself |
| Accounts that Fulcrum or an editor uses | Being deleted by Torgny |
| Names, addresses, comments and records | Being kept for longer than the policy says |
| Texts that the contributor has not submitted | Being shown to the administrator who deletes them |

## Who May Do What

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.56 | Seeing what a removal means, removing access and giving it back refuse a visitor, a contributor, an editor whose right has been removed and somebody with only a Fulcrum account | Database test for each function and each case |
| NFR1.57 | From the moment that access is removed, every function for contributors, the storage for pictures and every link that was sent refuse the person, also with a sign-in from before | Database test that calls each function, reads and adds a picture, and uses each kind of link |
| NFR1.58 | Deleting a contributor's text that has once been public refuses everybody but an administrator. It works for one that is a draft, waits, is returned or is declined, and is refused for one that is published or scheduled | Database test for each state and each kind of person |
| NFR1.59 | A declined text that was accepted once but never public has no button for deleting. It cannot be archived, and it is deleted by itself after 12 months (FD R-05) | Component test. The database answers `not_archived`, as today |
| NFR1.60 | Editors can open the pictures of a declined text that is in the list of articles, and only those in the version that was declined. Pictures of drafts and of returned texts stay closed to them (FD R-04) | Database test for a declined, a returned and a changed text |
| NFR1.61 | The nightly deletions can be started only by the database itself and with the server's own key. Anybody may ask `access` for `status` and `clean`, as with the other functions. The first answers only yes or no. The second does only what is due | Database test for a visitor, a contributor and an editor. Test of the function |
| NFR1.62 | When several e-mails with links for a password are sent at the same moment, only the last link works, every time | The test in CI that failed once, run 20 times in a row |

## Not Public by Mistake

| ID | Requirement | How it is checked |
|---|---|---|
| NFR2.16 | Removing access, giving it back and every nightly deletion change nothing that readers see. A published article keeps its text, byline and pictures, and the profile stays | Database test that compares the public answers before and after each step |
| NFR2.17 | When the editors get a text back after 30 days, it has only what was last public or accepted. What was changed or submitted after that is gone, and no function gives it | Database test that looks for a rare word in every table |

## Fulcrum

| ID | Requirement | How it is checked |
|---|---|---|
| NFR3.8 | An account is deleted only if it was made for Torgny, is in no row in `fulcrum.readers`, has an address that is in no row in `fulcrum.invitations`, and has never been an editor's. It is asked again directly before each deletion | Database test for each of the four, with tables in the test that look like Fulcrum's |
| NFR3.9 | If Fulcrum's tables have changed so that the question cannot be answered, no account is deleted and the monitor is told | Database test without the table and without the column |
| NFR3.10 | Torgny never writes in Fulcrum's tables, and removing access changes nothing in the account | Test that reads the migrations. Database test of the account and its sign-ins before and after |
| NFR3.11 | No account is deleted while another person in Torgny, or a waiting invitation, has the same account or address (FD R-02) | Database test |

## Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.23 | 12 months after a removal, the person's name, address, comments and records are in no table of Torgny's, except the name that readers see on the profile and in published texts. The records of the archive and its kept headlines stay, as for every article | Database test that looks for a rare word in every table |
| NFR4.24 | The person's row stays until it is decided whether the account is deleted or kept, so that the account can always be found. After that the row holds no account, and is deleted if nothing points to it (FD R-02) | Database test for a person who never accepted the terms, and for one with published texts |
| NFR4.25 | An erased person never stops an invitation to the same address. Looking for a person by address or by account skips erased rows. If the same account is used again before it was deleted, it moves to the new person, with the note that it was made for Torgny (FD R-02) | Database test of a new invitation in each of these cases |
| NFR4.26 | "Has never accepted the terms" means that there is no accepted version on record for the person, and nothing else (FD R-03) | Database test |
| NFR4.27 | When access is given back to somebody whose account no longer exists, the date that made them active is emptied, and the accepted versions stay. Their profile is therefore never freed. If the new invitation is not used in 12 months, their unpublished texts go first, as after a removal, and then the person (FD R-03) | Database test of the whole row of steps |
| NFR4.28 | The night that a text is deleted, the addresses of pictures that editors added to it are listed too, and removed if nothing else uses them, as when an administrator deletes (FD R-06) | Database test |
| NFR4.29 | The newest invitation that was sent is kept as long as the person, and also a newer one that was not sent. The 12 months count from the one that was sent (FD R-07) | Database test where a later attempt fails |
| NFR4.30 | Logs, answers from `status` and the rows about the nightly deletions have only ids, codes and numbers | Test that catches the log |
| NFR4.31 | The policy's times are the same as the system's, and it names every kind of personal data and every provider in `entities.md` | Test that compares the times. The product owner reads the rest |

## Assumptions & Open Questions

- [assumption] Fulcrum could begin to use an account in the moment between the last question and the deletion. The two cannot be done in one step. The account has then been without access to Torgny for 12 months, so this is accepted.
- AC6.3.4 says that a lawyer has checked the terms before they go live. The product owner decided on 2026-12-31 that the check comes after the release, in late January 2027. That decision applies, and the product owner's own approval of both texts is still needed (FD R-12).
