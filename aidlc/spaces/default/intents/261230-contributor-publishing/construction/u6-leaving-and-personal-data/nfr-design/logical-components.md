# The Parts and What Happens When One Fails: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`.

## Parts

| Part | Where it runs | New here | If it fails |
|---|---|---|---|
| List of people and its dialogs | Browser | Removing, giving back | The list is read again |
| Article page | Browser | A declined text, a writer without access, deleting | As before |
| Removing and giving back | Database | Both | Nothing is changed |
| What is to happen to a text, and when | Database | One function that the question, the night and the monitor share | The question cannot be shown, and the night is late |
| The guard for bylines | Database | Another question | The change is refused as a whole |
| The nightly jobs | Database | Texts and people | One that fails is tried the next night, and the others go on |
| `access` | Server function | `status` and `clean` | Accounts wait. The monitor says so |
| The policy | Public page | Version 3, loaded when it is opened | As the page for the terms |

## How They Are Connected

```mermaid
flowchart LR
  L[List of people] -->|remove, give back| D[(People, texts, records)]
  N[Every night] -->|texts, then people| D
  N -->|clean| A[access]
  A -->|which accounts| D
  D -.->|reads only| F[(Fulcrum)]
  A -->|delete account| S[Sign-in service]
  N -->|clean| P[pictures]
  O[Monitor] -->|late, uncertain| A
```

In text: editors remove access and give it back in the database. Every night the database deletes texts and then people, and asks `access` to delete accounts. `access` asks the database which accounts may go, and the database only reads in Fulcrum's tables to answer. The files are deleted by `pictures`, as before. The monitor asks `access` whether anything is late or uncertain.

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| Accounts and the sign-in service | Fulcrum, editors | An account is deleted only when nothing in the list under "Accounts" in `security-design.md` stops it, asked twice |
| The guard | Every contributor's article | Today's tests stay. Only the question about the byline changes |
| Deleting permanently | Every article | Only contributors' once-public texts skip the archive |

## Assumptions & Open Questions

None.
