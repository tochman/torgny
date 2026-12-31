# The Parts and What Happens When One Fails: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

## Parts

| Part | Where it runs | New here | If it fails |
|---|---|---|---|
| Inkommet and the article page | Browser | The panel, the dialogs, the second list | Editors cannot decide. What is written stays |
| Contributor pages | Browser | Take back, comments, a returned text | As in the first slice |
| Skribenter | Browser | A profile for a contributor | Profiles have to wait |
| Decisions | Database | Return, decline, take back, records | Nothing is changed |
| Publishing | Database | Accepting, for a contributor's text | As today for every article |
| Guard, and the time of a profile | Database | Triggers | The write is refused as a whole |
| The rule for reading profiles | Database | The time | Too strict: writers are missing on the site. The tests look for both |

## How They Are Connected

```mermaid
flowchart LR
  A[Article page] -->|save, publish| P[Publishing]
  A -->|return, decline| D[Decisions]
  C[Contributor pages] -->|take back, submit| D
  P -->|accepts| D
  P -->|writes| W[(Public articles)]
  W -->|trigger| V[Time of the profile]
  R[Reader] -->|policy| V
```

In text: the article page saves and publishes with today's functions and decides with the new ones. Publishing a contributor's text also accepts it. A write to the public articles sets the time of the profile, and readers see a profile only when that time has passed.

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| Publishing, and the list of articles | Every article that Torgny has | What is new runs only for contributors' articles. The tests for articles are kept as they are |
| Public profiles | Every public page | A default that keeps them visible |

## Assumptions & Open Questions

None.
