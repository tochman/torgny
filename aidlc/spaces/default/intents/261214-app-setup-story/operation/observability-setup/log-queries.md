# Log Queries

## Availability over the last 30 days (SLI)

```bash
gh run list --repo tochman/torgny --workflow monitor.yml --limit 3000 \
  --created ">=$(date -u -d '30 days ago' +%Y-%m-%d)" \
  --json conclusion --jq '[.[] | select(.conclusion=="success" or .conclusion=="failure")] |
    {checks: length, failed: (map(select(.conclusion=="failure")) | length)} |
    . + {availability_pct: (if .checks > 0 then ((.checks - .failed) * 10000 / .checks | floor) / 100 else null end)}'
```

The workflow's conclusion follows the probe job: `failure` means a failed check. Compare `availability_pct` with 99.5.

## Function latency p95 over the last 7 days

```bash
for id in $(gh run list --repo tochman/torgny --workflow monitor.yml --limit 700 \
    --created ">=$(date -u -d '7 days ago' +%Y-%m-%d)" --json databaseId --jq '.[].databaseId'); do
  gh run view "$id" --repo tochman/torgny --log 2>/dev/null | grep -oE 'HTTP 200 in [0-9]+ ms' | grep -oE '[0-9]+ ms' | head -1
done | grep -oE '[0-9]+' | sort -n | awk '{a[NR]=$1} END {if (NR) {i=int(NR*0.95); if (i<1) i=1; print "samples="NR, "p95_ms="a[i]}}'
```

Slow to run (one API call per run), so use it for the weekly review only.

## Supabase edge-function errors

Supabase → Edge Functions → `articles` → Logs, or Logs Explorer:

```sql
select timestamp, event_message
from function_logs
where metadata.level = 'error'
order by timestamp desc
limit 100
```

The handler logs every repository failure before returning a generic 500 (`articles` function, `_shared/articleHandler.ts`).

## Function status codes

Logs Explorer (edge logs):

```sql
select response.status_code, count(*) as requests
from function_edge_logs
cross join unnest(metadata) as m
cross join unnest(m.response) as response
where timestamp > timestamp_sub(current_timestamp(), interval 24 hour)
group by response.status_code
order by requests desc
```

## Open alerts

```bash
gh issue list --repo tochman/torgny --label monitor-alert --state all --limit 20
```

## Retention

GitHub keeps Actions run logs for 90 days by default (repository setting). Supabase log retention depends on the project's plan (1 day on Free, 7 days on Pro). No further log aggregation is set up in this slice.
