# Health check: the attitudes to the parties in the editor tool

Checked on 2026-12-16, shortly after the release.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site and functions | HTTP 200 | As expected | Healthy |
| Migration | `20261222090000` is the latest | As expected | Healthy |
| Published articles | 11, unchanged | 11, unchanged | Healthy |
| Working versions, analyses and drafts | 13, 2 and 1, unchanged | 13, 2 and 1, unchanged | Healthy |
| New table | Row security on, no access for any role of the site | As expected | Healthy |
| Functions for the tool | Signed-in users only, and each checks that it is an editor | As expected | Healthy |
| Function that starts a draft | One version, only for the server | As expected | Healthy |
| Saved attitudes, and editors who may change them | None yet | None | Waits for the product owner |
| Monitor, run 49805127587 | Passes | Passes | Healthy |

## Answer times

Target: under 1,000 ms. In the live check, `home` took 1,805 ms, and the first search, the search for contributors and a contributor's page took 1,052 to 1,184 ms. The other seven requests took 288 to 795 ms. `articles` was not changed by this release, and it has been slow at times before.
