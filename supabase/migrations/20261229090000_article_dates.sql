-- When an article was first published and last updated (US-0108). Ids such as "updates FR1.1" are those of
-- this work's requirements.
--
-- Nothing new is stored. Every published change is already an event, and the working version already knows
-- when the article first became public, so this also applies to earlier changes (updates FR1.3).
-- updated_at in public.articles is not used: it also moves for technical reasons (updates FR1.5).
--
-- No existing table, row or function is changed, so the site, the tool and the functions that are live
-- before the release keep working (updates NFR3).

-- One row for an article that is public right now, and none for any other. It runs with the owner's rights,
-- so the check here is the only guard, and it gives nothing but the two times (updates NFR1):
--   first_published_at  only when the article has been published again since (updates FR2.1)
--   changed_at          the latest published change after the date that readers see (updates FR1.1, FR1.4)
-- The other language version has its own (updates FR4.1).
create function public.article_dates(p_article uuid)
returns table (first_published_at timestamptz, changed_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case when w.first_published_at < a.published_at then w.first_published_at end,
    (
      select max(ev.at)
      from editorial.article_events ev
      where ev.article_id = a.id and ev.action = 'changes_published' and ev.at > a.published_at
    )
  from public.articles a
  -- An article that was entered directly in the database may have no working version.
  left join editorial.articles w on w.id = a.id
  where a.id = p_article and a.status = 'published' and a.published_at <= now();
$$;

comment on function public.article_dates(uuid) is 'For readers: when an article that is public right now was first published, if it has been published again, and when it was last updated (updates FR1.1, FR2.1).';

-- Postgres lets everybody run a new function. Readers run it through the function `articles`, and editors
-- from the preview in the tool (updates FR4.3).
revoke execute on function public.article_dates(uuid) from public;
grant execute on function public.article_dates(uuid) to anon, authenticated;
