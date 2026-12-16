# Deployment Execution: questions

Where the release stands, 2026-12-16:

- **Tests:** CI run 49700820530 on draft pull request 14, commit c033bb0, passes everything. The only changes since then are records.
- **Database migration:** one, `20261218090000_analysis_review.sql`. Its tests pass on a real Supabase in CI.
- **Riksdagsmonitor's feed:** live, with two analyses received.
- **Release window:** none needed. The site stays up during the release.

## Q1. [Product owner] Release

Merging pull request 14 deploys to production. Release it now?

A) Release it: commit and push the latest records, merge pull request 14, follow the release and check the live site
B) Not now: the pull request stays a draft
X) Other (please specify)

[Answer]: A
