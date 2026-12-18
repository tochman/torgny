# Deployment Execution Questions: Commons image search (US-0614)

## Q1. [Release] When to merge and deploy

Merging pull request #29 into `main` sends US-0614 to production through the existing pipeline. All CI checks on the pull request pass.

The deploy includes:
- **A database migration:** one new column, one new table and three new functions. It only adds things, so the site that is live now keeps working while it runs.
- **A new server function:** `commons-images`, which uses the existing Anthropic key.

A. Now: I merge pull request #29, watch the deploy, and check the live site
B. Later: you merge it yourself when it suits you, and I check the live site afterwards
X. Other (please specify)

[Answer]: A
