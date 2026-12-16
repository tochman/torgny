# Deployment Execution: questions

Where the release stands, 2026-12-16:

- **Tests:** CI run 49782438936 on draft pull request 24 passes everything, with the speed check on its second attempt. The only changes since then are records.
- **Database migration:** one, `20261220090000_analysis_languages.sql`. Its tests pass on a real Supabase in CI.
- **What readers see:** nothing new until an analysis is published in both languages. At the last release, earlier on the same day, no analysis was published.
- **Release window:** none needed. The site stays up during the release.

## Q1. [Product owner] Release

Merging pull request 24 deploys to production. Release it now?

A) Release it: commit and push the latest records, merge pull request 24, follow the release and check the live site
B) Not now: the pull request stays a draft
X) Other (please specify)

[Answer]: A
