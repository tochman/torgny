# How It Is Protected: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. It also answers the security findings from the review of the functional design, `reviews/review-01.md`, named FD R-01 and so on.

## What Is Protected, and from Whom

| What | From whom |
|---|---|
| A draft | Everybody except its writer, also editors |
| A submitted text | Everybody except its writer and the editors |
| An e-mail address | Everybody except editors and the person |
| The right to write | Somebody without an invitation, or whose access was removed |
| Accounts in Fulcrum | Any change caused by Torgny |
| The shared number of e-mails | Somebody who wants to use it up |

## Who May Do What

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.1 | The database decides about every call. The pages only hide what a person cannot use | Database tests for every new function |
| NFR1.2 | Every new function is tried as a visitor, a signed-in person without the right, a contributor, another contributor, an editor and a person whose access was removed, where the case applies | One pgTAP file for the feature |
| NFR1.3 | New tables are in the closed schema with row security and no rules that open them. New functions are closed to everybody, and then opened for signed-in people or for the server alone | A test that lists all grants |
| NFR1.4 | Functions for the server alone cannot be called by a signed-in person: looking up an account by address, saving and reserving a link, counting e-mails, finishing and releasing (FD R-05) | Access tests for each |
| NFR1.5 | A contributor's article is closed to every function that can reach an article by id or list: all of today's `editorial_*` functions, `commons_caller`, and those for translations, corrections and analyses (FD R-06) | One test puts a rare word in a submitted text and calls every function. The word may be in no answer except `editorial_waiting` and `editorial_submission` |
| NFR1.6 | A text can never be sent to an article that belongs to somebody else, by choosing its id | Database test with the id of a public article |
| NFR2.1 | A draft and a submitted text are in no public answer: pages, search, lists, link previews, or a direct call | The same rare word, looked for in every public function as a visitor |

## Links and Passwords

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.7 | A code has 32 random bytes. Only its SHA-256 fingerprint is stored | Unit test, and a database test that no column has the code |
| NFR1.8 | A password has at least 12 characters and at most 72 bytes. Both limits are checked on the page and on the server. The words are "högst 72 tecken, där å, ä och ö räknas som två" (FD R-07) | Unit tests with å, ä and ö at the limit |
| NFR1.9 | An unknown, used, stopped or old link gives the same answer | Tests of the server function |
| NFR1.10 | The code is taken out of the address before anything else is loaded, is sent only to `access`, and is never stored in the browser | Browser test |
| NFR1.11 | Each reservation has a mark of its own. Only the call that holds it can finish or release (FD R-04) | Database test with two reservations |
| NFR1.12 | An account that a contributor is connected to is never deleted by `access`. The database is asked right before a deletion (FD R-04) | Test of the server function with two calls at once |

## One Browser, Two People

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.13 | Every change of the signed-in account is noticed, also in another tab. The page is emptied before anything more is sent as the new person (FD R-02) | Component test, and a browser test with two tabs |
| NFR1.14 | Every save and submission says which contributor the page was opened for. The database refuses if somebody else is signed in, so a missed change cannot put a text in the wrong hands (FD R-02) | Database test |
| NFR1.15 | If somebody is signed in when a link is opened, the password page says who, and that choosing a password signs that person out in this browser. Nothing happens before the person goes on | Component test |

## Fulcrum and Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR3.1 | No setting that is shared with Fulcrum is changed: not sign-up, passwords, e-mails, addresses or limits | `ci.yml` still checks that sign-up is closed. No step changes a setting |
| NFR3.2 | An account that Torgny did not make for this contributor is never changed or deleted | Test with an account of a Fulcrum user: the same fingerprint of the password and the same details before and after |
| NFR4.1 | Logs have ids and codes only: no names, addresses, texts, passwords or codes from links | Tests catch the log of `access` and look for all of them |
| NFR4.2 | An error from the database never has the text in it | As today for articles, with a test |
| NFR4.3 | The pages for contributors and for passwords are not shown in search engines, and do not pass on their address | Test of the headers and of `robots`, as for the tool today |
| NFR4.4 | What is stored about a contributor is the name, address, language and times in `entities.md`, and nothing more | Listed for the privacy policy in U6 |
| NFR9.1 | At most 20 e-mails with a code in 24 hours, for the whole of Torgny | Database test with the 20th and the 21st |
| NFR9.2 | Only an editor can cause an e-mail in U1 | Access test of `access` |

## Assumptions & Open Questions

- [assumption] 20 e-mails a day is a careful start. The contact form already has 50 of its own, and the limit at Resend and what Fulcrum uses are not known. The number is in one place and can be raised.
- [assumption] There is no extra limit on tries with a wrong link: 32 random bytes cannot be guessed. The account service limits tries to sign in, as today.
- NFR1.14 adds one field to `contributor_save` and `contributor_submit`, `p_contributor`, which changes C3 in `contract-summary.md`.
