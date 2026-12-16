# Log queries

Read-only SQL for Supabase's SQL Editor. **They have not been run**, neither on the live project nor elsewhere.

## Analyses published in both languages

Open both addresses of a row and follow the link each way.

```sql
select provenance -> 'analysis' ->> 'id' as analysis,
  array_agg('/articles/' || slug order by language) as pages
from public.articles
where status = 'published' and provenance -> 'analysis' ->> 'id' is not null
group by 1
having count(distinct language) > 1;
```

## Published analyses without a coverage area or without an id

```sql
select slug, language, coverage_area, provenance -> 'analysis' ->> 'id' as analysis
from public.articles
where status = 'published' and origin = 'external_analysis'
  and (coverage_area is null or provenance -> 'analysis' ->> 'id' is null);
```

An article without an id gets no link. One without a coverage area may have been made before this release, or an editor may have emptied it.

## The function's log

In Supabase, Edge Functions, `articles`, Logs.
