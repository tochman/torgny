# Deployment Execution: questions

Where the release stands, 2026-12-16:

- **Tests:** CI run 49802062388 on draft pull request 26 passes everything. The only changes since then are records and the story's status.
- **Database migration:** one, `20261222090000_party_attitudes.sql`. Its tests pass on a real Supabase in CI.
- **After the release:** no draft can be written until the product owner has the right to change the attitudes and has saved all eight. Readers see no difference.
- **Release window:** none needed. The site stays up during the release, and no draft is being written.

## Q1. [Product owner] Release

Merging pull request 26 deploys to production. Release it now?

A) Release: commit and push the latest records, merge pull request 26, follow the release and check the live site
B) Not now: the pull request stays a draft
X) Other (please specify)

[Answer]: A
