# Health check: language links and coverage area for analyses

Checked on 2026-12-16, shortly after the release.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site | HTTP 200 | As expected | Healthy |
| Functions | Deployed and answering | As expected | Healthy |
| Migration | Applied without errors | As expected | Healthy |
| Monitor, run 49789329990 | Passes | Passes, with a warning about one slow answer | Healthy |
| Rows in the live database | - | Not read | Not checked |

## Answer times

Target: under 1,000 ms. The monitor measured `home` at 1,289 ms. The other requests took 221 to 853 ms. `home` was above the target before this release too: 1,835 ms after the last one. This work does not change how the homepage is fetched.

An article that publishes an analysis needs one more lookup, which runs at the same time as the others. It has not been measured live, since no such article was found to open.
