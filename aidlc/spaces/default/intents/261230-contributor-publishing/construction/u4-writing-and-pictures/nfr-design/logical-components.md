# The Parts and What Happens When One Fails: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Parts

| Part | Where it runs | New here | If it fails |
|---|---|---|---|
| Contributor pages | Browser | Pictures, preview, delete, the whole list | What is written stays |
| Article page and Skribenter | Browser | Contributors' pictures, another profile | As before |
| The article view | Browser | One question about addresses | It is tested with every public page |
| The storage `contributor-pictures` | Supabase Storage | All of it | No pictures. Texts work |
| Rules for pictures | Database | Which version uses what, who may open and add | Too strict: pictures are missing. Nothing opens by mistake |
| `pictures` | Server function | Pictures for readers, and the cleaning | Articles show descriptions |
| Texts | Database | Delete, three more fields in the answers | Nothing is changed |
| The guard | Database | One deletion that is allowed | The deletion is refused as a whole |

## How They Are Connected

```mermaid
flowchart LR
  C[Contributor pages] -->|room, submit, delete| D[(Database)]
  C -->|add and fetch| S[(Contributor pictures)]
  E[Article page] -->|fetch| S
  S -->|may this person| D
  R[Reader] -->|/bilder/| N[Torgny's address] --> P[pictures]
  P -->|is it public| D
  P -->|the file| S
  J[Every night] -->|clean| P
```

In text: contributors ask the database whether there is room, and add and fetch pictures in the storage. Editors fetch them there too. The storage asks the database each time. Readers ask Torgny's own address, which passes the question on to the function `pictures`. It asks the database whether the picture is public, and gets the file from the storage. Every night a job asks the same function to delete files that nothing uses.

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| Supabase Storage | Fulcrum, and Torgny's open storage | The rules name one storage. The limiting rules let all others through |
| The article view and the part for pictures | Every public page | A default that changes nothing, and today's tests |
| The check before publication | Every article | Only addresses under /bilder/ are treated in a new way |

## Assumptions & Open Questions

None.
