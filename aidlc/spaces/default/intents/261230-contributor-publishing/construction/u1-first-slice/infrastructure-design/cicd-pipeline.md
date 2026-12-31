# From Code to the Live Site: First Slice (U1)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design.

**The slice is not released by itself.** It is tested on the draft pull request for the whole work, and reaches the live site together with the other five parts. The release steps below are written now, so that they are tested and reviewed with the code they belong to.

## On the Pull Request

All four jobs run for each push to the draft, as today. It takes about 7 minutes.

| Job | What is new | Stops the work if |
|---|---|---|
| Lint, types, unit tests, build | Tests of `access`, the shared password and link code, and the new pages | Something fails, or less than 80% of the lines in `src/` are covered |
| Cypress | The new pages in both languages, with accessibility and narrow screens. Two tabs with two people | Something fails |
| Lighthouse | Nothing | A public page is slower than today's limits |
| Database tests | One pgTAP file for the slice, and one test of the whole chain | Something fails |

## The Test of the Whole Chain

It is a file beside `feed.integration.test.ts` and works the same way (ND R-02).

1. The logic of `access` runs in the test's own process, against the real database and the real account service in CI. Its `fetch` to Resend is a stand-in that keeps the e-mail.
2. An editor invites. The test reads the link from the e-mail, chooses a password, signs in, saves a draft and submits it. The editor sees it in Inkommet and opens it.
3. **The first thing the test proves** is that an account can be made and used while open sign-up is closed (ADR-003). It is written before the rest is built. If it fails, the work stops and the decision is made again.
4. The real function is also called over the network: a link that does not exist gives `invalid`, and an invitation without a sign-in is refused. That shows that the function starts and is connected.
5. A new link is used while the call with the earlier one is still running, and both orders leave the person with a working account (ND R-01).

This replaces the line in `contract-summary.md` about a setting for the address of the mail service. No such setting is made, so nothing in production can send links or the key elsewhere.

**What the chain does not cover:** that a real e-mail reaches an inbox. That is tried with one test person after the release.

## The Test That Articles Are Closed (ND R-03)

- Each function is called with values that work on an ordinary article, and first tried on one. Only then is it called on the contributor's article. A refusal there is then known to come from the protection.
- A trigger in the database also refuses every change by an editor to a contributor's article that is waiting, as `refuse_archived_change` does for archived ones. A function that was forgotten can then not write.
- In U3 the decisions get their own way past the trigger.

## The Release

The order is today's: database, functions, site, and then the checks. These lines are added to `ci.yml`:

| Step | Addition |
|---|---|
| Deploy edge functions | `access`, by name |
| Check after the release | `access` refuses an invitation without a sign-in with 401 and its own word, `refused` |
| Check after the release | `access` answers `invalid` to a link that does not exist |
| Check after the release | `contributor_texts` is refused without a sign-in, as for `editorial_list` today |

## What Must Be True Before the Merge

| Check | Who |
|---|---|
| **It is settled what a contributor's account can do in Fulcrum** | You, or me if you let me read its access rules |
| The daily limit at Resend is known | You |
| The live rules for passwords are looked up and are not stricter than ours | You, or me with your permission |
| All four jobs are green | GitHub |
| You say that it may be merged | You |

## Going Back

| Step | How | What happens to contributors |
|---|---|---|
| 1. The site | The earlier version in Netlify | They cannot get in. Nothing they wrote is lost |
| 2. The functions | The earlier commit is deployed. `access` can stay, since nothing calls it | None |
| 3. The database | Is not taken back. A fault is corrected with a new migration | None |

The changed contact form uses the shared code for e-mail, so its own check after the release also shows that sending still works as far as its table. The form's tests must pass unchanged.

## Secrets

No new secret. The keys to Supabase and Netlify are given to single steps, as today, and no test on the pull request gets a live key.

## Assumptions & Open Questions

- [assumption] The local account service in CI refuses open sign-up in the same way as the live one, when the setting in `config.jsonc` says so. The first test looks at that too.
