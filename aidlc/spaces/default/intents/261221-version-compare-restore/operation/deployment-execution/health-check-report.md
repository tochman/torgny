# Health Check Report: compare and restore article versions (US-0609)

**Healthy.** Every job in attempt 2 of deploy run 51002823167 succeeded, and the checks after it pass.

| Area | Check | Status |
|---|---|---|
| Site | home page and editor tool answer 200 | OK |
| Database | migration `20261225090000_article_versions.sql` applied | OK |
| Access | visitors are refused | OK |
| Existing functions | deployed again; the smoke test's refusals pass | OK |
| Fulcrum | its seven migrations are still in the list | OK |

## Watch next

- **The first comparison and restore by an editor** in the live tool.
- **Fulcrum in the same database:** new Fulcrum migrations must have names that start with `fulcrum`, or Torgny's deploys stop again.
