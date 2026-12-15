# Deployment Execution: questions

Where the release stands, 2026-12-15:

- **Tests:** CI run 49606115603 on draft pull request 12, commit 70cd2ae, passes everything.
- **Database migration:** one, `20261217090000_source_analyses.sql`. Its tests pass on a real Supabase in CI.
- **Riksdagsmonitor's feed:** not live yet (404). The release does not depend on it.
- **Release window:** none needed. The site stays up during the release.

## Q1. [Product owner] Release

Merging pull request 12 deploys to production. It also contains the commit in pull request 11. Release it now?

A) Release it: commit and push the latest records, merge pull request 12, follow the release and check the live site
B) Not now: the pull request stays a draft
X) Other (please specify)

[Answer]: A
