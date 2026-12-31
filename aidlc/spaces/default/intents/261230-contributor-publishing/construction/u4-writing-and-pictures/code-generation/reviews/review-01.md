## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T08:45:54Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | supabase/migrations/20261231120000_contributor_pictures.sql > function editorial.delete_text | A picture that an editor adds to a contributor's text goes to the public `images` storage, so anybody with its address can open it before the text is public. If the text is returned and the contributor deletes it, that file stays for good: nothing records it for removal, and the tool can only remove files that are recorded. The contributor was told that the text and its pictures are gone (AC2.5.1). | Decide whether this is acceptable. If not, have the deletion record the unused files in `images` for removal, as the permanent delete of an article does, or say in the policy and the README that pictures added by editors are kept. | New |
| R-02 | Minor | supabase/migrations/20261231120000_contributor_pictures.sql > functions editorial.picture_room and editorial.may_add_picture | The comment says that files sent at the same moment can pass a limit by one. The count only sees files already stored, so many uploads sent in parallel can probably all pass and go well past 50 in a text or 100 in a day, in storage that is shared with Fulcrum. This is read from the code and not tested. Only invited contributors can do it. | Accept it and correct the comment, or add a test with parallel uploads and enforce the limit where the stored row is written. | New |
| R-03 | Minor | src/editorial/PrivatePictures.tsx > createCopies | A picture that could not be fetched once, for example during a short network fault, is remembered as failed until the page closes. The only way to try again is to reload, which loses unsaved text (the browser warns first). | Forget a failed fetch, so that the next showing tries again. | New |
| R-04 | Minor | supabase/migrations/20261231120000_contributor_pictures.sql > function public.pictures_to_delete | A picture that is added but not saved in the text for more than 24 hours, on a page left open, is deleted by the night's cleaning. The page goes on showing its local copy, so the contributor learns of it only when submitting is refused with "picture not allowed". This follows the rule as designed (BR6.5); no work is lost but the picture. | Accept it, or tell the contributor on the page to save after adding a picture. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u4-writing-and-pictures/code-generation/unit-test-instructions.md > Commands, Units and pages of this part | The recorded command does not run on this computer as written. With the default Node 22.14.0 it gave 21 errors and ran no tests, because the installed `undici` 8.14.1 asks for Node 22.19 or later. The 515 passing tests could be confirmed only with a temporary stand-in for the missing function, passed in `NODE_OPTIONS`. | Update the local Node to 22.19 or later and say so in the instructions or in `package.json` `engines`, before Build and Test. | New |
| R-06 | Minor | .github/workflows/ci.yml > checks after the release, contributors' pictures | The release check only asks for a made-up picture. Nothing automatic checks that a real published picture comes through `/bilder/` with its headers, or that Netlify keeps it no longer than the five minutes promised (NFR2.9), which `traceability.json` marks as met on the strength of the function's unit test. The code summary says this can only be seen on the live site. | Do the header check in the README when the first text with pictures is published, and treat NFR2.9 as open until then. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| This part's unit and page tests (21 files), as recorded, Node 22.14.0 | FAIL: `Test Files no tests`, `Errors 21 errors` (`Cannot read properties of undefined (reading 'bind')` in `undici`). The same under `/usr/local/bin/node` 23.6.1 | A fault in the local setup, not in the tests; see the finding above. |
| The same 21 files, with `createZstdDecompress` stubbed through `NODE_OPTIONS` (no file changed) | PASS: `Test Files 21 passed (21)`, `Tests 515 passed (515)` | Matches the code summary. |
| Construction Verification Command | PASS, run in parts because this shell refused the one-line form: no uncommitted changes in the code paths; after `git fetch`, `HEAD` and `@{u}` are both `709ed86a`; `Database tests (pgTAP)` is `SUCCESS` | Holds for the reviewed commit. |
| GitHub run 52932769402 (`gh run view`) | `success` on `709ed86a`: pgTAP, lint/types/unit, Cypress and Lighthouse jobs passed; Deploy skipped | Evidence for the database, whole-chain and browser tests. |
| Browser command in the instructions | Not run here | Relied on the GitHub run above. The local Cypress counts in the code summary were not repeated. |

### Summary

I found nothing that opens a contributor's picture to somebody without the right, or that lets cleaning or deletion remove a picture that a saved text or kept version still uses. The storage rules, the security-definer functions (empty `search_path`, narrowed grants), the widened delete guard and the separation of public pages from the tool's code held up. What remains are small points for the approval, the first two of which concern what is promised about deleted pictures and about the shared storage.

Not checked: the behaviour of the storage and Netlify on the live services, and a line-by-line reading of every page test against `traceability.json`.
