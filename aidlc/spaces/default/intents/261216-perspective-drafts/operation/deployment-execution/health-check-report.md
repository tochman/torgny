# Health check: editorials that Claude writes

Checked on 2026-12-16, shortly after the release.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site and functions | HTTP 200 | As expected | Healthy |
| Migration | `20261219090000` is the latest | As expected | Healthy |
| Published articles | 10, unchanged | 10, unchanged | Healthy |
| Analyses | 2, unchanged | 2, unchanged | Healthy |
| New tables | Row security on | On for both | Healthy |
| New functions for the job | Only the server may run them | As expected | Healthy |
| New functions for the tool | Signed-in users only, and each checks that it is an editor | As expected | Healthy |
| Budget | 10 US dollars, nothing used | As expected, no attempts | Healthy |
| Monitor, run 49775539818 | Passes, also the new check of `write-draft` | Passes | Healthy |

## Answer times

Target: under 1,000 ms. The monitor measured `home` at 1,835 ms and the search for contributors at 1,721 ms. The other requests took 263 to 526 ms. In the 24 hours before the release the median for all requests was 670 ms, and 5% took more than 1,912 ms. `articles` was therefore slow before this release too, and it was not changed.
