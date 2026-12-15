# Log queries

The queries in `261214-design-implementation/operation/observability-setup/log-queries.md` still work and cover the new checks.

To see how the filter choices have answered lately:

```bash
for id in $(gh run list --repo tochman/torgny --workflow monitor.yml --limit 20 --json databaseId --jq '.[].databaseId'); do
  gh run view "$id" --repo tochman/torgny --log | grep -oE 'function filters: HTTP [0-9]+ in [0-9]+ ms'
done
```

Function errors are in Supabase, under Edge Functions, `articles`, Logs. A failure in the filter choices is logged as `repository error (filters)`.
