# Deployment Execution — Questions

Pre-deployment findings (2026-12-14):
- Local gates pass (Build and Test): build, lint, type check, 44 unit tests at 99.41% lines, 6 Cypress tests.
- The pgTAP database tests and the migration have never run against a real Postgres. They first run in the CI `database` job.
- The GitHub CLI is signed in as the repository owner. No Actions secrets are set, and there is no `production` environment yet (GitHub creates it on the first deploy job).
- The Supabase CLI is signed in, and the org has 3 projects. None is for Torgny.
- Netlify: a CLI config exists, but listing sites failed, so the sign-in is unconfirmed.
- Local `main` is 2 commits behind `origin/main` (`chore: sync .thadeus`). Nothing from this work is committed.

## Q1. [Release engineer] Where should the production Supabase project come from?

A. I create a new project `torgny` in your Supabase org, region North EU (Stockholm), with a generated database password stored only as a GitHub secret. A new project may add to your Supabase bill, depending on the org's plan.
B. You create the project yourself and give me its project reference
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] Where should the Netlify site come from?

A. I create a site named `torgny` with the Netlify CLI (you may need to sign in with `npx netlify-cli login` first)
B. You create the site yourself and give me its site ID
X. Other (please specify)

[Answer]: A

## Q3. [Release engineer] How should this work reach GitHub?

A. Rebase local `main` onto `origin/main`, commit the app and the `aidlc/` and `.claude/` records (not `.thadeus/`, which your sync owns), set the GitHub secrets, and push to `main`. That runs the pipeline and deploys to production.
B. Commit on a branch and open a pull request. CI runs every check without deploying, and production deploys when you merge.
C. Commit locally only, with no push and no cloud changes yet
X. Other (please specify)

[Answer]: A
