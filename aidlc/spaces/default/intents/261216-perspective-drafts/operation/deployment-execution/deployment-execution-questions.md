# Deployment Execution: questions

Where the release stands, 2026-12-16:

- **Tests:** CI run 49770831796 on draft pull request 22, commit c7ab23b, passes everything. The only changes since then are records.
- **Database migration:** one, `20261219090000_perspective_drafts.sql`. Its tests pass on a real Supabase in CI.
- **The feature is off after the release:** the editorial line is not approved and no key is set, so no draft can be started and readers see no difference.
- **Release window:** none needed. The site stays up during the release.

## Q1. [Product owner] Release

Merging pull request 22 deploys to production. Release it now?

A) Release it, with the feature off: commit and push the latest records, merge pull request 22, follow the release and check the live site
B) Not now: the pull request stays a draft, for example until the editorial line is approved
X) Other (please specify)

[Answer]: A
