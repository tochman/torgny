# Code Summary: Getting In (U2)

A contributor reads and accepts the terms before writing. Somebody who already has an account, for example in Fulcrum, is invited to sign in with the password they have. A forgotten password is replaced through a link by e-mail, for editors too. Nothing has been released.

- Branch: `us-0201-contributor-publishing`, last commit `0a6cbe1`
- Draft pull request: https://github.com/tochman/torgny/pull/44

**The full test suite was not run on this computer for the finished part. It is left to Build and Test**, as the product owner decided while this part was being built. What was run is listed below.

## Files Created

| Part | Files |
|---|---|
| Database | `supabase/migrations/20261231100000_contributor_entry.sql` |
| Database tests | `supabase/tests/contributor_entry.test.sql` |
| The terms | `src/domain/contributorTerms.ts`; `src/pages/ContributorTermsPage.tsx` with a test |
| The tool | in `src/editorial/`: `TermsToAccept.tsx` with a test, `AskForPassword.tsx` |
| Browser test | `cypress/e2e/contributor-entry.cy.ts` |

## Files Changed

| Part | Files |
|---|---|
| The function `access` | `supabase/functions/access/index.ts`; in `supabase/functions/_shared/`: `accessHandler.ts`, `accessMail.ts`, `accessRepository.ts`, each with its test |
| Calls from the tool | in `src/resources/`: `accessResource.ts` and `editorialResource.ts` with their tests, and `contributorResource.test.ts`; `src/editorial/contributorModel.ts` |
| The tool | in `src/editorial/`: `session.tsx`, `PasswordPage.tsx` and `WriteTextPage.tsx` with their tests; `sessionContext.ts`, `SignInForm.tsx`, `Dialog.tsx`, `ContributorPages.tsx`, `texts.ts` |
| The public site | `src/app/App.tsx` with its test, `src/app/navigation.ts`, `src/components/TextPage.tsx`, `src/i18n/dictionaries.ts`, `src/preview/linkPreview.ts` with its test |
| Other tests | `src/architecture.test.ts`, `src/test/editorialRender.tsx`, `cypress/support/editorialStub.ts`, `cypress/e2e/shell.cy.ts`, `supabase/tests/contributor_writing.test.sql`, `supabase/tests/contributorWriting.integration.test.ts` |
| Release and monitor | `.github/workflows/ci.yml`, `.github/workflows/monitor.yml` |
| Instructions | `supabase/README.md` |

No file was deleted. All 49 are in `source-manifest.json`.

## Main Decisions

- **The database decides about the terms**, at every save and submission. The page only shows them.
- **New terms never cost anybody a text.** If a page is open, the terms cover it as a dialog and the text stays behind. Before anything is open, only the terms are shown.
- **What is shown is what is accepted.** If the page and the database have different versions, nothing can be accepted. The page says that it must be loaded again and where to write. If a text is open, it first says to copy it.
- **An account is tied to the invitation when the terms are accepted**, never before, and only through its confirmed address.
- **`forgot` gives every address the same answer** before anything is looked up. The rest is done afterwards.
- **Earlier sign-ins are ended by the database**, in the same step as the link is used up.
- **The terms are a proposal.** `TERMS_APPROVED` is `false`, and the release stops before anything is changed until it is `true`.

## What Step 2 Showed

Both things were tried on GitHub, run 52853318581:

- Supabase there ends a person's earlier sign-ins by itself when the server sets a password: an attempt to renew one answers `refresh_token_not_found`.
- The database's owner may remove rows in `auth.sessions`. The sign-in can then not be renewed, and a new one works.

`access_finish` removes them in any case, as the plan says. Whether the live project behaves the same has not been looked up. The migration stops with an error if the database there does not allow it.

## Tests and Results

GitHub, run 52863566989, commit `0a6cbe1`:

| Job | Result | Numbers |
|---|---|---|
| Database tests (pgTAP) | Passed | 749 pgTAP tests in 20 files, 56 of them in the new file; 31 tests of the whole chain in 3 files |
| Lint, type check, unit tests, build | Passed | 1576 tests in 96 files, 95.98% of the lines |
| Core Web Vitals (Lighthouse, mobile) | Passed | Limits unchanged |
| End-to-end tests (Cypress) | Not finished when this was written, and not waited for | |
| Deploy | Runs only on `main` | |

The run before, 52863180517 for commit `5bc8083`, failed in the database job before any test: a port was already taken on GitHub's machine, as happened once in the first slice.

On this computer:

| Command | Result |
|---|---|
| This part's own list of tests | 338 tests in 14 files passed |
| `contributor-entry.cy.ts` | 7 of 7 passed |
| `contributor-writing.cy.ts` | 11 of 11 passed |
| Lint and types | Clean |
| The whole unit suite | Run once, halfway (commit `0892674`): 1531 tests passed. Not run on the finished part |

Times in the whole chain on GitHub: accepting the terms 6 ms (NFR7.18), saving 6, choosing a password 85. These are single measurements and not the 95 of 100 calls that the requirement speaks of. E-mail is a stand-in there.

Two things that failed on the way and are worth knowing:

- **Lighthouse** failed once, in run 52853318581: an article page took 2557 ms against the limit of 2500 ms, although only a database test had changed. It has passed in every later run. The limit is unchanged.
- **An older test in `session.test.tsx`** failed several times here while other programs used most of the computer. It is the first in the file and has one second for loading the tool's pages. It passed alone, in the last run here and on GitHub. The test is unchanged.

## Written but Not Run

- **The new checks in the release and in the monitor.** They run only after a merge. The scripts' syntax was checked, and the line that stops the release was tried against the file as it is today: it stops.
- **`cypress/e2e/shell.cy.ts`** has one more address, `/skribentvillkor`. It was not run here.

The SQL in `supabase/README.md` that takes away the test person is tested on GitHub, also for somebody who has accepted the terms and asked for a new password.

## Deviations from the Plan

1. **Order.** The pages for the terms, passwords and writing (steps 12 to 14) were written together, and their tests were run together. The plan has one step at a time, each with its tests.
2. **More helpers in the database**: `password_address`, `address_fingerprint` and `lock_link`. No table or column beyond the plan.
3. **`AskForPassword.tsx`** is a file of its own, which the plan does not name. It holds the form that asks for a link.
4. **Submitting has words of its own** when there are new terms: "Texten är inte inskickad än. Skicka in den igen." The design has only the words for saving, but at that point the text is saved.
5. **Accounts that sign in through a company's own service (SSO)** get no link for a password. They have no password to replace.
6. **Somebody who has never accepted any terms always must**, also when no version is marked as needed (ND R-05).
7. **An old test changed**: the first slice's test of an account that exists already is now two. One signs in with the password the person has, and one is about an account that was made after the invitation.
8. **Three tests beyond the plan's list**, since the quality requirements ask for them: accepting twice at the same moment, ten questions about a password at once, and that nothing public tells about somebody who has not accepted.

## Open Before the Release

- **The terms must be approved**, and preferably read by a lawyer. Then `TERMS_APPROVED` is set to `true`.
- **The version of the terms** is 2026-12-31, in the migration and in `contributorTerms.ts`. It can be changed to the day of the release in both, until they are released.
- **Settings in the live Supabase project** that have not been read: that a changed address must be confirmed, which ways to sign in are on, and how long a sign-in lasts. The page and the e-mail say "inom en timme".
- **What a contributor's account can do in Fulcrum**, as for the first slice.
- **That the real e-mails arrive.** The test person shows this after the release, now also with the terms and a forgotten password.
- **The privacy policy** must mention that accepted terms are saved with version and time (U6).
