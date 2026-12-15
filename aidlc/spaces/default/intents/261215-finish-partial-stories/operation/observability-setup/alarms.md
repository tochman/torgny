# Alarms

The alarms, their severity and the routing are unchanged: a failed check opens a GitHub issue for the repository owner, and the first passing check closes it. See `261214-design-implementation/operation/observability-setup/alarms.md`.

"Production down" now also fires when one of these fails three times in a row [Q1]:

| New check | What it catches |
|---|---|
| The page `/sverige` answers 200 with the app shell | The Sverige page is not served |
| The function's `filters` action for EU answers 200 | Readers see empty filter choices. The site hides this failure, because the article list still works |

## Escalation

Repository owner, then "Release and rollback" in `supabase/README.md`, then the Netlify and Supabase status pages.
