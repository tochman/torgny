## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-30T23:45:21Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | supabase/functions/_shared/accessMail.ts > `signIn` wording, lines 62 (Swedish) and 89 (English) | An invited person who already has a Fulcrum account and has forgotten its password is told by the invitation to choose "Glömt lösenordet?" when signing in. That sends them nothing, every time: a link goes only to editors and to accounts already tied to a contributor (`supabase/migrations/20261231100000_contributor_entry.sql`, `editorial.password_address`, lines 104-119), and the account is tied only after the person has signed in and accepted the terms. The page still says an e-mail will come if the address has access. The approved design has this e-mail say "Forgotten it? Write to Torgny" (functional-design/frontend-components.md line 87, functional-spec.md line 149). `accessMail.test.ts` lines 39 and 43 require the wrong sentence, so the tests pass. The same e-mail also goes to people who chose a password through an earlier link, for whom the button does work. | Change the sentence in both languages so that it is true for both groups, for example "Forgotten it? Reply to this e-mail and we will help you", and change the two test expectations. If Torgny's own link should work for invited people with an untied account, that is a change of rule BR3.2 and needs the product owner's decision. | New |
| R-02 | Minor | supabase/migrations/20261231100000_contributor_entry.sql > `editorial.make_invitation`, `v_has_password`, lines 182-187 | An existing account whose address was never confirmed counts as "has a password", so the person gets the sign-in e-mail without a link. They can never get in with it: `account_contributor` (lines 80-84) and `password_address` both require a confirmed address. The editor sees "invited" for ever and is told nothing. The database test expects the sign-in e-mail for this case (`supabase/tests/contributor_entry.test.sql`, "BR2.2"). This matters only if Fulcrum can leave accounts unconfirmed, which is not yet known. | Settle it together with the open question of how Fulcrum makes accounts. If unconfirmed accounts can exist, write in `supabase/README.md` how an administrator confirms one. | New |
| R-03 | Minor | .github/workflows/ci.yml > deploy job, step "Check that the terms for contributors are approved", lines 147-153 | The stop for unapproved terms runs only on `main`, so the pull request is green while `TERMS_APPROVED` is still `false`. A merge in that state releases nothing, blocks every later release (also unrelated fixes) until the terms are approved or the merge is reverted, and the twice-daily monitor, which now asks for `/skribentvillkor` (`.github/workflows/monitor.yml` line 91), would report the live site as failing. | Before the merge, check that `TERMS_APPROVED` is `true`, and list this with the other things that must be settled before the merge. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| The Unit's Vitest list (`unit-test-instructions.md`, "Units and pages of this part"), run once here | PASS: 14 files, 338 tests | Agrees with the code summary |
| GitHub run 52863566989, commit 0a6cbe1 | Lint, types, unit tests and build, database tests, Lighthouse and Cypress passed; deploy skipped | The code summary says Cypress had not finished; it has since passed |
| Approved Unit check (`verification-command.txt`), run in parts because the shell here refused the single line | PASS: no uncommitted changes in the listed paths, local and upstream commit both 0a6cbe1, "Database tests (pgTAP)" SUCCESS | `git fetch` was not run, so "upstream" is the last fetched state |

### Summary

No way was found for an outsider or an editor to learn that an account exists, to get a password link for somebody else's account, to lose a text, or to accept the wrong terms, and the migration only adds to what the live site uses. The one thing to weigh before approving is that the invitation to people with an existing account points to a reset button that cannot help them.
