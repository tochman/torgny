# Deployment Execution Questions: compare and restore article versions (US-0609)

## Q1. [Release] When to merge and deploy

Merging pull request #31 into `main` sends US-0609 to production through the existing pipeline. All CI checks on the pull request pass.

The deploy includes one database migration, which adds one read-only function, and the new site code. No existing table, row or function changes, so the site that is live now keeps working while the migration runs.

A. Now: I merge pull request #31, watch the deploy, and check the live site
B. Later: you merge it yourself when it suits you, and I check the live site afterwards
X. Other (please specify)

[Answer]: A

## Q2. [Product] What happens to the story after the deploy

The only criterion that is left in US-0609 is about linked language versions, which US-0103 (Connect translated versions) builds.

A. Move that criterion to US-0103 and set US-0609 to deployed
B. Keep US-0609 in progress until US-0103 is built
X. Other (please specify)

[Answer]: A
