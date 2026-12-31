# Where It Runs: Leaving and Personal Data (U6)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-08 are the findings from the review of the NFR design, in the order they stand there.

**Nothing new is bought, and no key is needed.** This part adds one small table, some columns and three jobs in the database, and two actions in a server function that exists.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | The database, the browser and the server function `access` | Deletions happen where the data is. Only `access` can reach the sign-in service |
| Networking | The database calls `access` at the address beside `feed`, as for the other jobs | Nothing in the browser is involved at night |
| Storage | The table `editorial.cleaning_runs`. New columns on people and e-mails | No new storage for files |
| Environments | A fresh local Supabase in CI, and production | As the team has decided |
| How it is described | A migration, `ci.yml` and `monitor.yml` | As today |
| Size | Fewer than 100 deletions in a year | See `scalability-requirements.md` |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database | The migration `20261231140000_leaving.sql` | Earlier files stay as they are. It also corrects `access_sent` and the limits for e-mails |
| pg_cron | `texts-clean`, 02:41 UTC | At most 200 texts | Calls a procedure |
| pg_cron | `people-clean`, 02:51 UTC | At most 50 people | Calls a procedure |
| pg_cron | `accounts-clean`, 03:01 UTC | Asks `access` | Without an address, as on a developer's computer, nothing happens |
| Edge function `access` | Server function | New actions `status` and `clean` | The addresses and today's answers are unchanged |
| Supabase Auth | Accounts | `access` deletes one at a time with the key it has | Shared with Fulcrum |
| Site | The privacy policy | Loaded when it is opened | As the page for the terms |

## New Actions in `access`

| Call | Who | Answer |
|---|---|---|
| `POST {"action":"status"}` | Anybody | `{"late": false, "uncertain_account": false}` |
| `POST {"action":"clean"}` | Anybody | 202 with `{"outcome": "started"}`. The work is done after the answer |

Neither takes anything else from the caller. Calling `clean` many times does only what is due, at most 20 accounts each time.

## What the Database Keeps

| What | New |
|---|---|
| `editorial.contributors` | `erased_at`, and `account_done_at`: when it was settled what happens to an erased person's account. Name, address and language may be empty for an erased row, and only then |
| `editorial.outgoing_mail` | `unanswered_at`: when an attempt last went without an answer |
| `editorial.cleaning_runs` | One row for each step and night, for 90 days |
| `editorial.review_records` | The kind `access_removed` |

`invited_at` exists. Giving access back to somebody who has to be invited now sets it again.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Accounts | The sign-in service | Fulcrum, editors, contributors | One function in the database decides, and answers `delete`, `keep` or `uncertain` |
| Fulcrum's tables `readers` and `invitations` | Fulcrum | U6 | Only read, and only by that function |
| The guard for contributors' articles | U3, U5 | U6 | Changed as below |
| The nightly cleaning of pictures | U4 | U6 | It is not changed |

## What Happens While It Is Released

The database goes first, then the functions, then the site.

- The first night can come before the functions are released only if the release fails halfway. Texts and people are then deleted as they should, and accounts wait.
- Nobody has been a contributor for 30 days when this is released, so the first nights have nothing to do.

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

### When the times begin (ND R-01, ND R-03, ND R-06)

| What is counted | From |
|---|---|
| The 30 days for texts | The removal, always. An editor's removal therefore always gives 30 days |
| The 12 months for a person who has once accepted the terms, and whose access an editor removed | The removal |
| The 12 months for everybody else: invited, or removed without ever having accepted | The latest of three: the last invitation that was sent, the day when access was given back, and the day when they were added |

**An invitation that nobody has used for 12 months.** The night calls the same function as the editor's button, so waiting texts are taken back, links stop and e-mails are given up. The record names no editor. If the person has never accepted the terms, there are no texts, and the person is erased the same night. If the person has texts, because an earlier account is gone, the ordinary times begin with this removal: 30 days for the texts and 12 months for the person. An editor can give access back meanwhile.

This is gentler than the NFR design, where such a person's texts went the same night. It costs that the name can stay for up to 24 months after such an invitation, and the policy says so.

Tested: given back, no invitation sent, and the night runs. Nothing is deleted.

### What the guard lets be deleted (ND R-02)

| The text | Who can cause it | The guard |
|---|---|---|
| Draft or returned, never public | The contributor, the night | As today |
| Declined, never public | The night | New |
| Draft, waiting, returned or declined, once public | An administrator | New. No matter who holds it, or whether it is archived |
| Held by editors, archived, accepted but never public | An administrator | As today |
| Published or scheduled | Nobody | Refused, as today |

The guard sees the text and not who is asking. The three functions that delete check that: the contributor's asks whose text it is and whether it has been public, the editors' asks for an administrator, and the night's asks the function that decides what is due. Each kind of deletion is tested with the real guard, and a direct deletion of every other state is refused.

### Which accounts are found (ND R-04)

"Made for Torgny" means that the account carries an id that Torgny's function has written, whoever the id belongs to. It replaces today's comparison with the person's own id when the person accepts the terms.

| Case | What happens |
|---|---|
| The account carries the erased person's id | Found |
| The account was tied to the erased person and made for Torgny, but carries an earlier person's id | Found through the tie |
| A new person has it | It is theirs. The erased row is settled, and the account is found again when the new person is erased |
| Only a new invitation has its address | It is not settled. It is asked again every night, until the invitation is used or has expired. The monitor does not count this as late |

### When Fulcrum's tables are not there (ND R-05)

A missing schema, table or column all mean `uncertain`, and nothing is deleted. That changes C12 in the contracts, which treated a missing schema as "not used". The tests in CI create tables that look like Fulcrum's, and one test runs without them.

### Profiles that move (ND R-07)

When a profile becomes visible is worked out from every article that has it as byline, not from the writer's row. It then also works after the profile has moved.

### The nightly procedures (ND R-08)

They save along the way, so they can have neither the setting for the search path nor the rights of their owner. Every name in them is written with its schema. They are run by the database's owner, through the job. The right to run them is taken away from everybody else by name, and a test checks it. The functions they call are built as all others.

## Assumptions & Open Questions

- [assumption] The names of the two columns in Fulcrum are those in the contracts. If one is wrong, no account is deleted and the monitor says so on the first day that there is one to delete.
