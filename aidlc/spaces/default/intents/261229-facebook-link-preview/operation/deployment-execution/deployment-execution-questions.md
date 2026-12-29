# Deployment Execution Questions: the preview of links shared on Facebook (US-0002)

Checked before the question: CI is green on pull request #40 (run 52489135247), and it can be merged without conflicts. There is no new database migration and no change to a server function. The latest scheduled check of the site is green. The pull request also holds the invitation page (US-0213), and the product owner has chosen to deploy both together.

## Q1. [Release] When should pull request #40 be merged and deployed?

Merging into `main` starts the deployment to production.

A. Now
B. Later
X. Other (please specify)

[Answer]: A
