# Health check: finish the partly live stories

Checked on 2026-12-15, shortly after the deploy finished at 09:11 UTC.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site | HTTP 200 on every page type | As expected | Healthy |
| Function | 200 on every action, 404 for an unknown article | As expected | Healthy |
| Response time | Under 1,000 ms | Single calls between 60 and 348 ms | Healthy |
| Migration | Applied | Applied in run 49504475012 | Healthy |
| Public access to unpublished articles | None | A direct query with the public key returned nothing | Healthy |
| Public access to ads | Only active ones | One ad returned: published, started 2026-12-01, no end | Healthy |
| The sample ad keeps running | Yes | Yes, in the homepage slot | Healthy |

There is no expired or future ad in production, so hiding those is shown by the database tests and not by this check.
