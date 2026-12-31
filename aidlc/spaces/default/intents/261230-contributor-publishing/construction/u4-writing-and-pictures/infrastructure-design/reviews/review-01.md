## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T07:36:09Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u4-writing-and-pictures/infrastructure-design/cicd-pipeline.md > The Release | The existing check after each release takes the newest public article and demands that its link-preview picture is a JPEG (`.github/workflows/ci.yml`, `check_image`: the answer must be `200 image/jpeg`). With this design, a contributor's picture is linked to directly from `/bilder/` in its own kind, and the tool normally makes WebP (`src/editorial/imageFile.ts`). Once a contributor's article with a WebP main picture is the newest one, every release is marked as failed, after the site has already gone live, although nothing is wrong. That invites a needless rollback. The design does not mention this check. | Add to the release steps that the check accepts `image/webp` as well as `image/jpeg` when the preview picture comes from `/bilder/`, and keeps demanding JPEG for pictures from the image service. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u4-writing-and-pictures/infrastructure-design/cicd-pipeline.md > What Is Added to the Jobs (Lighthouse) | The Lighthouse job serves the built site locally, beside a stand-in that only answers the article function (`scripts/articles-stub-server.ts`). Nothing there answers `/bilder/`, so the local server sends the site's own page instead of a picture. The speed test would then pass without ever loading a picture. | Say that the local test setup serves a real picture file at the test article's `/bilder/` address. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u4-writing-and-pictures/infrastructure-design/cicd-pipeline.md > The Test of the Whole Chain | The function's code is run inside the test, so the function `pictures` as it is actually started (its entry file, how it reads the address, that no key is needed) is first run on the live site. The existing test for invitations also calls the real local function. | Add one call to the real local `pictures` function in CI: a made-up picture address answers 404 with `X-Torgny-Pictures: none`, without any key. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u4-writing-and-pictures/infrastructure-design/traceability.json > upstream_ids | The three monitoring requirements NFR7.64 to NFR7.66 are missing from the list, although the monitoring design answers them. The list of what is changed also leaves out `monitor.yml`, which gets the two new checks. | Add NFR7.64 to NFR7.66 with their targets in `monitoring-design.md`, and name `monitor.yml` among the files that are changed. | New |

### Summary

The unit can be built from this: the address for pictures, the storage rules by role, the nightly job, the release order and going back hold up against the code, and all four findings from the NFR design review are settled. The one thing to fix before release is the existing post-release check, which will start failing once a contributor's picture leads the newest article. Nothing was run, and Netlify's handling of saved copies for passed-on addresses was not checked outside the design's own check on the live site.
