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

## Q4. [Release engineer] Are the three things only you can do finished?

Progress so far: the Supabase project `torgny` (ref `hjhroetozxwromefmsde`, eu-north-1) is created. `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set as GitHub secrets. The work is committed locally on `main` (674fcb5) on top of `origin/main`, and not pushed. Three steps need your own accounts:
1. Sign in to Netlify: `npx netlify-cli@26.2.0 login`
2. Create a Supabase personal access token for CI (Dashboard → Account → Access Tokens) and store it with `gh secret set SUPABASE_ACCESS_TOKEN --repo tochman/torgny`
3. Create a Netlify personal access token (User settings → Applications) and store it with `gh secret set NETLIFY_AUTH_TOKEN --repo tochman/torgny`

After that, I create the Netlify site, set `NETLIFY_SITE_ID`, push to `main`, and watch the pipeline.

A. Done: all three are finished
B. Push anyway now; CI checks run and the deploy job fails until the secrets exist
X. Other (please specify)

[Answer]: A

## Q5. [Release engineer] The Supabase access token is not set yet. What now?

Found after "done": `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` are set as secrets on the GitHub `production` environment, so the Netlify site exists. `SUPABASE_ACCESS_TOKEN` is set neither on the repository nor on the `production` environment. Without it, the deploy job's first step (`supabase link`) fails, and nothing deploys.

A. I'll set it now (`gh secret set SUPABASE_ACCESS_TOKEN --repo tochman/torgny --env production`), then push
B. Push anyway; CI checks run and the deploy job fails until the token is set
X. Other (please specify)

[Answer]: B

## Q6. [Release engineer] The deploy is waiting only on the Supabase access token. How should we finish?

Run 49307040989 (the Supabase CLI pin, on top of cbd10e6): checks, e2e and database (pgTAP) jobs passed. The deploy job stopped at `supabase link` with "Access token not provided". Nothing was deployed.

A. I've set `SUPABASE_ACCESS_TOKEN` on the `production` environment now: re-run the failed deploy job
B. Stop here for now: record the deployment as not done and finish the stage, so I can re-run the job myself later
X. Other (please specify)

[Answer]: B
