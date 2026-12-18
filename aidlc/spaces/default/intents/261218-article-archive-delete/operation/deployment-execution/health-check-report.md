# Health Check Report: archive, restore and permanent delete (US-0612)

**Status: healthy** (2026-12-18, after CI run 50263752640)

| Component | Check | Result |
|---|---|---|
| Netlify site | Pages answer 200 on torgnymagasin.se; redirects 301 | Healthy |
| Link-preview edge function | Article preview carries its headline | Healthy. It was slow on the first call after the deploy. |
| Supabase database | Migration `20261223090000_article_archive.sql` applied; `editorial_list` still refuses anonymous calls | Healthy |
| Supabase edge functions (`articles`, `feed`, `write-draft`) | Answer, and refuse unsigned calls | Healthy |
| Uptime monitor | Monitor run 50266155060 on torgnymagasin.se | Healthy. The first call took 1717 ms against a 1000 ms budget. |

## Follow-ups

- To use permanent delete, make an editor an administrator in the Supabase SQL editor: `select editorial.allow_admin('namn@example.org', true);`
- Watch the `articles` function's latency in the next Monitor runs. The 1717 ms was the first call after the deploy.
