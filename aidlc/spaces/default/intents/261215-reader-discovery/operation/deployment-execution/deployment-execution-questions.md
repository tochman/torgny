# Deployment Execution: questions

Where the release stands, 2026-12-15:

- **Tests:** CI run 49523945261 on draft pull request 8 passes everything except the page speed check. The article page measured 2,778 ms against a limit of 2,500.
- **Database migration:** one, `20261215150000_reader_discovery.sql`. It only adds, and its tests pass on Supabase.
- **Contact address:** `src/app/contact.ts` still has the placeholder, so the deploy job stops at its first check.
- **Release window:** none needed. The site stays up during the deploy, which takes about 4 minutes.

## Q1. [Product owner] Contact address

Which e-mail address should the About page show? Everyone who visits the site can see it.

A) I don't have it yet: the release waits
B) Release without an address: leave out the contact section and the "Kontakt" link until there is one
X) Other (please specify)

[Answer]: X) torgny-magasin@auctum.se

## Q2. [Product owner] Article page speed

The deploy runs only when the page speed check passes. The article page failed it in CI. How should that be handled?

A) Make the fix first: load "Läs vidare" only when the reader nears the end of the article
B) Try without the fix: merge as it is. If the check fails, nothing is deployed, and other work on `main` cannot be deployed either until the check passes
C) Don't release now: the pull request stays open
X) Other (please specify)

[Answer]: A

## Q3. [Product owner] Release

Both answers above are carried out in commit 36c2b65, and CI run 49526122345 passes. Merging pull request 8 deploys to production. Release it now?

A) Merge it now: add the latest records to the pull request, wait for CI, merge, follow the deploy and check the live site
B) I'll merge it: the person merges, and the live site is checked afterwards
C) Not now: the pull request stays open
X) Other (please specify)

[Answer]: A
