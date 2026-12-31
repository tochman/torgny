# The Parts and What Happens When One Fails: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Parts

| Part | Where it runs | Owns | If it fails |
|---|---|---|---|
| Entrance to the tool | Browser | Who is signed in, the password page | Nobody gets in. Public pages are not affected |
| Pages for contributors | Browser | What is written and not saved | Editors are not affected |
| Pages for editors | Browser | As today, with Inkommet and access | Contributors are not affected |
| `access` | Server function | Codes, calls to accounts and e-mail | No invitations and no new passwords. Writing goes on |
| Contributor functions | Database | Access, links, texts, records | The tool for contributors stops |
| Editor functions | Database | Articles | As today |

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| Accounts | Fulcrum | Only accounts with Torgny's mark are changed. What a new account can do in Fulcrum is an open risk, see `security-design.md` |
| Number of e-mails | Fulcrum, the contact form | A limit of its own |
| The database | Fulcrum | A schema of its own. No function touches Fulcrum's |
| The code that sends e-mail | The contact form | The form's tests pass unchanged |

## How They Are Connected

```mermaid
flowchart LR
  E[Entrance] --> A[access]
  E --> D[(Database)]
  C[Contributor pages] --> D
  R[Editor pages] --> D
  R --> A
  A --> D
  A --> S[Account service]
  A --> M[Resend]
```

In text: all pages talk to the database. The entrance and the editors' pages also talk to `access`, which is alone in talking to the account service with the server's key, and to Resend.

## Used Only in Tests

CI sends e-mails to a small stand-in. Its address is a setting that `access` accepts only when it points to the same machine, such as `localhost`. A setting with any other address is ignored, so links and the key can never be sent elsewhere on the live project (NR R-05).

## Assumptions & Open Questions

None.
