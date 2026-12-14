# Deployment Execution — Questions

Nothing from this work is committed yet. `origin/main` has 15 newer commits: 14 `.thadeus` syncs and "Clarify variation of orange editorial graphic motif" (`docs/design/visual-identity.md`), which asks for the orange slash to vary in direction, angle, width, placement and crop between images, to appear as a band, wedge, frame or underline as well as a diagonal, and not to appear in every image. The image treatment as built always draws one diagonal band (its position varies by image), so it does not yet follow that note.

## Question 1
How should the new orange-motif guidance be handled?

A) Adapt before deploying: the treated image picks, per image and stable across visits, one of several shapes (diagonal slash at varying angle and width, horizontal or vertical band, corner wedge, frame edge, or no orange at all), keeping it off faces; then re-run the tests and deploy.
B) Deploy as built now, and adapt the motif in a follow-up change.
X) Other (please specify)

[Answer]:

## Question 2
How should this work reach production? A push to `main` runs the checks and then deploys automatically.

A) Push to main: rebase onto `origin/main`, commit the app changes and the `aidlc/` records (not `.thadeus/`), push, watch the pipeline and the smoke check.
B) Branch and pull request: commit on a branch and open a PR; the checks run and production deploys when you merge.
C) Commit locally only: no push and no production change yet.
X) Other (please specify)

[Answer]:
