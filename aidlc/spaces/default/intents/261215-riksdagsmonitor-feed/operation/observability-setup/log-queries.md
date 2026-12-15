# Log queries

The SQL is read-only and runs in Supabase's SQL editor. All three were run on the live project on 2026-12-15.

## The state of each source

```sql
select s.name, s.read_at at time zone 'Europe/Stockholm' as last_read,
  s.failed_at at time zone 'Europe/Stockholm' as last_failure, s.failure, s.failure_detail,
  (select count(*) from editorial.analyses a where a.source_id = s.id) as analyses,
  (select count(*) from editorial.feed_failures f where f.source_id = s.id) as failed_fetches
from editorial.sources s
order by s.name;
```

## The latest hourly calls

```sql
select d.start_time at time zone 'Europe/Stockholm' as started, d.status, d.return_message
from cron.job_run_details d
join cron.job j on j.jobid = d.jobid
where j.jobname = 'feed-read'
order by d.start_time desc
limit 24;
```

`succeeded` only means that the database made the call. How the read went is in the first query.

## Articles with a withdrawn analysis that nobody has handled

```sql
select ar.headline, a.external_id, a.withdrawn_at at time zone 'Europe/Stockholm' as withdrawn
from editorial.article_analyses l
join editorial.analyses a on a.id = l.analysis_id
join editorial.articles ar on ar.id = l.article_id
where editorial.is_flagged(l, a.withdrawn_at)
order by a.withdrawn_at;
```
