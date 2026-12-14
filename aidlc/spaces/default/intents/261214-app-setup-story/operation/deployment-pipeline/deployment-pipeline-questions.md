# Deployment Pipeline — Questions

Context: `.github/workflows/ci.yml` already runs checks, e2e and database tests on every PR and push. A push to `main` then deploys straight to production: Supabase migrations and the `articles` function, then the Netlify site. It runs in a GitHub `production` environment. There is no staging environment and no check after deploy.

## Q1. [Release engineer] Which environments should a change pass through?

A. Production only, deployed on every merge to `main` (as built now)
B. Netlify deploy previews for each pull request, then production on merge to `main`. Previews read the production Supabase project, which only exposes published articles.
C. A separate staging Supabase project and Netlify site deployed on merge, then a manual promotion to production
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] Should a production deploy wait for a person to approve it?

The deploy job already runs in a GitHub `production` environment, so this can be switched on in GitHub settings without code changes.

A. No: a merge to `main` is the approval
B. Yes: require a reviewer on the GitHub `production` environment before the deploy job runs
X. Other (please specify)

[Answer]: A

## Q3. [Release engineer] Should the pipeline check the live site after deploying?

Without a check, a deploy can succeed while the site is broken, for example because of a wrong `VITE_*` secret.

A. Yes: add a smoke step that loads the deployed home page and calls the `articles` function, and fails the run if either is broken (recommended)
B. No smoke check for now
X. Other (please specify)

[Answer]: A
