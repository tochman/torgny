# Log queries

The SQL is read-only and runs in Supabase's SQL editor. It is written from the table definitions and has not been run in the live project.

## Latest events in the tool

```sql
select e.at, e.action, a.slug, ed.name, e.publish_at
from editorial.article_events e
join editorial.articles a on a.id = e.article_id
left join editorial.editors ed on ed.user_id = e.actor
order by e.id desc
limit 50;
```

## Articles waiting for their time

```sql
select slug, published_at at time zone 'Europe/Stockholm' as swedish_time
from public.articles
where status = 'published' and published_at > now()
order by published_at;
```

## Who has access

The query is under "Add or remove an editor" in `supabase/README.md`.

## Response times

The query in `261214-design-implementation/operation/observability-setup/log-queries.md` misses most runs: `gh run view --log` gave nothing for 37 of the 45 runs tried on 2026-12-15. This one reads the log of each job directly, and gave the figures in `slo-config.md`:

```bash
gh run list --repo tochman/torgny --workflow monitor.yml --limit 100 --json databaseId --jq '.[].databaseId' | while read -r id; do
  job=$(gh api "repos/tochman/torgny/actions/runs/$id/jobs" --jq '.jobs[] | select(.name=="Probe production").id')
  gh api "repos/tochman/torgny/actions/jobs/$job/logs" | grep -aoE 'function home: HTTP 200 in [0-9]+ ms'
done | grep -oE '[0-9]+ ms' | sort -n | awk '{a[NR]=$1} END {if (NR) {i=int(NR*0.95); if (i<1) i=1; print "samples="NR, "p95_ms="a[i]}}'
```

## Errors in the tool

The tool writes failures to the editor's own browser console as `[editorialResource] <call> failed (status, code)`. They are not collected. Ask the editor for the time, and look in Supabase's API log.
