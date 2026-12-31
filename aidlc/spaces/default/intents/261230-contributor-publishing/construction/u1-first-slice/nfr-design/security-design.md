# How It Is Kept Safe: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

**Where this document and the functional design differ, this one applies.** The differences are listed under "What Replaces the Functional Design".

## Who Is Asking

- Signed-in people call the database directly with their own sign-in. Each function starts by asking who it is, and stops there if the person has no right.
- `access` checks an editor's sign-in with the account service, and the database then checks that the account is an editor. Opening and using a link needs only the code.
- Functions for the server alone can be called with the server's key only. They still get the editor's id and check it.

| ID | Solution |
|---|---|
| NFR1.1, NFR1.2 | `editorial.require_contributor` and today's `editorial.require_editor` come first in every function. A test file goes through each function with each kind of person |
| NFR1.3 | Tables in the closed schema `editorial`, with row security and no rules. Every grant is taken away and then given by name |
| NFR1.4 | The seven server functions below are granted to the server's role only |
| NFR1.6 | The first save refuses an id that an article has. Submitting refuses an article with another `from_contributor`, or none |

## Functions for the Server Alone (FD R-05)

| Function | Takes | Answers |
|---|---|---|
| `access_invite` | Editor, id, name, address, language, fingerprint | `send`, `sent`, `limit`, `already_invited`, `already_active`, `was_removed`, `is_editor` |
| `access_resend` | Editor, contributor, fingerprint | `send` with name, address and language, `limit`, `state_changed` |
| `access_sent` | Fingerprint, and a code if it failed | Nothing |
| `access_open` | Fingerprint | `invitation`, `invalid` |
| `access_reserve` | Fingerprint, mark for this call | `reserved` with address, contributor and account (`none`, `ours` with its id, or `other`), `busy`, `invalid` |
| `access_finish` | Fingerprint, mark, account | `done`, or `invalid` with whether the account may be deleted |
| `access_release` | Fingerprint, mark | Nothing |

- `ours` means that the account carries the id of this contributor, and that the contributor has no account yet.
- **The order in the first two:** check the person, then the limit, then stop the earlier link and save the new one. All in one step. If the limit is reached, a new person is saved without a link, and an earlier link still works.

## Links and Accounts

| ID | Solution |
|---|---|
| NFR1.7 | Made with Web Crypto. The fingerprint is made in the server function, so the code never reaches the database |
| NFR1.8 | One small shared check for the page and the server: at least 12 characters, at most 72 bytes |
| NFR1.9 | `access_open` and `access_reserve` have one answer, `invalid`, for every reason. The reason is only in the log |
| NFR1.10 | The page keeps the code in its memory only. It is removed from the address before the first call |
| NFR1.11 | The reservation has a random mark. Finishing and releasing do nothing without the right mark (FD R-04) |
| NFR1.12, NFR3.2 | An account may be deleted only if it carries this contributor's id, no contributor is connected to it, the link can never be used again, and nobody holds a reservation. Otherwise it is left, and the next try finishes it. An account without the mark is never touched |

## Two People in One Browser (FD R-02)

| ID | Solution |
|---|---|
| NFR1.13 | The page listens for every change of account and compares the id with the one it was opened for. If it differs, the page is emptied and the person who is now signed in is looked up |
| NFR1.14 | `contributor_save` and `contributor_submit` take `p_contributor`. If it is not the person who is signed in, the answer is a refusal and nothing is saved |
| NFR1.15 | The password page shows a question first: "Du är inloggad som [namn]. Fortsätt och logga ut [namn] här?" |

## Closed Articles

| ID | Solution |
|---|---|
| NFR1.5, NFR2.1 | One helper, `editorial.is_open(article)`, is false for every article from a contributor. Each function that reads or changes articles uses it. The list is made from the code when the plan is written, and a test finds a function that was forgotten |

**The test (NR R-01)** makes one submitted text with a different rare word in the headline, the introduction and the body. It then calls every function in the open schema that takes an article or lists articles, as an editor and as a visitor, and checks that:

- none of the words is in an answer, except from `editorial_waiting` (headline), `editorial_submission`, and for its writer `contributor_texts` and `contributor_text`
- the article is unchanged afterwards, and is not in the table that readers use
- a function that is not in the test's list makes the test fail, so a new one cannot be forgotten

## Personal Data and Logs

| ID | Solution |
|---|---|
| NFR3.1 | Nothing in the code or the deploy changes a setting. The live settings are looked up and written down before the release |
| NFR4.1, NFR4.5 | The log is given to the function as a part with fixed words, ids and codes. It has no way to take a text |
| NFR4.2 | Errors from the database are caught and replaced, as when articles are saved |
| NFR4.3 | The same headers as for the tool today, on all addresses under `/redaktion` |
| NFR4.4 | The full list below (NR R-07) |
| NFR9.1, NFR9.2 | `access_invite` and `access_resend` count under one lock. Nothing else sends an e-mail in U1 |

| Stored about a contributor | Where |
|---|---|
| Name, address, language, who invited them, and times for invitation, access and removal | Our own table |
| Id of the sign-in account, and whether it was made for Torgny | Our own table |
| Links: fingerprint, and times for made, sent, used and stopped | Our own table |
| Texts, and records of who submitted what and when | Our own tables |
| Address, a fingerprint of the password, times for sign-in, and the contributor's id as a mark | The shared account service |

## What Replaces the Functional Design

| In the functional design | Applies now |
|---|---|
| BR1.6 and `last_sent_at` on the person | `sent_at` is on the link. The person's invitation is sent if the newest link was sent |
| BR1.7, W1 and W2: the earlier link is stopped first | The limit is checked first |
| BR2.3: 12 to 72 characters | At least 12 characters, at most 72 bytes, on the page too |
| BR2.4: a time only | A time and a mark |
| BR2.8: delete the account that this call made | Only as described under "Links and Accounts" |
| BR3.4: when the sign-in ends | Also when the account changes |
| BR5.5: the address "as today" | Made by a function in the database, with `text` when nothing is left |
| W6 step 1: save if anything has changed | Also if the text has never been saved |

## Risks That Remain

| Risk | You decided | Before the release |
|---|---|---|
| **What a contributor's account can do in Fulcrum is not known.** If Fulcrum lets in everybody who has an account, contributors get in. If Fulcrum has invited the same address, its invitation may be disturbed (NR R-03) | On 2026-12-30: go on, and note it as a risk | It must be settled. Somebody who knows Fulcrum answers, or you let me read its access rules. **The release waits for it** |
| **The daily limit at Resend is not known** (NR R-04) | On 2026-12-30: keep 20 | Look it up. The limit for e-mails about texts is set in U5 |
| **The live rules for passwords are not known** | | Look them up |

## Assumptions & Open Questions

- NFR1.14 changes C3 in `contract-summary.md`: `p_contributor` is a new field in two calls.
- The first line in the risks may change how contributors get accounts. If Fulcrum lets everybody in, either Fulcrum or Torgny has to be changed.
