# Deployment Execution Questions: who runs Torgny, and how to get in touch (US-1007)

Checked before the question: CI is green on pull request #42 (run 52627906331, commit d07cfd8), and nothing but usage statistics has changed on `main` since. There is no database migration and no change to the functions. The latest scheduled check of the live site is green (run 52685923058, 2026-12-30).

## Q1. [Release] When should pull request #42 be merged and deployed?

Merging into `main` starts the deployment to production.

A. Now
B. Later
X. Other (please specify)

[Answer]: A
