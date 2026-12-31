# From Code to the Live Site: Getting In (U2)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design.

**This part is not released by itself.** It is pushed to the same draft pull request as the first slice and reaches the live site with the other parts.

## On the Pull Request

The four jobs are the same.

| Job | What is new | Stops the work if |
|---|---|---|
| Lint, types, unit tests, build | Tests of `forgot`, the two e-mails, the terms, the pages, and saving after no answer. The version of the terms in the code is compared with the one in the migration | Something fails, or less than 80% of the lines in `src/` are covered |
| Cypress | The terms, the covering dialog, the form for a forgotten password and the public page, in both languages | Something fails |
| Lighthouse | Nothing. The front page must not load the terms, which a unit test looks at | A public page is slower than today's limits |
| Database tests | A pgTAP file for this part. The first slice's file is changed where a password no longer makes somebody active | Something fails |

## The Test of the Whole Chain

It is added to `contributorWriting.integration.test.ts`, with the same stand-in for the mail service.

1. **First of all: what happens to earlier sign-ins when the server sets a password.** A person signs in, the server sets a new password, and the test tries to renew the sign-in. The answer decides whether the server must end them itself (ND R-01). It is written and run before the rest is built.
2. An invited person chooses a password, cannot save, accepts the terms and can save.
3. A person with an account like one from Fulcrum is invited, gets the other e-mail, signs in with the old password and accepts. The account is the same before and after.
4. An account with the same kind of address, but without an invitation, gets no access.
5. An editor and a contributor forget their passwords and choose new ones.
6. The address of an account is changed. The old address gives no e-mail (NFR1.16), and a link that was sent to it stops working (NFR1.18).
7. Two links for the same editor are used at the same moment. One password is set.
8. A new version of the terms comes while somebody writes. Saving is refused, and works after accepting.
9. The real function is called over the network with an address that nobody has, and answers `received`.

## The Release

| Step | Addition |
|---|---|
| Before the deploy | **The deploy stops if the terms are still marked as a proposal.** The mark is a line in the file with the text, and it is taken away when you have approved it |
| Check after the release | `/skribentvillkor` opens with its own title |
| Check after the release | `tool_me` and `contributor_accept_terms` are refused without a sign-in |

`forgot` is not called on the live site by any check. The test person tries it after the release.

## What Must Be True Before the Merge

This is added to the list in the first slice's `cicd-pipeline.md`.

| Check | Who |
|---|---|
| A lawyer has answered about the terms, and you have approved them in both languages | You |
| The version has the date of the release, in the code and in the database | Me. A test compares them |
| It is known how Fulcrum makes accounts, together with the question about what an account can do there | You, or me if you let me look |
| Live settings are looked up: changing an address must be confirmed, which ways to sign in are on, and how long a sign-in lasts | You, or me with your permission |

## Going Back

As in the first slice: the site first, then the functions, and the database stays. Without its pages, nobody meets the terms.

## Assumptions & Open Questions

- [assumption] The version of the terms may be changed in the migration until it has been released, since no live database has it before that.
