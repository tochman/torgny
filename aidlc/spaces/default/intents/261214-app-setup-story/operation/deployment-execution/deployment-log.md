# Deployment Log — 2026-12-14

**Outcome: DEPLOYED to production.** Run [49318476929](https://github.com/tochman/torgny/actions/runs/49318476929) (commit "Confirm hosted Supabase changes non-interactively in the deploy job") passed every gate, applied the migration, deployed the `articles` function, published https://torgny.netlify.app and passed the smoke test.

At first you chose to stop with the deploy blocked by the missing access token [Q6]. You then set the token and asked for the deploy to be re-run.

## Environment setup

| Action | Result |
|---|---|
| Created Supabase project `torgny`, eu-north-1 (Stockholm) [Q1] | ref `hjhroetozxwromefmsde`, ACTIVE_HEALTHY |
| Repository secrets: `SUPABASE_DB_PASSWORD` (generated, never printed or written to disk), `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | set by me |
| `production` environment secrets: `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`, `SUPABASE_ACCESS_TOKEN` (first added as `SUPABASE_ACCESS_SECRET`, then renamed) [Q2] | set by the user |

## Commits pushed to `main`

| Commit | Purpose |
|---|---|
| `cbd10e6` | Set up the Torgny app with US-0101 Read editorial articles |
| `4923e76` | Pin Supabase CLI to 3.6.0 in CI (`setup-cli` "latest" hit the GitHub API rate limit) |
| `27d8b91` | `db push --remote` / `functions deploy --remote=<ref>` (CLI 3.x defaults `db push` to the local database) |
| `9c56670` | Add `--yes` to hosted Supabase changes (CLI 3.x refuses hosted changes without a terminal unless `--yes` is passed) |

The Netlify CLI was also pinned to 26.2.0 during this stage, because 27.x fails to install from npm.

## Pipeline runs

| Run | checks | e2e | database | deploy |
|---|---|---|---|---|
| 49306716707 | ✓ | ✓ | ✗ CLI release lookup rate-limited | skipped |
| 49307040989 | ✓ | ✓ | ✓ | ✗ missing access token; re-run: ✗ `db push` targeted local |
| 49317841704 | ✓ | ✓ | ✓ | ✗ `db push` needed `--yes` (nothing changed) |
| **49318476929** | ✓ | ✓ | ✓ | **✓ migrate, function deploy, Netlify publish, smoke** |

## Database migrations

- `20261214130000_create_articles.sql` was applied to the hosted project ("Applying migration … Finished supabase db push").
- `seed.sql` is **not** applied to production (`db push` applies migrations only), so the `articles` table is empty. Content arrives with the editor tools (US-0603) or a deliberate one-off insert.

## Housekeeping

- During the two rebases onto `.thadeus` sync commits, your local `.thadeus` edits were restored exactly as they were and left unstaged. Backups: `git stash` entry `7f0a4fb`, and `aidlc/.aidlc-sessions/thadeus-backup/` (gitignored). Both can be deleted.
- The record files for this stage are not committed yet.
