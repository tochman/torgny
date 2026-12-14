# Observability Setup — Questions

The service level, alert routing and the choice not to collect browser errors were decided in the app setup work (`261214-app-setup-story/operation/observability-setup/`) and stay unchanged: 99.5% of checks succeed over 30 days, function p95 under 1,000 ms (NFR4), alerts as GitHub issues. NFR8 rules out analytics or tracking scripts, so there is no real-user monitoring.

## Question 1
The 15-minute production monitor checks only the home page shell, the article route and the function's `list` action. Should it also cover what this release added?

A) Add the new parts: also call the function's `home`, section and `contributor` actions, and load `/eu` and a contributor page; measure latency on `home`, the heaviest action
B) Keep the current checks
X) Other (please specify)

[Answer]: A

## Question 2
The 2026-12-14 incident (a Netlify build without the Supabase values) passed every page check, because the server still returned the empty app shell. How should the monitor catch a site that loads but cannot reach its backend?

A) Check the app renders: load the homepage in a headless browser and require a headline
B) Check the bundle's address: fetch the live JavaScript and require the production Supabase address in it
C) No extra check
X) Other (please specify)

[Answer]: A
