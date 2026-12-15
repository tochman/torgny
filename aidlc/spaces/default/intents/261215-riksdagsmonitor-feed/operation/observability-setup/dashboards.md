# Dashboards

No new dashboard. Look here:

| What | Where |
|---|---|
| Last read, failed fetches, new, corrected and withdrawn analyses | Torgny, `/redaktion/analyser` |
| Whether `feed` answers | GitHub, Actions, **Monitor**: the line `function feed` |
| What `feed` did, and why it refused something | Supabase, Edge Functions, `feed`, Logs: lines that start with `[feed]` |
| Whether the hourly job ran | The query in `log-queries.md` |

The log holds the source, the id and the reason, never a secret, a signature or a text.
