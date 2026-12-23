-- Corrections and complaints (US-0607). Ids such as "corrections FR2.1" are those of this work's
-- requirements.
--
-- How it fits together:
--   * A report says that something in an article is wrong, or complains about it. An editor enters it from
--     the e-mail it came in, without any word of who sent it (corrections FR2.5, NFR1). It never leads to a
--     correction by itself.
--   * A correction is Torgny's own text to the readers about what was wrong and has changed. It stands
--     beside the text and not in the article, so saving, publishing and earlier versions leave it alone, and
--     it reaches readers at once (corrections FR3.3, FR4.5).
--   * History is made of rows that are only added. Closing and reopening a report are rows of their own
--     (corrections FR2.4). A correction is never rewritten, only withdrawn once (corrections FR3.5).
--   * Nothing here has a foreign key to the article, so a permanent delete neither stops at these rows nor
--     removes them (corrections FR5.3), and editorial_delete needs no change. The headline and address of a
--     deleted article are already in editorial.article_removals.
--
-- How it is kept safe (corrections NFR2): as before. The tables are in the closed schema `editorial`, with
-- row security and no policies, and the new public.editorial_* first check that the caller is an editor.
-- Readers get public.article_corrections, which runs with the owner's rights and therefore checks by itself
-- that the article is public right now. It never says anything about reports (corrections FR2.6).
--
-- No existing table, row or function is changed, so the site, the tool and the functions that are live
-- before the release keep working (corrections NFR4).

-- Tables -------------------------------------------------------------------------------

create table editorial.article_reports (
  id uuid primary key default gen_random_uuid(),
  -- No foreign key: the row must outlive the article (corrections FR5.3).
  article_id uuid not null,
  summary text not null
    constraint article_reports_summary_check check (char_length(summary) between 1 and 2000),
  received_on date not null,
  created_by uuid not null references editorial.editors (user_id),
  created_at timestamptz not null default now()
);

comment on table editorial.article_reports is 'What somebody has said is wrong in an article, or complained about, and when it came in (corrections FR2.1, FR2.3). Never who said it (corrections NFR1). It is open until its latest row in article_report_decisions closes it.';

create index article_reports_article_idx on editorial.article_reports (article_id);

create table editorial.article_report_decisions (
  id bigint generated always as identity primary key,
  report_id uuid not null references editorial.article_reports (id),
  outcome text not null
    constraint article_report_decisions_outcome_check check (outcome in ('corrected', 'no_error', 'other', 'reopened')),
  note text
    constraint article_report_decisions_note_check check (char_length(note) between 1 and 2000),
  actor uuid not null references editorial.editors (user_id),
  at timestamptz not null default now(),
  constraint article_report_decisions_note_required check (outcome = 'reopened' or note is not null)
);

comment on table editorial.article_report_decisions is 'Every time a report was closed, with its outcome and why, or opened again (corrections FR2.2 to FR2.4). Rows are only ever added, and the latest one applies.';

create index article_report_decisions_report_idx on editorial.article_report_decisions (report_id, id desc);

create table editorial.article_corrections (
  id uuid primary key default gen_random_uuid(),
  -- No foreign key: the row must outlive the article (corrections FR5.3).
  article_id uuid not null,
  -- The report that led to it, if any (corrections FR3.6).
  report_id uuid references editorial.article_reports (id),
  what_changed text not null
    constraint article_corrections_what_check check (char_length(what_changed) between 1 and 2000),
  why text not null
    constraint article_corrections_why_check check (char_length(why) between 1 and 2000),
  published_by uuid not null references editorial.editors (user_id),
  published_at timestamptz not null default now(),
  withdrawn_by uuid references editorial.editors (user_id),
  withdrawn_at timestamptz,
  withdrawal_note text
    constraint article_corrections_withdrawal_note_check check (char_length(withdrawal_note) between 1 and 2000),
  constraint article_corrections_withdrawal_check
    check (num_nonnulls(withdrawn_by, withdrawn_at, withdrawal_note) in (0, 3))
);

comment on table editorial.article_corrections is 'What Torgny has told the readers of an article about what was changed and why (corrections FR3.1), and who withdrew it, when and why (corrections FR3.5). The texts are never changed.';

create index article_corrections_article_idx on editorial.article_corrections (article_id);

alter table editorial.article_reports enable row level security;
alter table editorial.article_report_decisions enable row level security;
alter table editorial.article_corrections enable row level security;

-- Helpers ---------------------------------------------------------------------------------

-- A required text of at most 2,000 characters, trimmed, with its line breaks kept.
create function editorial.correction_text(p_text text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_text text := btrim(replace(replace(p_text, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n');
begin
  if editorial.is_blank(p_text) then
    raise exception 'The text is missing.' using errcode = '22023';
  end if;
  if char_length(v_text) > 2000 then
    raise exception 'The text is too long.' using errcode = '22023';
  end if;
  return v_text;
end;
$$;

-- Which article a report or a correction belongs to. A deleted one has the headline and address it had
-- when it was deleted (corrections FR5.3).
create function editorial.correction_article(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object('id', w.id, 'headline', w.headline, 'slug', w.slug, 'deleted', false)
      from editorial.articles w
      where w.id = p_id
    ),
    (
      select jsonb_build_object('id', r.article_id, 'headline', r.headline, 'slug', r.slug, 'deleted', true)
      from editorial.article_removals r
      where r.article_id = p_id and r.action = 'deleted'
      order by r.id desc
      limit 1
    )
  );
$$;

-- What the tool calls -----------------------------------------------------------------------------

-- The reports and corrections of one article, or of all articles with null, the newest first
-- (corrections FR5.1 to FR5.3). Also those of an article that has been deleted.
create function public.editorial_corrections(p_article uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return jsonb_build_object(
    'reports', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'article', editorial.correction_article(r.article_id),
            'summary', r.summary,
            'received_on', r.received_on,
            'created_by', e.name,
            'created_at', r.created_at,
            'open', coalesce(decided.latest, 'reopened') = 'reopened',
            'decisions', coalesce(decided.rows, '[]')
          )
          order by r.received_on desc, r.created_at desc, r.id
        ),
        '[]')
      from editorial.article_reports r
      join editorial.editors e on e.user_id = r.created_by
      cross join lateral (
        select
          (array_agg(d.outcome order by d.id desc))[1] as latest,
          jsonb_agg(
            jsonb_build_object('outcome', d.outcome, 'note', d.note, 'actor', actor.name, 'at', d.at)
            order by d.id desc
          ) as rows
        from editorial.article_report_decisions d
        join editorial.editors actor on actor.user_id = d.actor
        where d.report_id = r.id
      ) as decided
      where p_article is null or r.article_id = p_article
    ),
    'corrections', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', c.id,
            'article', editorial.correction_article(c.article_id),
            'report_id', c.report_id,
            'what_changed', c.what_changed,
            'why', c.why,
            'published_by', e.name,
            'published_at', c.published_at,
            'withdrawn_by', withdrawer.name,
            'withdrawn_at', c.withdrawn_at,
            'withdrawal_note', c.withdrawal_note
          )
          order by c.published_at desc, c.id
        ),
        '[]')
      from editorial.article_corrections c
      join editorial.editors e on e.user_id = c.published_by
      left join editorial.editors withdrawer on withdrawer.user_id = c.withdrawn_by
      where p_article is null or c.article_id = p_article
    )
  );
end;
$$;

-- Enters a report on an article in any state, also an archived one (corrections FR2.1). Outcomes:
--   done       with what editorial_corrections gives for the article
--   not_found  there is no such article
create function public.editorial_add_report(p_article uuid, p_summary text, p_received_on date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_summary text := editorial.correction_text(p_summary);
  w editorial.articles;
begin
  if (isfinite(p_received_on) and p_received_on <= (now() at time zone 'Europe/Stockholm')::date) is not true then
    raise exception 'Say which day the report came in, at the latest today.' using errcode = '22023';
  end if;
  -- The lock keeps the article from being deleted meanwhile.
  w := editorial.lock_article(p_article);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  insert into editorial.article_reports (article_id, summary, received_on, created_by)
  values (p_article, v_summary, p_received_on, v_editor);
  return jsonb_build_object('outcome', 'done') || public.editorial_corrections(p_article);
end;
$$;

-- Closes a report with an outcome and why, or opens it again (corrections FR2.2, FR2.4), whatever has
-- happened to its article (corrections FR5.4). Outcomes:
--   done            with what editorial_corrections gives for the article
--   not_found       there is no such report
--   already_closed  somebody else has closed it
--   already_open    it is open
create function public.editorial_decide_report(p_report uuid, p_outcome text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_note text;
  v_latest text;
  r editorial.article_reports;
begin
  if p_outcome is null or p_outcome not in ('corrected', 'no_error', 'other', 'reopened') then
    raise exception 'Say what came of the report.' using errcode = '22023';
  end if;
  if p_outcome <> 'reopened' or not editorial.is_blank(p_note) then
    v_note := editorial.correction_text(p_note);
  end if;

  select * into r from editorial.article_reports where id = p_report for update;
  if r.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  select d.outcome into v_latest
  from editorial.article_report_decisions d
  where d.report_id = p_report
  order by d.id desc
  limit 1;
  v_latest := coalesce(v_latest, 'reopened');
  if p_outcome = 'reopened' and v_latest = 'reopened' then
    return jsonb_build_object('outcome', 'already_open');
  end if;
  if p_outcome <> 'reopened' and v_latest <> 'reopened' then
    return jsonb_build_object('outcome', 'already_closed');
  end if;

  insert into editorial.article_report_decisions (report_id, outcome, note, actor)
  values (p_report, p_outcome, v_note, v_editor);
  return jsonb_build_object('outcome', 'done') || public.editorial_corrections(r.article_id);
end;
$$;

-- Publishes a correction on a published article, at once (corrections FR3.1, FR3.3). The article and its
-- date are not changed (corrections FR4.3). Outcomes:
--   done           with what editorial_corrections gives for the article
--   not_found      there is no such article
--   not_published  it is a draft, scheduled or archived (corrections FR5.4)
create function public.editorial_publish_correction(p_article uuid, p_what_changed text, p_why text, p_report uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_what_changed text := editorial.correction_text(p_what_changed);
  v_why text := editorial.correction_text(p_why);
  w editorial.articles;
  p public.articles;
begin
  w := editorial.lock_article(p_article);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  select * into p from public.articles where id = p_article;
  if editorial.state_of(p) <> 'published' then
    return jsonb_build_object('outcome', 'not_published');
  end if;
  if p_report is not null
    and not exists (select 1 from editorial.article_reports where id = p_report and article_id = p_article) then
    raise exception 'That report belongs to another article.' using errcode = '22023';
  end if;
  insert into editorial.article_corrections (article_id, report_id, what_changed, why, published_by)
  values (p_article, p_report, v_what_changed, v_why, v_editor);
  return jsonb_build_object('outcome', 'done') || public.editorial_corrections(p_article);
end;
$$;

-- Takes a correction away from the readers, for good, and keeps it in the tool (corrections FR3.5).
-- Outcomes:
--   done               with what editorial_corrections gives for the article
--   not_found          there is no such correction
--   already_withdrawn  nothing is changed
create function public.editorial_withdraw_correction(p_correction uuid, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_note text := editorial.correction_text(p_note);
  c editorial.article_corrections;
begin
  select * into c from editorial.article_corrections where id = p_correction for update;
  if c.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if c.withdrawn_at is not null then
    return jsonb_build_object('outcome', 'already_withdrawn');
  end if;
  update editorial.article_corrections
  set withdrawn_by = v_editor, withdrawn_at = now(), withdrawal_note = v_note
  where id = p_correction;
  return jsonb_build_object('outcome', 'done') || public.editorial_corrections(c.article_id);
end;
$$;

-- What readers get ------------------------------------------------------------------------------------

-- The corrections of one article, the newest first (corrections FR4.2). It runs with the owner's rights, so
-- the checks here are the only guard (corrections NFR2): the article is public right now (corrections FR4.5),
-- and the correction has not been withdrawn. The other language version has its own (corrections FR4.4).
create function public.article_corrections(p_article uuid)
returns table (what_changed text, why text, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.what_changed, c.why, c.published_at
  from editorial.article_corrections c
  join public.articles a on a.id = c.article_id and a.status = 'published' and a.published_at <= now()
  where c.article_id = p_article and c.withdrawn_at is null
  order by c.published_at desc, c.id;
$$;

comment on function editorial.correction_text(text) is 'A required text of at most 2,000 characters, trimmed, with its line breaks kept (corrections FR2.1, FR3.1).';
comment on function editorial.correction_article(uuid) is 'The headline and address of the article that a report or correction belongs to, also when it has been deleted (corrections FR5.3).';
comment on function public.editorial_corrections(uuid) is 'Editor tool: the reports and corrections of one article, or of all of them (corrections FR5.1 to FR5.3).';
comment on function public.editorial_add_report(uuid, text, date) is 'Editor tool: enters a report about an article (corrections FR2.1).';
comment on function public.editorial_decide_report(uuid, text, text) is 'Editor tool: closes a report with its outcome and why, or opens it again (corrections FR2.2, FR2.4).';
comment on function public.editorial_publish_correction(uuid, text, text, uuid) is 'Editor tool: publishes a correction on a published article (corrections FR3.1).';
comment on function public.editorial_withdraw_correction(uuid, text) is 'Editor tool: takes a correction away from the readers and keeps it in the tool (corrections FR3.5).';
comment on function public.article_corrections(uuid) is 'For readers: the corrections of an article that is public right now, without those that have been withdrawn (corrections FR4.2, FR4.5).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.editorial_corrections(uuid),
  public.editorial_add_report(uuid, text, date),
  public.editorial_decide_report(uuid, text, text),
  public.editorial_publish_correction(uuid, text, text, uuid),
  public.editorial_withdraw_correction(uuid, text)
from public, anon;

grant execute on function
  public.editorial_corrections(uuid),
  public.editorial_add_report(uuid, text, date),
  public.editorial_decide_report(uuid, text, text),
  public.editorial_publish_correction(uuid, text, text, uuid),
  public.editorial_withdraw_correction(uuid, text)
to authenticated;

-- Readers run it through the function `articles`.
revoke execute on function public.article_corrections(uuid) from public;
grant execute on function public.article_corrections(uuid) to anon, authenticated;
