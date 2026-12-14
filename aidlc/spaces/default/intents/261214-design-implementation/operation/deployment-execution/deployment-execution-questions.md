# Deployment Execution — Questions

Nothing from this work is committed yet. `origin/main` has 15 newer commits: 14 `.thadeus` syncs and "Clarify variation of orange editorial graphic motif" (`docs/design/visual-identity.md`), which asks for the orange slash to vary in direction, angle, width, placement and crop between images, to appear as a band, wedge, frame or underline as well as a diagonal, and not to appear in every image. The image treatment as built always draws one diagonal band (its position varies by image), so it does not yet follow that note.

## Question 1
How should the new orange-motif guidance be handled?

A) Adapt before deploying: the treated image picks, per image and stable across visits, one of several shapes (diagonal slash at varying angle and width, horizontal or vertical band, corner wedge, frame edge, or no orange at all), keeping it off faces; then re-run the tests and deploy.
B) Deploy as built now, and adapt the motif in a follow-up change.
X) Other (please specify)

[Answer]: A

## Question 2
How should this work reach production? A push to `main` runs the checks and then deploys automatically.

A) Push to main: rebase onto `origin/main`, commit the app changes and the `aidlc/` records (not `.thadeus/`), push, watch the pipeline and the smoke check.
B) Branch and pull request: commit on a branch and open a PR; the checks run and production deploys when you merge.
C) Commit locally only: no push and no production change yet.
X) Other (please specify)

[Answer]: B

## Question 3
Pull request #2 passed every check in CI. Merging it deploys to production. Who merges?

A) Merge it now
B) I'll merge it
C) Stop here for now
X) Other (please specify)

[Answer]: A

## Question 4
Netlify was building and publishing production by itself on every push to `main` (20 times on 2026-12-14, without the `VITE_SUPABASE_*` values until they were set), replacing the pipeline's deploys. Should Netlify stop publishing production by itself?

A) Stop Netlify's own builds; only the pipeline deploys production (pull request previews stop too)
B) Keep pull request previews, stop building `main`
C) Leave it as it is
X) Other (please specify)

[Answer]: A

## Question 5
The card-layout fix (pull request #3) passed every check in CI. Merge it now?

A) Merge it now
B) I'll merge it
X) Other (please specify)

[Answer]: A
