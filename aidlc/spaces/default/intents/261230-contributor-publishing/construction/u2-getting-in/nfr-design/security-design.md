# How It Is Kept Safe: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

**Where this document and the functional design or the requirements differ, this one applies.** The differences are listed under "What Is Changed Here".

## Who an Account Belongs To

One function in the closed schema answers which contributor an account belongs to. `tool_me`, accepting the terms and forgotten passwords all use it, so the rule is in one place.

1. The contributor who is tied to the account, if the access is not removed.
2. Otherwise the person who is invited, has no account tied, and has the address that the account has now, if that address is confirmed.
3. Otherwise nobody.

An account that is deleted or blocked, or that is an editor's, belongs to no contributor. Forgotten passwords use only the first rule.

| ID | Solution |
|---|---|
| NFR1.23 | The second rule above. It is asked again in the same step as the account is tied, with the contributor locked. A contributor can have only one account and an account only one contributor, which the table enforces |
| NFR1.24 | When the account is tied, "made for Torgny" is true if the account carries this contributor's mark, and false otherwise |
| NFR3.3 | Accepting writes only in our own tables. An invitation to an account that exists never calls the account service |
| NFR3.4 | The database decides which of the two e-mails to send in the step that saves the link. Both kinds save a link, count one e-mail and send one e-mail. The log line has no kind |
| NFR3.5 | A list of live settings under "Before the Release" |

## A Forgotten Password

| Function for the server alone | Takes | Answers |
|---|---|---|
| `access_forgot`, new | Address, language, fingerprint | `send` with address and language, `no_access`, `limit` |
| `access_sent`, changed | As today | Nothing. For a password it also stops the older links |
| `access_open`, changed | As today | Also `password` |
| `access_reserve`, changed | As today | Also which kind of link. For a password always the account that the link names |
| `access_finish`, changed | As today | For a password `done` or `invalid`. Nothing about a contributor is written |

| ID | Solution |
|---|---|
| NFR1.16 | `access_forgot` looks for the address among the accounts, takes only a confirmed one, and goes on from the id of the account. The address in the answer is the account's own |
| NFR1.17 | The account must be an editor's now, or be tied to a contributor who is not removed. Everything else is `no_access` |
| NFR1.18 | The link stores the id of the account and a fingerprint of the address that the e-mail went to. Opening, reserving and finishing compare it with the address the account has then (NR R-02). A fingerprint is enough to compare, and shows no address |
| NFR1.19 | Reserving and finishing first take a lock in the database on the id of the account. Another link for the same account that is reserved gives `busy`. The lock comes after the contributor and before the link in the agreed order |
| NFR1.20 | Finishing a link for a password writes only to links |
| NFR1.21 | A test against the real account service shows whether earlier sign-ins end when the server sets a password. If they do not, `access_finish` removes the account's sign-ins in the same step as it uses up the link (NR R-07). In both cases it is done on the server |
| NFR1.22 | The words "inom en timme" on the page and in the e-mail. One hour is the time in our own settings. The live time is looked up before the release |
| NFR4.8 | A call with a body, as for the other actions |

## The Terms

| ID | Solution |
|---|---|
| NFR1.25 | One function answers whether the terms are missing for a contributor. Saving and submitting ask it right after the contributor has been locked, and answer `terms_required` before anything about the text is said |
| NFR1.26 | Reading asks for an active contributor, as today. An invited person is not active, so nothing is read. The page shows only the terms to everybody who must accept when they sign in |
| NFR1.27 | Rows are added by `contributor_accept_terms` alone. No function changes or removes them |
| NFR2.2 | A name is public only through a profile, and an invitation makes none. The test with rare words gets one for the name |

**Two people in one browser (NR R-01):** `contributor_accept_terms` takes the contributor that the page was opened for, `p_contributor`, as saving does. If somebody else is signed in, nothing is saved and the page is emptied. So nobody can accept for another person.

## Limits

| ID | Solution |
|---|---|
| NFR9.4 | The links for a password that were made for the account in the last 24 hours are counted, and so are all e-mails for passwords. Both under the lock that counts e-mails today |
| NFR9.5 | Each counted e-mail has a purpose. The limit of 20 counts invitations only (NR R-04). Together at most 30 e-mails with a link are sent in 24 hours |
| NFR9.6 | The page has had its answer already. The log has `limit` as an error |

**Accepted (NR R-05):** somebody who knows a person's address can ask three times, and that person then gets no more links until the next day. The three e-mails have come, and the last link works for an hour. With four addresses, somebody can stop new passwords for everybody for a day. Nothing leaks, nobody who is signed in is affected, and invitations still work. The page says where to write. A higher limit would instead let somebody fill a mailbox.

## Personal Data

| ID | Solution |
|---|---|
| NFR4.6 | The log is given fixed words, codes and ids only. The address never reaches it |
| NFR4.7 | Three columns: the contributor, the version and the time |
| NFR4.9 | `no_access` is logged alone, without an id |

| Stored in addition about a contributor or an editor | Where |
|---|---|
| Which version of the terms was accepted, and when | Our own table |
| Links for a password: the account, a fingerprint of the address, and times | Our own table. Used and old links are deleted in U6 |

## What Is Changed Here

| Before | Applies now |
|---|---|
| Functional design: `contributor_accept_terms` takes the version | Also the contributor (NR R-01) |
| Functional design: an account has at most one open link for a password | Two for a moment, until the newer e-mail has been sent. Only links that are older than the one just sent are stopped, and only links for a password (NR R-03) |
| Functional design BR4.2 | NFR7.21 |
| First slice: at most 20 e-mails with a code | At most 20 invitations, and 10 e-mails for passwords |
| Requirements: "1 second in 95 of 100 calls" is tested | A goal that is read in the log after the release, as in the first slice (NR R-08) |

## Before the Release

These are added to the list from the first slice. The release waits for the first one.

| What | Why |
|---|---|
| How Fulcrum makes accounts, and whether anybody there can make a confirmed account for somebody else's address (FD R-04, NR R-06) | Such an account could accept an invitation to that address |
| That a change of address must be confirmed from the new address | The same |
| Which ways to sign in are on | The same |
| How long a sign-in lasts | "Inom en timme" must be true (NR R-07) |

## Assumptions & Open Questions

- Contract changes: `p_contributor` in `contributor_accept_terms`, and those in `functional-spec.md`.
