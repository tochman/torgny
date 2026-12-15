# Deployment Execution: questions

Checks before the release, 2026-12-15 about 09:03 UTC:

- **Tests:** all CI jobs pass on pull request 6 (run 49502316018, commit 661410c), and it can be merged without conflicts.
- **Database migration:** one, `20261215120000_finish_partial_stories.sql`. It only adds or widens, and its tests pass on Supabase.
- **Services:** the live site answers and the production monitor passes.
- **Release window:** none needed. The site stays up during the deploy, which takes about 4 minutes.

## Question 1

Merging pull request 6 deploys to production. How should it be released?

A) Merge it now: add the latest AI-DLC records to the pull request, wait for CI, merge, follow the deploy and check the live site
B) I'll merge it: the person merges, and the live site is checked afterwards
C) Not now: the pull request stays open
X) Other (please specify)

[Answer]: A
