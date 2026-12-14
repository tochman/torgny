# Deployment Log — Implement the Torgny design

Environment: production (Supabase project `hjhroetozxwromefmsde`, Netlify site `torgny`, https://torgny.netlify.app). All times 2026-12-14, UTC.

## Before deploying

- **Orange motif [Q1]:** `docs/design/visual-identity.md` gained a section on varying the orange motif (commit `1b0c697`). The image treatment was changed before deploying: each image gets one of ten shapes (slashes at different angles and widths, horizontal or vertical band, corner wedges, frame edge, underline) or none, stable per image; portraits only get lower-edge shapes. Article images vary by slug, so a repeated photo does not repeat its shape. Unit tests 163/163, Cypress 44/44, Lighthouse thresholds met.

## Release 1: pull request #2 [Q2, Q3]

| Time | Event |
|---|---|
| ~19:26 | Branch `feature/torgny-design`: commits `29f7b6a` (app) and `18f244f` (records); PR #2 opened |
| ~19:29 | PR checks green: lint/type/unit/build, Cypress, Lighthouse, pgTAP (first run of the database suite; all passed) |
| ~19:30 | PR #2 merged (merge commit `7376382`) |
| ~19:30 | Netlify's own Git build of the merge published production without the `VITE_SUPABASE_*` values (see Incident) |
| ~19:32 | CI run 49373331350 on `main`: all gate jobs green; deploy applied `20261215090000_content_model.sql` and `20261215090100_sample_content.sql`, deployed `articles`, published to Netlify (19:33), smoke check passed |

## Incident: Netlify publishing broken builds

- **What:** the Netlify site was linked to the GitHub repository (since about 15:36) with builds on. Every push to `main`, including the frequent `.thadeus` sync commits, triggered a Netlify build that was published as production. Those builds had no `VITE_SUPABASE_*` values, so the published site failed on load, and each one replaced the pipeline's working deploy. The pipeline's smoke check ran against its own deploy before Netlify's build replaced it, so it did not catch this. The person saw the error on the live site.
- **Fix 1 (at the person's request):** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (public values) set on the Netlify site, so Netlify builds work.
- **Fix 2 [Q4]:** Netlify's own builds turned off (`stop_builds: true`). Only the GitHub pipeline, after all checks and the database migration, publishes production. Pull request previews no longer build.
- **Not lost:** no data was affected; the backend was healthy throughout.

## Release 2: pull request #3 (layout fix) [Q5]

Checking the live homepage with production content showed the Notis, EU-monitor and Big Question standfirsts running into their images, and the desktop grid too narrow between 1100 and 1279 px.

| Time | Event |
|---|---|
| ~19:45 | Commit `4701112` on `feature/torgny-design`: cards use grid columns, long words hyphenate, desktop layout from 1280 px; PR #3 opened |
| ~19:48 | PR checks green |
| ~19:49 | PR #3 merged (merge commit `fe3a2f7`) |
| 19:51 | CI run 49376607953: all jobs green, deploy and smoke check passed; published deploy is the pipeline's |

## Result

Production runs the new design, content model and function. Verified from outside the pipeline: see `smoke-test-results.md` and `health-check-report.md`.

## Follow-ups

- Contract step: drop `articles.author_name` and the `author_name` field in the function's `get` response (see `deployment-pipeline/deployment-strategy.md`).
- If pull request previews are wanted again, re-enable Netlify builds for deploy previews only, never for `main`.
