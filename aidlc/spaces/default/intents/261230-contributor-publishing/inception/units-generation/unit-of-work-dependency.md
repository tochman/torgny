# Dependencies Between the Units (US-0201)

What each unit needs, from `components.md`, `decisions.md`, `requirements.md` and `stories.md`. The units are described in `unit-of-work.md`. This says what is possible. The order is chosen in Delivery Planning.

## The Units and What They Need

```yaml
units:
  - name: u1-first-slice
    depends_on: []
  - name: u2-getting-in
    depends_on: [u1-first-slice]
  - name: u3-decisions
    depends_on: [u1-first-slice]
  - name: u4-writing-and-pictures
    depends_on: [u1-first-slice, u3-decisions]
  - name: u5-after-the-decision
    depends_on: [u3-decisions]
  - name: u6-leaving-and-personal-data
    depends_on: [u2-getting-in, u4-writing-and-pictures, u5-after-the-decision]
```

```mermaid
flowchart LR
  U1["U1 First slice"]
  U2["U2 Getting in"]
  U3["U3 Decisions"]
  U4["U4 Writing and pictures"]
  U5["U5 After the decision"]
  U6["U6 Leaving and personal data"]
  U1 --> U2
  U1 --> U3
  U1 --> U4
  U3 --> U4
  U3 --> U5
  U2 --> U6
  U4 --> U6
  U5 --> U6
```

Text fallback: an arrow goes from what is needed to what needs it. U2 and U3 need U1. U4 needs U1 and U3. U5 needs U3. U6 needs U2, U4 and U5. There is no circle.

| Unit | Needs | Why |
|---|---|---|
| U2 | U1 | Extends the invitation, the codes and the sign-in |
| U3 | U1 | Decides about texts that U1 submits |
| U4 | U1 | Adds pictures to the page for writing |
| U4 | U3 | The list shows states that decisions lead to, a returned text can be deleted, and a picture opens when its text is published |
| U5 | U3 | The e-mails tell about decisions, and only a published or scheduled text can be taken down |
| U6 | U2 | The state "invited" depends on the terms, and accounts for people who already had one must not be deleted |
| U6 | U4 | Pictures are deleted together with texts, with the order for deletion from U4 |
| U6 | U5 | Removing access and deleting for good change a text that was taken down. The alert is added to the same check |

U3 and U5 also use what U1 builds. U5 gets it through U3.

## Where the Units Meet

| What | Built in | Used in | How |
|---|---|---|---|
| Who is this, and may they write now | U1, extended in U2 and U6 | All | Asked in the database at every call |
| The contributor's text and its state | U1, extended in U3 and U5 | U3, U4, U5, U6 | Database functions. Only the contributor's part changes the state |
| What happened to an article | U3, extended in U5 | U3, U5 | Told in the same database step |
| The record of decisions | U3 | U4, U5, U6 | Read by both sides |
| Sending an e-mail | U1 directly, U5 with a queue | U2, U5, U6 | Shared server code |
| From when a profile is visible | U3 | U5, U6 | A time on the profile |
| Which pictures a version uses | U4 | U6 | Asked at each request for a picture |
| Fields and dialogs for writing | U1, extended in U4 | U3, U4, U5 | Shared parts of pages |

## What Can Be Built at the Same Time

- U2 and U3 have no arrow between them, so they can be built at the same time after U1. U2 can also be built beside U4 and U5.
- U4 and U5 can be built at the same time after U3. Both change "Mina texter" and the functions for a contributor's text, so putting them together takes some work.
- U6 comes after all the others.

The work is set to build one unit at a time, so this matters only if that is changed.

## The First Slice

U1 needs nothing and every other unit builds on it, so it always comes first. It runs from start to end without the others: a person is invited, chooses a password, signs in, saves and submits, and an editor reads the text. It uses the real sign-in, database and server functions, not stand-ins. It is tried in CI, where the database can run. No automatic test sends a real e-mail, so the test reads the link from the message that would have been sent.

## Assumptions & Open Questions

None.
