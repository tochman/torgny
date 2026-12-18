# Health Check Report: Commons image search (US-0614)

**Healthy.** Every job in deploy run 50295313968 succeeded, and the live checks after it pass.

| Area | Check | Status |
|---|---|---|
| Site | The home page and the editor tool answer 200 | OK |
| Database | Migration `20261224090000_commons_images.sql` applied without error | OK |
| Function `commons-images` | Deployed; refuses a caller without a sign-in (401) | OK |
| Existing functions | Redeployed; the pipeline smoke test's sign-in refusals pass | OK |
| Editor tool | The live bundle holds the Commons search | OK |

## Watch next

- **The first live Commons search and pick by an editor:** this is the first real call to Wikimedia from the server, and the first copy of a file into the `images` bucket.
- **The monthly AI cost:** this now includes image help, from the `editorial.image_help_runs` table. It should grow only by small amounts, because image help uses `claude-haiku-5-5`.
