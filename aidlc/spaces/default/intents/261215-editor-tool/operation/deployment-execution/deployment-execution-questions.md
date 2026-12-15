# Deployment Execution: questions

Where the release stands, 2026-12-15:

- **Tests:** CI run 49578432373 on draft pull request 10, commit 4e466de, passes everything.
- **Database migration:** one, `20261216090000_editor_tool.sql`. Its tests pass on a real Supabase in CI.
- **Sign-up:** open in the live project when last checked. The release stops until it is closed.
- **Release window:** none needed. The site stays up during the release.

## Q1. [Product owner] Release

Merging pull request 10 deploys to production. Public sign-up must be closed in Supabase first. Release it now?

A) Sign-up is closed, release it: check the setting, merge, follow the release and check the live site
B) Not now: the pull request stays open
X) Other (please specify)

[Answer]: A
