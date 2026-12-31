# Build Plan: contributors write for Torgny (US-0201)

The order in which the six units are built. Each is one Bolt, which is one round of design, building and testing that ends in something that runs. The plan builds on `requirements.md`, `stories.md`, `mockups.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md` and `team-practices.md`.

**In short.** The units are built one at a time, from U1 to U6, on one branch. Each has its own design, a code plan that you approve, and tests. Everything goes live in one deploy when all six are done and the texts are approved.

| Bolt | Unit | What | Size | Needs | Thin slice first |
|---|---|---|---|---|---|
| 1 | u1-first-slice | First slice | XL |  | Yes |
| 2 | u2-getting-in | Getting in | M | U1 |  |
| 3 | u3-decisions | Decisions | XL | U1 |  |
| 4 | u4-writing-and-pictures | Writing and pictures | L | U1, U3 |  |
| 5 | u5-after-the-decision | After the decision | L | U3 |  |
| 6 | u6-leaving-and-personal-data | Leaving and personal data | L | U2, U4, U5 |  |

## How Each Bolt Works

1. Design: functional design, quality requirements, their design, and infrastructure. All for that unit alone.
2. A code plan, which you approve before anything is written.
3. Building and testing one layer at a time, from the database to the page.
4. A push to the draft pull request. All tests run there, also those that need a database.
5. When everything is green, you get the result to approve, and the next Bolt begins.

**The branch.** One branch, `us-0201-contributor-publishing`, is made from the newest `main` on GitHub when U1 is built. Local `main` is behind, so it is updated first. If `main` changes meanwhile, it is merged into the branch, not the other way round.

**You have allowed** pushes to a draft pull request while the work goes on. Merging needs a yes of its own.

## Bolt 1: First slice

**Unit:** U1, `u1-first-slice` (the walking skeleton: the smallest version that runs the whole way)

**What you can see when it is done:** An editor invites a person. The person chooses a password from the link, signs in, saves a draft and submits it. An editor reads it under Inkommet.

**What it proves:** That the real sign-in, database, server functions and pages work together, and that a contributor and an editor never see each other's pages.

**Done when**

- The test of the whole chain passes in CI, with a stand-in for the e-mail service
- A visitor, another contributor, a removed contributor and a Fulcrum user are refused in every new function
- An interrupted choice of password can be finished with the same link
- No existing `editorial_*` function gives an editor a draft
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Contract Design R-01, R-06, R-07 (the invitation), R-10 (the check after locking)
- Units Generation R-02, R-03, R-04

## Bolt 2: Getting in

**Unit:** U2, `u2-getting-in`

**What you can see when it is done:** A new contributor reads and accepts the terms before writing. Somebody who has forgotten the password gets a new one. A person with a Fulcrum account signs in with the password they have.

**What it proves:** That people get in without help from an administrator, and that nothing changes for them in Fulcrum.

**Done when**

- Nobody can write before the newest terms are accepted, and an unsaved text survives the question
- Asking for a password gives the same answer for every address
- A person with an existing account gets in, and the account is unchanged
- The terms are ready to send to a lawyer
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Contract Design R-02
- Units Generation R-05

## Bolt 3: Decisions

**Unit:** U3, `u3-decisions`

**What you can see when it is done:** An editor changes a submitted text and publishes it. The article and the new profile appear for readers at the same moment. Another text is returned with a comment, and a third is declined.

**What it proves:** That two people can work on the same text without anything being lost or published by mistake.

**Done when**

- Every row in "Who Holds the Text" that belongs to this part has a test
- When two people act at once, the first counts and the other is told
- A profile is in no public answer before the first text is public, also with two texts that have set times
- Articles that do not come from contributors work as before
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Domain Design R-03, R-04, R-07
- Contract Design R-03, R-04, R-08 (corrections and events)

## Bolt 4: Writing and pictures

**Unit:** U4, `u4-writing-and-pictures`

**What you can see when it is done:** A contributor adds pictures, previews the text and submits it. A visitor who has the address of a picture is refused until the text is published.

**What it proves:** That pictures stay closed until the text is public, without making the site slower.

**Done when**

- A picture is refused for a visitor, another contributor and a removed contributor until the text is public
- Pages with such pictures stay within 2.5 seconds and 0.1
- A deleted draft leaves neither article nor picture files behind
- Link previews show the picture
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Domain Design R-01 (deleting by the contributor)
- Contract Design R-05, R-07 (the list)

## Bolt 5: After the decision

**Unit:** U5, `u5-after-the-decision`

**What you can see when it is done:** An editor takes down a published text. The contributor gets an e-mail, finds the text as a draft with its pictures, changes it and submits it again. It is published at the same address.

**What it proves:** That a text can go back and forth, and that an e-mail service that is down stops nothing.

**Done when**

- Every decision sends one e-mail in the right language, and a correction sends none
- An e-mail that fails is tried again, and an old one raises an alert
- A text that was taken down or archived comes back with its pictures, and they are closed for readers
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Domain Design R-05, R-08
- Units Generation R-01
- Contract Design R-07 (the message), R-08 (the e-mails)

## Bolt 6: Leaving and personal data

**Unit:** U6, `u6-leaving-and-personal-data`

**What you can see when it is done:** An editor removes a contributor who is signed in, and the next thing they do is refused. With the clock moved forward in a test, the texts, the pictures, the address and the account are deleted, but not the account of a Fulcrum reader.

**What it proves:** That Torgny keeps what it promises in the terms and the policy.

**Done when**

- Every time in the policy has a test
- A Fulcrum account is never deleted, also when Fulcrum's tables cannot be found
- A text that is submitted just as access is removed does not slip through
- The policy is ready to send to a lawyer
- The shared rules in `unit-of-work.md` are met, and all checks are green

**Open findings that it settles**

- Domain Design R-01 (deleting by age), R-06, R-09
- Contract Design R-09, R-10
- Refined Mockups R-14

## The Release

After Bolt 6, all tests are run together. The release needs:

- your approval of the terms and the policy (changed by the product owner 2026-12-31: a lawyer's answer is no longer needed first, and the texts are reviewed in late January 2027)
- your yes to merging the pull request, which deploys once
- a check of the live site, and then one invited test person who goes the whole way

Real contributors are invited only after that. If something is wrong, the site is taken back first and then the server functions. The database is corrected with a new change.

## Assumptions & Open Questions

None.
