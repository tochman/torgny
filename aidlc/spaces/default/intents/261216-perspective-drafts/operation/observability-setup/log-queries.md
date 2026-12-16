# Log queries

Read-only SQL for Supabase's SQL Editor. All were run on the live project on 2026-12-16, as parts of one larger query.

## The latest attempts, with time and cost

```sql
select r.requested_at at time zone 'Europe/Stockholm' as requested, r.language, r.status,
  r.failure, r.cost_usd, r.max_cost_usd, r.finished_at - r.requested_at as took
from editorial.draft_runs r
order by r.requested_at desc
limit 50;
```

Result: none. An empty `cost_usd` means that the true cost is not known, and the highest possible one is counted.

## This month's cost

```sql
select editorial.draft_cost() as booked, (select usd_per_month from editorial.draft_budget) as budget;
```

Result: 0 of 10 US dollars.

## Published pieces by Claude whose analysis has been changed or withdrawn

```sql
select p.slug, a.external_id, a.withdrawn_at is not null as withdrawn
from editorial.draft_runs r
join public.articles p on p.id = r.article_id
join editorial.article_analyses l on l.article_id = r.article_id and l.analysis_id = r.analysis_id
join editorial.analyses a on a.id = r.analysis_id
where p.status = 'published' and editorial.needs_review(l, a);
```

Result: none, since no such piece is published.

## The function's log

In Supabase, Edge Functions, `write-draft`, Logs, search for `[write-draft]`. Each attempt has its id in "started", "finished" or "failed". The log never has article text, names or the key.
