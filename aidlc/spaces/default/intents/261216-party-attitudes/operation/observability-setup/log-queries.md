# Log queries

Read-only SQL for Supabase's SQL Editor. All were run on the live project on 2026-12-16, after the release. None of them shows what an attitude is, so the answers can be shared.

## Who may change the attitudes

```sql
select e.name, e.removed_at is null as active
from editorial.editors e
where e.may_change_attitudes
order by e.name;
```

Result: nobody yet.

## The versions, and how many drafts each was used for

```sql
select v.version, v.saved_at at time zone 'Europe/Stockholm' as saved, e.name as saved_by, count(r.id) as drafts
from editorial.party_attitudes v
join editorial.editors e on e.user_id = v.saved_by
left join editorial.draft_runs r on r.attitudes_version = v.version
group by v.version, v.saved_at, e.name
order by v.version desc;
```

Result: none saved yet. The number of drafts includes attempts that failed.

## Drafts after the release without a version

```sql
select count(*) from editorial.draft_runs
where attitudes_version is null and requested_at > timestamptz '2026-12-16 13:11:42+00';
```

Result: 0, as it must always be. The one draft from before the release has no version.

## Logs

The attitudes are never written to a log. In `write-draft`'s log, search for `[write-draft]` as before.
