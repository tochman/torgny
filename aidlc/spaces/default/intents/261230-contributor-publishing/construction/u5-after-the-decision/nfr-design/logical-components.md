# The Parts and What Happens When One Fails: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Parts

| Part | Where it runs | New here | If it fails |
|---|---|---|---|
| Article page and list | Browser | Who has the text, the questions, the page without the text | What is written stays |
| Contributor pages | Browser | The message, and when a text was taken down | As before |
| Taking a text down | Database | One function that three buttons use | Nothing is changed |
| The guard | Database | Two deletions, and the way out of the archive | The change is refused as a whole |
| The queue for e-mails | Database | All of it, filled by a trigger on the records | The decision is refused as a whole. It has no part that depends on something outside |
| `mail` | Server function | All of it | E-mails wait. Decisions count |
| The hourly and the nightly job | Database | New attempts, giving up, deleting old rows | E-mails that failed wait. The monitor says so |
| `pictures` | Server function | The cleaning takes files from a second storage | The files stay until the next night |
| The list of files to delete | Database | Rows without an editor, and a second look | A file is kept too long rather than deleted too early |

## How They Are Connected

```mermaid
flowchart LR
  E[Article page] -->|take down, publish, decide| D[(Texts and records)]
  C[Contributor pages] -->|save, submit, delete| D
  D -->|each record| Q[(Queue)]
  Q -->|send now| M[mail]
  H[Every hour] -->|give up old, send| Q
  M -->|next, result| Q
  M --> R[Resend]
  O[Monitor] -->|has anything waited| M
  N[Every night] -->|clean| P[pictures]
  P -->|which files| D
```

In text: editors and contributors change texts in the database. Each record of a decision puts an e-mail in the queue in the same step, and the queue asks the function `mail` to send. `mail` takes one e-mail at a time, gives it to Resend and says how it went. Every hour the queue gives up what is too old and asks again. The monitor asks `mail` whether anything has waited too long. Every night `pictures` asks which files to delete, now in both storages.

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| The account at Resend | Fulcrum, the contact form, invitations | A limit for each, and a named step before the merge |
| The code that talks to Resend | The contact form, invitations | It is not changed. Their tests stay as they are |
| Taking down, archiving and deleting | Every article | Today's code runs first. What is new applies only to articles from contributors, and today's tests stay |
| Torgny's open storage for pictures | Every article, profile and ad | Only files on the list, and a second look |

## Assumptions & Open Questions

None.
