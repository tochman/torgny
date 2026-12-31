# The Parts and What Happens When One Fails: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Parts

| Part | Where it runs | New here | If it fails |
|---|---|---|---|
| Entrance to the tool | Browser | Shows the terms, alone or over the pages. Asks for a link | Nobody new gets in. What is written stays |
| Pages for contributors | Browser | Looks before it saves again. Terms at the foot | As in the first slice |
| Public page with the terms | Browser | All of it | Only that page. The tool has its own way to the same text |
| `access` | Server function | `forgot`, and two e-mails | No new passwords and no invitations |
| Contributor functions | Database | Versions, accepted versions, who an account belongs to | The tool for contributors stops |

## How They Are Connected

```mermaid
flowchart LR
  P[Terms, public page] --> T[Text of the terms]
  E[Entrance] --> T
  E -->|who is this, accept| D[(Database)]
  E -->|ask for a link| A[access]
  A -->|after the answer| D
  A -->|after the answer| M[Resend]
```

In text: the public page and the entrance show the same text. Accepting goes to the database. Asking for a link goes to `access`, which answers first and then asks the database and sends the e-mail.

## What Is Shared

| Shared | With | How it is protected |
|---|---|---|
| Passwords and sign-ins | Fulcrum | Only the account in the link is changed, only by the person who reads its mailbox. Both products are told in words |
| Number of e-mails | Fulcrum, the contact form | At most 10 for passwords |

## Assumptions & Open Questions

None.
