# Delivery Planning Questions

Most of the plan follows from what you have decided: the thin slice from start to end is built first, nothing may wait for a later release, everything goes live in one deploy, and the parts are built one at a time by AI agents. No scoring model is needed, since the dependencies leave little to choose between. Two things need an answer from you.

## Q1. [Delivery lead] Tests of the database while the work goes on

Database tests cannot run on this computer, only on GitHub. Without them, nobody knows that a part works when it is finished. The practices say that a pull request may be opened early as a draft, but you decide when a branch is pushed.

A. I make one branch for the work and save each part there. When the first part is ready for testing I push it as a draft pull request, and I push again when tests are needed. Nothing is deployed, and nothing is merged until you say so (suggested)
B. I ask you before each push
C. Nothing is pushed until all six parts are built. Mistakes in the database are then found late
X. Other (please specify)

[Answer]: A

## Q2. [Legal adviser] The lawyer who checks the terms for contributors

The terms and the new privacy policy must be checked and approved before contributors are let in. The proposals are written in part 2 (the terms) and part 6 (the policy). A check can take weeks, so it matters when it begins.

A. You send the terms to a lawyer as soon as part 2 is ready, while the rest is built (suggested)
B. You send the terms and the policy together when everything is built. The release then waits for the answer
C. The release goes out when it is built, but nobody is invited until the lawyer has answered. The terms are then public before they are checked, which changes AC6.3.4
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

None.
