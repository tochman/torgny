# Observability Setup — Questions

What is deployed: a static SPA on Netlify (https://torgny.netlify.app) and a Supabase project (`hjhroetozxwromefmsde`) with the `articles` table and the `articles` edge function. No NFR or infrastructure design exists (express plan), and the requirements set no availability or latency targets. Nothing monitors the site today beyond the smoke test that runs on each deploy.

## Q1. [Operations engineer] What service level should we hold the site to?

A. 99.5% of checks succeed over a 30-day rolling window; the function answers within 1,000 ms at the 95th percentile (recommended for a pre-launch site)
B. 99.9% over 30 days; 500 ms at the 95th percentile
C. No formal target yet: track the signals, alert only on outright failure
X. Other (please specify)

[Answer]: A

## Q2. [Operations engineer] What should watch the site between deploys?

A. A scheduled GitHub Actions check every 15 minutes, reusing the smoke checks, that opens (or updates) a GitHub issue when the site or the function fails. Free, and lives in this repository.
B. An external uptime service (for example UptimeRobot or Better Stack) that you set up; I write down what it should check
C. Both
X. Other (please specify)

[Answer]: A

## Q3. [Operations engineer] Should browser errors from readers be collected?

A. Not yet: rely on Supabase function logs and the scheduled check; revisit before launch
B. Yes, add Sentry to the frontend now (adds a dependency and needs a Sentry project and DSN)
X. Other (please specify)

[Answer]: A

## Q4. [Operations engineer] Where should alerts reach you?

A. GitHub: a labelled issue assigned to the repository owner (GitHub emails you about it)
B. Email or Slack through an external service you configure
X. Other (please specify)

[Answer]: A
