# Where It Runs: After the Decision (U5)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-03 are the findings from the review of the NFR design, in the order they stand there.

**Nothing new is bought.** This part adds one table, one server function and two jobs in the database. All of them are described in the repository.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | The database, the browser and one new server function | Only a server function can reach the mail service with the key |
| Networking | The database calls `mail` at the address beside `feed`, as the contact form's job does. `mail` calls Resend | Nothing in the browser is involved in sending |
| Storage | The table `editorial.outgoing_mail`. No new storage for files | The queue is filled in the same step as the decision |
| Environments | A fresh local Supabase in CI, and production | As the team has decided |
| How it is described | Migration, `supabase/config.jsonc`, `ci.yml` and `monitor.yml` | As today |
| Size | At most 20 e-mails a day, and rows for 30 days | A few hundred rows at most |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database and queue | The migration `20261231130000_after_the_decision.sql` | Earlier files stay as they are |
| Edge function `mail` | Server function | `verify_jwt` is false, since the database calls without a key | Deployed by name in `ci.yml` |
| Edge function `pictures` | Server function | Its cleaning also takes names from the storage `images` | The addresses and answers are unchanged |
| pg_net | Asks `mail` to send | After each decision that gives an e-mail | Sent when the step is saved. Without an address, as on a developer's computer, nothing happens |
| pg_cron | `mail-retry`, once an hour | Gives up what is older than three days, then asks `mail` if anything is due | The first part does not need `mail` |
| pg_cron | `mail-delete`, once a night | Deletes rows that were finished more than 30 days ago | |
| Resend | E-mails | Today's key, `RESEND_API_KEY`, and today's sender | Shared with Fulcrum |

## The Function `mail`

| Call | Who | Answer |
|---|---|---|
| `POST {"action":"send"}` | Anybody | 202 with `{"outcome": "started"}`. The work is done after the answer |
| `POST {"action":"status"}` | Anybody | `{"waiting": true}` or `{"waiting": false}` |
| Anything else | Anybody | 400 |

It takes no content from the caller, so nobody can use it to send words of their own. It needs no permission for other sites, since no page calls it.

## The Functions for the Queue

Only the server's key can run them.

| Function | Does |
|---|---|
| `mail_next()` | Under one lock: gives up those to people without access, checks the limit, picks one e-mail, clears its earlier code, notes the time, and gives it |
| `mail_result(id, code)` | Writes "sent" or the code, if the e-mail still waits. "Sent" empties the personal fields |
| `mail_waiting()` | Whether an e-mail has waited for more than two hours |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| The queue | U5 | U6 (removing access) | Filled only by the trigger on the records of decisions. U6 gets one closed function that gives up and empties everything about a person |
| Taking down a text | U5 | U6 (deleting without archiving) | One closed function |
| The code for Resend | U1 | U5, and the contact form | It is not changed |
| Torgny's open storage for pictures | The editor tool | U5 | Only files on the list of deletions |
| The account at Resend | Torgny | Fulcrum | A limit for each kind of e-mail |

## What Happens While It Is Released

The database goes first, then the functions, then the site.

- Between the database and the functions, a decision asks for a function that does not exist. The e-mail waits and is sent within the hour.
- Today's tool can already take down, archive and delete. Its question does not mention the contributor, but the right thing happens.
- No contributor exists yet, so in practice nobody meets this.

## Settings and Secrets

No new secret, and no setting that is made by hand. **Before the merge** somebody looks up how many e-mails Resend allows for each day and month, and how many Fulcrum sends, as `security-design.md` describes.

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

| Finding | Applies now |
|---|---|
| ND R-01 | When a text is deleted, by a contributor or an administrator, its rows in the queue stay until the usual 30 days have passed. Those that wait are given up. In all of them the personal fields and the references to the text and the record are emptied, so a row holds only its kind, times and code. They still count toward the 20. A test submits, takes back and deletes until the limit is reached, and shows that no more is sent |
| ND R-02 | Taking an e-mail clears its earlier code, so an attempt on its way always counts. An attempt without an answer (`unreachable`) also counts, because the e-mail may have arrived. The e-mail that is being picked does not count itself, so those without an answer do not block their own new attempts |
| ND R-03 | Two goals from the requirements are changed knowingly. NFR7.81: each of the calls is made once in the test and takes less than 1 second, instead of 95 of 100. NFR7.84: the list takes less than 1 second with 1 000 articles, and "as fast as today" is dropped |

## Assumptions & Open Questions

- [assumption] A person can use up the 20 e-mails of a day by submitting and taking back. Others' e-mails then wait until the next day. Editors see who does it in the records and can remove the access.
