# Log Queries

The availability query from the app setup work (`261214-app-setup-story/operation/observability-setup/log-queries.md`) is unchanged.

## Function latency p95 over the last 7 days (now the `home` action)

```bash
for id in $(gh run list --repo tochman/torgny --workflow monitor.yml --limit 700 \
    --created ">=$(date -u -d '7 days ago' +%Y-%m-%d)" --json databaseId --jq '.[].databaseId'); do
  gh run view "$id" --repo tochman/torgny --log 2>/dev/null | grep -oE 'function home: HTTP 200 in [0-9]+ ms' | grep -oE '[0-9]+ ms' | head -1
done | grep -oE '[0-9]+' | sort -n | awk '{a[NR]=$1} END {if (NR) {i=int(NR*0.95); if (i<1) i=1; print "samples="NR, "p95_ms="a[i]}}'
```

Runs before this change logged `function list`; they are left out, so the first week mixes fewer samples.

## Which check failed

```bash
gh run list --repo tochman/torgny --workflow monitor.yml --status failure --limit 20 --json databaseId,createdAt \
  --jq '.[] | "\(.databaseId) \(.createdAt)"' | while read -r id at; do
  echo "== $at"; gh run view "$id" --repo tochman/torgny --log 2>/dev/null | grep -E 'failed|no headline|HTTP [^2]' | head -5
done
```

## Function errors (Supabase)

Supabase → Edge Functions → `articles` → Logs, level `error`; or with the Supabase connection's log query tool, service `edge-function`. The handler logs every 500 with the action name.
