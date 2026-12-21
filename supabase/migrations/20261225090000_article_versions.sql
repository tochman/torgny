-- Kept versions of an article in the editor tool (US-0609). Ids such as "versions FR1.1" are those of
-- this work's requirements.
--
-- How it fits together:
--   * Every published version is already kept in editorial.article_events.content. This only lets
--     editors read those copies, so that the tool can compare one with the text in the form.
--   * Restoring needs nothing here: the tool puts the old text in the form, and editorial_save stores
--     it with the same checks as any other text (versions FR3.1, FR3.6).
--
-- How it is kept safe (versions NFR1): as before. The table stays in the closed schema `editorial`, and
-- the function first checks that the caller is an editor. It only reads, and no existing function is
-- changed, so the tool that is live before this release keeps working.

-- Every kept version of an article, the newest first, or an empty list when there is none (versions
-- FR1.1, FR1.2). There is no version number: only the id gives the order. The sources that readers saw
-- (provenance) are left out, because an editor does not write them.
create function public.editorial_versions(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', ev.id,
          'action', ev.action,
          'at', ev.at,
          'publish_at', ev.publish_at,
          'actor', e.name,
          'content', ev.content - 'provenance'
        )
        order by ev.id desc
      ),
      '[]')
    from editorial.article_events ev
    left join editorial.editors e on e.user_id = ev.actor
    where ev.article_id = p_id and ev.content is not null
  );
end;
$$;

comment on function public.editorial_versions(uuid) is 'Every kept version of an article with its text, the newest first. Only for editors (versions FR1.1, FR1.3).';

revoke execute on function public.editorial_versions(uuid) from public, anon;

grant execute on function public.editorial_versions(uuid) to authenticated;
