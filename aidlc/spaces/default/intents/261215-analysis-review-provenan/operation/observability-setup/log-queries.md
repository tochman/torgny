# Log queries

Read-only SQL for Supabase's SQL Editor. Both were run on the live project on 2026-12-16, as parts of one larger query.

## Published analyses that Riksdagsmonitor has withdrawn or changed

```sql
select p.slug, a.external_id, a.withdrawn_at is not null as withdrawn,
  editorial.public_analysis_version(p) is distinct from a.text_version as newer_version
from public.articles p
join editorial.articles w on w.id = p.id
join editorial.analyses a on a.id = w.analysis_id
where p.status = 'published'
  and (a.withdrawn_at is not null or editorial.public_analysis_version(p) is distinct from a.text_version);
```

Result: none, since no analysis is published.

## Analyses that wait for a decision

```sql
select a.external_id, a.received_at at time zone 'Europe/Stockholm' as received
from editorial.analyses a
where a.withdrawn_at is null and editorial.current_decision(a) is null
order by a.received_at;
```

Result: `2026-12-15-interpellations` and `2026-12-15-committeeReports`.

The queries for the hourly read are in `261215-riksdagsmonitor-feed/operation/observability-setup/log-queries.md`.
