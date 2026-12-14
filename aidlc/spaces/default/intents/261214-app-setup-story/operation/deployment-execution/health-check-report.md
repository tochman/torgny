# Health Check Report — production, 2026-12-14

**Status: HEALTHY.**

| Component | State | Evidence |
|---|---|---|
| Netlify site https://torgny.netlify.app | serving the new build, SPA fallback working | smoke step + manual `curl` (200, app shell) |
| `articles` edge function | deployed; 200 / 404 / 400 behave as designed | smoke step + manual calls |
| Supabase project `torgny` (eu-north-1) | ACTIVE_HEALTHY; `articles` migration applied | `supabase db push` log, run 49318476929 |
| Row-level security | anon sees no rows (table empty; no unpublished data exposed) | REST query as anon returned `[]` |
| CI/CD | all four jobs green on `main` | run 49318476929 |

## Follow-ups

- Production has no articles. Add content when the editor tools arrive, or insert a first article on purpose.
- Supabase CLI 3.x changed defaults: `db push` targets the local database unless `--remote` is passed, and hosted changes need `--yes`. The pipeline handles both. Anyone running these commands by hand should use the same flags.
- Ongoing health and error-rate monitoring comes in Observability Setup.
