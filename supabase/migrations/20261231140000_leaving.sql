-- Leaving and personal data, the sixth part of contributor publishing (US-0201): an editor takes away a contributor's
-- access and can give it back, and what is too old is deleted every night. Ids such as "leaving BR3.4" are those of this
-- part's rules.
--
-- How it fits together:
--   * No date for deletion is stored. It is worked out from when the access was removed, when a text was declined, or when an
--     invitation was sent. Giving the access back therefore stops everything at once.
--   * editorial.text_fate and editorial.person_due say what is due. The question before a removal, the nights and the monitor
--     all ask them, so that they cannot disagree.
--   * Every night: first invitations that nobody used and texts, then people, links and profiles that nobody has, then
--     accounts. Each one is locked, looked at again and saved alone, so one that fails stops no other, and access that was
--     given back meanwhile is seen (leaving BR3.10).
--   * The database cannot delete an account together with its own rows. The function `access` does it, one at a time, and
--     says so here. Until then the erased row remembers that its account is not dealt with.
--   * editorial.account_use is the only place that reads Fulcrum's tables, and it only reads. When it cannot know, it says so,
--     and nothing is deleted.
--
-- What the nights would delete now, with the ids only:
--   select * from editorial.due('texts', now()) union all select * from editorial.due('people', now());
--
-- Locks as before: the counter of e-mails with codes, the addresses, the article with its public row, the text, the contributor,
-- the account, the link. The queue of e-mails comes last.

-- Tables -------------------------------------------------------------------------------

alter table editorial.contributors
  add column erased_at timestamptz,
  add column account_done_at timestamptz,
  alter column name drop not null,
  alter column email drop not null,
  alter column message_language drop not null,
  add constraint contributors_erased_check check (
    case when erased_at is null then num_nulls(name, email, message_language) = 0
    else num_nonnulls(name, email, message_language) = 0 and removed_at is not null end),
  add constraint contributors_account_done_check
    check (account_done_at is null or (erased_at is not null and account_id is null));

comment on column editorial.contributors.erased_at is 'When the personal data was deleted (leaving BR3.5). The row remains for what points to it, and never gets access again.';
comment on column editorial.contributors.account_done_at is 'When it was settled what happens to an erased person''s account (leaving BR3.8). Empty until then.';
comment on column editorial.contributors.invited_at is 'When the person was added, or when access was given back to somebody who has to be invited again (leaving BR2.2).';

alter table editorial.review_records
  drop constraint review_records_kind_check,
  add constraint review_records_kind_check check (kind in (
    'submitted', 'taken_back', 'returned', 'declined', 'accepted', 'time_changed', 'taken_down', 'time_cancelled',
    'access_removed')),
  alter column actor drop not null,
  add constraint review_records_actor_check check (actor is not null or kind = 'access_removed');

comment on column editorial.review_records.actor is 'The contributor or the editor. Empty when a text was taken back because an invitation was not used for 12 months (leaving BR1.4).';

alter table editorial.outgoing_mail add column unanswered_at timestamptz;

comment on column editorial.outgoing_mail.unanswered_at is 'When an attempt went without an answer, if there was a later one. It may have arrived, and counts for 24 hours (leaving BR6.2).';

create table editorial.cleaning_runs (
  id bigint generated always as identity primary key,
  step text not null
    constraint cleaning_runs_step_check check (step in ('texts', 'people', 'accounts')),
  began_at timestamptz not null default now(),
  succeeded_at timestamptz,
  deleted integer not null default 0
    constraint cleaning_runs_deleted_check check (deleted >= 0)
);

comment on table editorial.cleaning_runs is 'One row for each step of each night: when it began, when it was done without a fault, and how many were deleted (leaving BR3.10). Never which. Rows older than 90 days are deleted.';

alter table editorial.cleaning_runs enable row level security;

-- The times ---------------------------------------------------------------------------------

-- They stand here and in the privacy policy (src/domain/privacyPolicy.ts), and a test compares them.

-- When a removed person's unpublished texts are deleted, counted from the removal (leaving BR3.2).
create function editorial.texts_end(p_removed_at timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select p_removed_at + interval '30 days';
$$;

-- When a declined text, a person or a profile that nobody has is deleted (leaving BR3.1, BR3.5 to BR3.7).
create function editorial.a_year_after(p_time timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select p_time + interval '12 months';
$$;

-- The day that a page shows. The night after that time is never earlier.
create function editorial.swedish_day(p_time timestamptz)
returns date
language sql
stable
set search_path = ''
as $$
  select (p_time at time zone 'Europe/Stockholm')::date;
$$;

-- What is due ------------------------------------------------------------------------------------

-- What happens to a contributor's text at a time, if the access was removed at another, or not at all (leaving BR3.1 to BR3.4):
--   null        nothing
--   delete      it goes, with its article and its records
--   to_editors  editors get it back as it was last public or accepted, and later changes go
-- A text that waits is judged as the draft that a removal makes of it.
create function editorial.text_fate(p_text editorial.contributor_texts, p_removed_at timestamptz, p_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_text.state = 'accepted' or (p_text.state = 'declined' and fact.once_public) then null
    when p_text.state = 'declined' then case
      when p_at >= editorial.a_year_after(fact.declined_at) then 'delete'
      when not fact.accepted and p_at >= editorial.texts_end(p_removed_at) then 'delete'
    end
    when (p_at >= editorial.texts_end(p_removed_at)) is not true then null
    when not fact.accepted and not fact.once_public then 'delete'
    when fact.held_by = 'contributor' or p_text.state = 'waiting' then 'to_editors'
  end
  from (
    select
      editorial.once_public(p_text.id) as once_public,
      exists (select 1 from editorial.articles w where w.id = p_text.id and w.accepted_at is not null) as accepted,
      (select w.held_by from editorial.articles w where w.id = p_text.id) as held_by,
      (select max(r.at) from editorial.review_records r where r.text_id = p_text.id and r.kind = 'declined') as declined_at
  ) as fact;
$$;

comment on function editorial.text_fate(editorial.contributor_texts, timestamptz, timestamptz) is 'What is to happen to a contributor''s text at a time: nothing, delete, or give to the editors (leaving BR3.1 to BR3.4). The only place that decides it.';

-- "Has never accepted the terms" means that there is no accepted version, and nothing else (leaving NFR4.26).
create function editorial.has_accepted_terms(p_contributor uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from editorial.terms_acceptances where contributor_id = p_contributor);
$$;

-- When something is to happen to a person (leaving BR3.5, BR3.6), or null for somebody with access:
--   * Somebody whose access was removed is erased then. The 12 months count from the removal, or for somebody who has never
--     accepted any terms from the latest of the last invitation that was sent and the day they were added or given access back.
--   * Somebody who is invited loses the invitation then.
create function editorial.person_due(p_contributor editorial.contributors)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select editorial.a_year_after(case
    when p_contributor.erased_at is not null then null
    when p_contributor.removed_at is null and p_contributor.accepted_at is not null then null
    when p_contributor.removed_at is not null and editorial.has_accepted_terms(p_contributor.id) then p_contributor.removed_at
    else greatest(p_contributor.invited_at, (
      select max(l.sent_at) from editorial.access_links l
      where l.contributor_id = p_contributor.id and l.purpose = 'invitation'
    ))
  end);
$$;

-- Whether a profile may go with the person: readers have never seen it, no article uses it, and nobody has it but somebody
-- who is erased (leaving BR3.7).
create function editorial.is_unused_profile(p_profile public.contributors)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_profile.id is not null
    and (p_profile.visible_from <= now()) is not true
    and not editorial.is_desk(p_profile)
    and not exists (select 1 from editorial.contributors c where c.profile_id = p_profile.id and c.erased_at is null)
    and not exists (select 1 from editorial.articles w where w.contributor_id = p_profile.id)
    and not exists (select 1 from public.articles p where p.contributor_id = p_profile.id);
$$;

-- What a night's step is to do at a time, those that have waited longest first (leaving BR3.10). The limits are for one night.
create function editorial.due(p_step text, p_at timestamptz)
returns table (kind text, id uuid)
language sql
stable
set search_path = ''
as $$
  select found.kind, found.id
  from (
    select 'invitation' as kind, c.id, 1 as part, editorial.person_due(c) as since
    from editorial.contributors c
    where p_step = 'texts' and c.removed_at is null and editorial.person_due(c) <= p_at
    union all
    select 'text', t.id, 2, coalesce(c.removed_at, t.saved_at)
    from editorial.contributor_texts t
    join editorial.contributors c on c.id = t.contributor_id
    where p_step = 'texts' and (c.removed_at is not null or t.state = 'declined')
      and editorial.text_fate(t, c.removed_at, p_at) is not null
    union all
    select 'person', c.id, 1, editorial.person_due(c)
    from editorial.contributors c
    where p_step = 'people' and c.removed_at is not null and editorial.person_due(c) <= p_at
    union all
    select 'profile', p.id, 2, p.updated_at
    from public.contributors p
    where p_step = 'people' and editorial.is_unused_profile(p) and editorial.a_year_after(p.updated_at) <= p_at
  ) as found
  order by found.part, found.since, found.id
  limit case p_step when 'texts' then 200 else 50 end;
$$;

comment on function editorial.due(text, timestamptz) is 'What a night''s step (texts or people) is to do at a time, with the ids only (leaving BR3.10).';

-- Removing access --------------------------------------------------------------------------------

-- As in 20261231110000_contributor_decisions.sql: changes a function where only a few words are different, and stops the
-- migration when the words are not there.
create function pg_temp.change(p_function regprocedure, p_from text, p_to text)
returns void
language plpgsql
as $$
declare
  v_definition text := pg_catalog.pg_get_functiondef(p_function);
begin
  if strpos(v_definition, p_from) = 0 then
    raise exception 'The function % does not have the words to change.', p_function;
  end if;
  execute replace(v_definition, p_from, p_to);
end;
$$;

-- A text that comes back because the access was removed is a draft (leaving BR1.4).
select pg_temp.change('editorial.hand_back(editorial.articles, text, uuid, text)',
  $w$case p_kind when 'taken_back' then 'draft' else p_kind end$w$,
  $w$case when p_kind in ('taken_back', 'access_removed') then 'draft' else p_kind end$w$);

-- A record without a person says so.
select pg_temp.change('editorial.record_json(editorial.review_records)',
  $w$'own', p_record.actor = (select auth.uid())$w$, $w$'own', coalesce(p_record.actor = (select auth.uid()), false)$w$);

-- Takes away a person's access, all of it or nothing (leaving BR1.3 to BR1.8): texts that wait are taken back, links stop, and
-- e-mails that wait to the person are given up. Nothing is changed in the account. The button calls it with the editor, and the
-- night without one, for an invitation that has not been used for 12 months. Every submission takes the lock for the addresses
-- too, so none can come in between. Outcomes: removed, state_changed when it already is so, not_found also for an erased person.
create function editorial.remove_access(p_contributor uuid, p_editor uuid, p_at timestamptz)
returns text
language plpgsql
set search_path = ''
as $$
declare
  c editorial.contributors;
  v_first boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  perform 1 from editorial.articles where from_contributor = p_contributor order by id for update;
  perform 1 from public.articles p
  where p.id in (select w.id from editorial.articles w where w.from_contributor = p_contributor)
  order by p.id for update;
  perform 1 from editorial.contributor_texts where contributor_id = p_contributor order by id for update;
  select * into c from editorial.contributors where id = p_contributor for update;
  if c.id is null or c.erased_at is not null then
    return 'not_found';
  end if;
  -- The night looks again, now that nobody else can change it.
  if c.removed_at is not null or (p_editor is null and (editorial.person_due(c) <= p_at) is not true) then
    return 'state_changed';
  end if;

  v_first := not editorial.has_accepted_terms(p_contributor);
  update editorial.contributors
  set removed_at = p_at, profile_id = case when not v_first then profile_id end
  where id = p_contributor;
  if v_first then
    -- The trigger sets when the profile was last changed, so that its 12 months as nobody's begin now (leaving BR1.8).
    update public.contributors set updated_at = now() where id = c.profile_id;
  end if;
  update editorial.access_links set stopped_at = now()
  where contributor_id = p_contributor and used_at is null and stopped_at is null;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.mail'));
  perform editorial.hand_back(w, 'access_removed', p_editor, null)
  from editorial.articles w
  join editorial.contributor_texts t on t.id = w.id
  where t.contributor_id = p_contributor and t.state = 'waiting';
  perform editorial.finish_mail(m.id, false)
  from editorial.outgoing_mail m
  where m.contributor_id = p_contributor and m.kind <> 'submitted' and editorial.mail_waits(m);
  return 'removed';
end;
$$;

comment on function editorial.remove_access(uuid, uuid, timestamptz) is 'Takes away a contributor''s access in one step (leaving BR1.3 to BR1.8). Without an editor only when an invitation is 12 months old (leaving BR3.6).';

-- Whether somebody whose access is given back has to be invited again: they have never accepted the terms, or their account is
-- gone (leaving BR2.2).
create function editorial.must_be_invited(p_contributor editorial.contributors)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not editorial.has_accepted_terms(p_contributor.id)
    or not exists (select 1 from auth.users u where u.id = p_contributor.account_id and u.deleted_at is null);
$$;

-- What the tool calls: access (leaving W1 to W4) ----------------------------------------------------------------------

-- What would happen if the access was removed now (leaving BR1.2), asked of the same function as the night. Each text is counted
-- in exactly one of to_delete, to_keep, declined, published and scheduled. Outcomes: done, or not_found.
create function public.editorial_removal_preview(p_contributor uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  perform editorial.require_editor();
  select * into c from editorial.contributors where id = p_contributor and erased_at is null;
  if c.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  return (
    select jsonb_build_object(
      'outcome', 'done',
      'terms_accepted', editorial.has_accepted_terms(c.id),
      'has_profile', c.profile_id is not null,
      'delete_on', editorial.swedish_day(editorial.texts_end(now())),
      'to_take_back', count(*) filter (where one.state = 'waiting'),
      'to_delete', count(*) filter (where one.line = 'to_delete'),
      'to_keep', count(*) filter (where one.line = 'to_keep'),
      -- Whether changes that nobody has accepted go from one of those that are kept.
      'unsubmitted_changes', coalesce(bool_or(one.line = 'to_keep' and one.changed), false),
      'declined', count(*) filter (where one.line = 'declined'),
      'published', count(*) filter (where one.line = 'published'),
      'scheduled', count(*) filter (where one.line = 'scheduled')
    )
    from (
      select t.state,
        case
          when t.state = 'accepted' then editorial.state_of(p)
          -- Accepted once but never public: deleted 12 months after the decision, whether the access is removed or not.
          when t.state = 'declined' and w.accepted_at is not null and not editorial.once_public(t.id) then 'declined'
          when editorial.text_fate(t, now(), editorial.texts_end(now())) = 'delete' then 'to_delete'
          else 'to_keep'
        end as line,
        editorial.text_fate(t, now(), editorial.texts_end(now())) = 'to_editors' and case
          -- What editors have saved in a text that waits goes along when it is taken back.
          when t.state = 'waiting' then (w.language, w.headline, w.standfirst, w.body, w.lead_image_url, w.lead_image_alt, w.lead_image_credit)
            is distinct from (p.language, p.headline, p.standfirst, p.body, p.lead_image_url, p.lead_image_alt, p.lead_image_credit)
          else (t.language, t.headline, t.standfirst, t.body, t.lead_image_url, t.lead_image_alt, t.lead_image_credit)
            is distinct from (p.language, p.headline, p.standfirst, p.body, p.lead_image_url, p.lead_image_alt, p.lead_image_credit)
        end as changed
      from editorial.contributor_texts t
      left join editorial.articles w on w.id = t.id
      left join public.articles p on p.id = t.id
      where t.contributor_id = c.id
    ) as one
  );
end;
$$;

create function public.editorial_remove_access(p_contributor uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
begin
  return jsonb_build_object('outcome', editorial.remove_access(p_contributor, v_editor, now()));
end;
$$;

-- Gives access back (leaving BR2.1 to BR2.5). The person gets no e-mail here. Outcomes:
--   active           at once, and the person signs in as before
--   must_be_invited  the person is invited again, and the page sends the invitation with the same call as "send again"
--   is_editor        the account or the address is an editor's, and nothing is changed
--   state_changed    the access is not removed
--   not_found        also when the personal data is erased
create function public.editorial_restore_access(p_contributor uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  perform editorial.require_editor();
  select * into c from editorial.contributors where id = p_contributor for update;
  if c.id is null or c.erased_at is not null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if c.removed_at is null then
    return jsonb_build_object('outcome', 'state_changed');
  end if;
  if exists (
    select 1
    from editorial.editors e
    join auth.users u on u.id = e.user_id
    where (u.id = c.account_id or lower(u.email) = c.email) and editorial.is_editor_now(e.user_id)
  ) then
    return jsonb_build_object('outcome', 'is_editor');
  end if;

  if editorial.must_be_invited(c) then
    -- The terms are accepted again with the new account. Which ones were accepted before stays (leaving NFR4.27).
    update editorial.contributors set
      removed_at = null,
      accepted_at = null,
      invited_at = now(),
      account_id = (select u.id from auth.users u where u.id = c.account_id and u.deleted_at is null)
    where id = c.id;
    return jsonb_build_object('outcome', 'must_be_invited');
  end if;
  -- The list shows when it last changed.
  update editorial.contributors set removed_at = null, accepted_at = now() where id = c.id;
  return jsonb_build_object('outcome', 'active');
end;
$$;

comment on function public.editorial_removal_preview(uuid) is 'Editor tool: what happens to a contributor''s texts if the access is removed now (leaving BR1.2).';
comment on function public.editorial_remove_access(uuid) is 'Editor tool: removes a contributor''s access (leaving BR1.1 to BR1.9).';
comment on function public.editorial_restore_access(uuid) is 'Editor tool: gives a contributor access back (leaving BR2.1 to BR2.5).';

-- The list leaves out those whose personal data is erased, and says until which day access can be given back (leaving BR2.6). An
-- invitation that was sent before access was given back is not the one that applies.
select pg_temp.change('public.editorial_access()', words, new_words)
from (values
  ($w$coalesce(c.removed_at, c.accepted_at, newest.sent_at, c.invited_at)$w$,
   $w$coalesce(c.removed_at, c.accepted_at, case when newest.sent_at >= c.invited_at then newest.sent_at end, c.invited_at)$w$),
  ($w$'was_sent', newest.sent_at is not null,$w$, $w$'was_sent', coalesce(newest.sent_at >= c.invited_at, false),
          'restore_until', case when c.removed_at is not null then editorial.swedish_day(editorial.person_due(c)) end,$w$),
  ($w$    cross join lateral editorial.newest_invitation(c.id) as newest
$w$, $w$    cross join lateral editorial.newest_invitation(c.id) as newest
    where c.erased_at is null
$w$)
) as changed (words, new_words);

-- An address of a removed person: whether giving access back takes an invitation, and until when unpublished texts are kept. It does
-- not say whether there were any (leaving BR2.4). Erased people have no address, and their account may belong to somebody new.
select pg_temp.change('public.access_invite(uuid, uuid, text, text, text, text)', words, new_words)
from (values
  ('c.email <> v_email', 'c.email is distinct from v_email'),
  ('where lower(u.email) = v_email and u.deleted_at is null',
   'where lower(u.email) = v_email and u.deleted_at is null and tied.erased_at is null'),
  ($w$      'since', coalesce(c.removed_at, c.accepted_at, c.invited_at)
    );$w$, $w$      'since', coalesce(c.removed_at, c.accepted_at, c.invited_at)
    ) || case when c.removed_at is null then '{}' else jsonb_build_object(
      'must_be_invited', editorial.must_be_invited(c),
      'texts_until', editorial.swedish_day(editorial.texts_end(c.removed_at)),
      'texts_kept', now() < editorial.texts_end(c.removed_at)
    ) end;$w$)
) as changed (words, new_words);

-- Accounts (leaving BR3.8) ---------------------------------------------------------------------------------------------

-- Whether an account may be deleted. It is shared with Fulcrum, so this is asked twice for each. Answers:
--   keep       Torgny did not make it, or somebody uses it: Fulcrum, an editor now or before, or another person here who has it
--              or is invited to its address
--   uncertain  Fulcrum's tables are not as they were, so nobody can know
--   delete     none of these
-- That Torgny made it is seen on the account itself: only Torgny's function writes that id, whoever's it is. Row security is
-- off, so that a rule that hid rows would be an error, and so uncertain, and never look like nobody uses the account.
create function editorial.account_use(p_account uuid)
returns text
language plpgsql
stable
set search_path = ''
set row_security = off
as $$
declare
  u auth.users;
  v_used boolean;
begin
  select * into u from auth.users where id = p_account;
  if u.raw_app_meta_data ->> 'torgny_contributor' is null
    or exists (select 1 from editorial.editors e where e.user_id = p_account)
    or exists (select 1 from editorial.contributors c where c.account_id = p_account and c.erased_at is null)
    or editorial.is_invited_account(p_account) then
    return 'keep';
  end if;
  if (
    select count(*)
    from pg_catalog.pg_attribute a
    join pg_catalog.pg_class r on r.oid = a.attrelid
    join pg_catalog.pg_namespace n on n.oid = r.relnamespace
    where n.nspname = 'fulcrum' and r.relkind in ('r', 'p') and not a.attisdropped
      and (r.relname, a.attname) in (('readers', 'user_id'), ('invitations', 'email'))
  ) <> 2 then
    return 'uncertain';
  end if;
  execute 'select exists (select 1 from fulcrum.readers where user_id = $1)
    or exists (select 1 from fulcrum.invitations where lower(btrim(email)) = lower($2))'
  into v_used
  using p_account, u.email;
  return case v_used when true then 'keep' when false then 'delete' else 'uncertain' end;
exception when others then
  return 'uncertain';
end;
$$;

comment on function editorial.account_use(uuid) is 'Whether an account may be deleted: delete, keep or uncertain (leaving BR3.8). The only function that reads Fulcrum''s tables. If they change, correct it in a new migration.';

-- Whether somebody who is invited, and has not come in yet, has the account's address.
create function editorial.is_invited_account(p_account uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join editorial.contributors c on c.email = lower(u.email)
    where u.id = p_account and c.account_id is null and c.removed_at is null
  );
$$;

-- The accounts of a person: the one that is tied to them, and one that an interrupted invitation made.
create function editorial.accounts_of(p_contributor uuid)
returns setof uuid
language sql
stable
set search_path = ''
as $$
  select c.account_id from editorial.contributors c where c.id = p_contributor and c.account_id is not null
  union
  select u.id from auth.users u where u.raw_app_meta_data ->> 'torgny_contributor' = p_contributor::text;
$$;

-- The account of an erased person that is to be deleted now, or null.
create function editorial.account_to_delete(p_contributor uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select account
  from editorial.accounts_of(p_contributor) as account
  where exists (
      select 1 from editorial.contributors c
      where c.id = p_contributor and c.erased_at is not null and c.account_done_at is null
    )
    and editorial.account_use(account) = 'delete'
  order by account
  limit 1;
$$;

-- Lets go of an erased person's account, and deletes the row if nothing points to it. The caller has seen that it may.
create function editorial.let_go_of_account(p_contributor uuid)
returns void
language sql
set search_path = ''
as $$
  update editorial.contributors set account_id = null, account_done_at = now()
  where id = p_contributor and erased_at is not null;
  delete from editorial.contributors c
  where c.id = p_contributor and c.erased_at is not null
    and not exists (select 1 from editorial.contributor_texts t where t.contributor_id = c.id)
    and not exists (select 1 from editorial.articles w where w.from_contributor = c.id)
    and not exists (select 1 from editorial.terms_acceptances a where a.contributor_id = c.id)
    and not exists (select 1 from editorial.access_links l where l.contributor_id = c.id);
$$;

-- Settles an erased person's account when there is none left to delete: it is gone, or it is kept. Not while that is uncertain,
-- and not while somebody is invited to its address, since the account is found again if the invitation is never used.
create function editorial.settle_account(p_contributor uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from editorial.contributors
  where id = p_contributor and erased_at is not null and account_done_at is null
  for update;
  if found and not exists (
    select 1 from editorial.accounts_of(p_contributor) as account
    where editorial.account_use(account) <> 'keep' or editorial.is_invited_account(account)
  ) then
    perform editorial.let_go_of_account(p_contributor);
  end if;
end;
$$;

-- As before, with two differences: an account that only an erased person had belongs to whoever has its address now, and it was made
-- for Torgny if it carries any id that Torgny wrote, also an earlier person's (leaving NFR4.25).
select pg_temp.change('editorial.account_contributor()', 'where tied.account_id = u.id',
  'where tied.account_id = u.id and tied.erased_at is null');
select pg_temp.change('public.contributor_accept_terms(uuid, date)', words, new_words)
from (values
  ($w$  if c.account_id is null then
$w$, $w$  if c.account_id is null then
    perform editorial.let_go_of_account(earlier.id)
    from editorial.contributors earlier
    where earlier.account_id = auth.uid() and earlier.erased_at is not null;
$w$),
  ($w$u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text$w$, $w$u.raw_app_meta_data ->> 'torgny_contributor' is not null$w$)
) as changed (words, new_words);

-- Deleting one at a time ----------------------------------------------------------------------------------------------

-- Does what is due with one text, or nothing (leaving BR3.1 to BR3.4). Answers what it did: delete, to_editors or null.
create function editorial.clean_text(p_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  t editorial.contributor_texts;
  p public.articles;
  v_fate text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  perform 1 from editorial.articles where id = p_id for update;
  select * into p from public.articles where id = p_id for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform 1 from editorial.contributors where id = t.contributor_id for update;
  select editorial.text_fate(t, c.removed_at, now()) into v_fate
  from editorial.contributors c
  where c.id = t.contributor_id;

  -- A removal takes every waiting text back. One that waits all the same is left, and the monitor says that it is late.
  if v_fate is null or t.state = 'waiting' then
    return null;
  end if;
  if v_fate = 'delete' then
    -- Pictures that editors added (leaving NFR4.28). The contributor's own follow in the next cleaning of pictures.
    perform editorial.list_unused_images(p_id, null);
    perform editorial.delete_text(p_id);
    return v_fate;
  end if;

  -- The public row keeps its content when a text is taken down or loses its time, so it is always the version that was last public
  -- or accepted. Nothing is written in it.
  if p.id is null then
    raise exception 'The accepted version of a text is missing.' using errcode = 'P0002';
  end if;
  update editorial.articles set
    slug = p.slug,
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    format = p.format,
    sections = p.sections,
    coverage_area = p.coverage_area,
    topic = p.topic,
    contributor_id = p.contributor_id,
    paired_article_id = p.paired_article_id,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    lead_image_source_url = p.lead_image_source_url,
    held_by = 'editors',
    revision = revision + 1
  where id = p_id;
  update editorial.contributor_texts set
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    state = 'draft',
    changed_by_editor = false,
    revision = revision + 1,
    saved_at = now()
  where id = p_id;
  return v_fate;
end;
$$;

comment on function editorial.clean_text(uuid) is 'Deletes one text, or gives it to the editors, if it is time (leaving BR3.1 to BR3.4).';

-- Deletes a profile that nobody has seen and nobody uses, with the file of its portrait: together with its person, or on its own
-- when it has been nobody's for 12 months. Answers whether it did.
create function editorial.delete_profile(p_profile uuid, p_with_person boolean)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  p public.contributors;
  v_portrait text;
begin
  perform 1 from editorial.contributors where profile_id = p_profile for update;
  select * into p from public.contributors where id = p_profile for update;
  if not editorial.is_unused_profile(p) or (not p_with_person and editorial.a_year_after(p.updated_at) > now()) then
    return false;
  end if;
  update editorial.contributors set profile_id = null where profile_id = p_profile;
  delete from public.contributors where id = p_profile;
  v_portrait := substring(p.portrait_url
    from '/storage/v1/object/public/images/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|webp))');
  -- The list says which article a file was in. Here it is the profile: nothing but the name is used.
  insert into editorial.image_deletions (name, article_id)
  select v_portrait, p_profile where v_portrait is not null and not editorial.image_is_used(v_portrait)
  on conflict (name) do nothing;
  return true;
end;
$$;

-- Deletes a person's personal data, if it is time and none of their texts waits for its own night (leaving BR3.5 to BR3.7). What
-- remains is a row with an id and times, for published texts and accepted terms. Answers whether it did.
create function editorial.erase_person(p_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  perform 1 from editorial.contributor_texts where contributor_id = p_id order by id for update;
  select * into c from editorial.contributors where id = p_id for update;
  if c.id is null or c.removed_at is null or (editorial.person_due(c) <= now()) is not true
    or exists (
      select 1 from editorial.contributor_texts t
      where t.contributor_id = p_id and editorial.text_fate(t, c.removed_at, now()) is not null
    ) then
    return false;
  end if;
  if c.account_id is not null then
    -- As when a link is used.
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtext('editorial.account'), pg_catalog.hashtext(c.account_id::text));
  end if;
  delete from editorial.access_links where contributor_id = p_id;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.mail'));
  perform editorial.finish_mail(m.id, false) from editorial.outgoing_mail m where m.contributor_id = p_id;
  update editorial.outgoing_mail set contributor_id = null where contributor_id = p_id;
  delete from editorial.review_records r
  using editorial.contributor_texts t
  where t.id = r.text_id and t.contributor_id = p_id;

  update editorial.contributors set name = null, email = null, message_language = null, erased_at = now() where id = p_id;
  perform editorial.delete_profile(c.profile_id, true);
  perform editorial.settle_account(p_id);
  return true;
end;
$$;

comment on function editorial.erase_person(uuid) is 'Deletes one person''s personal data if it is time (leaving BR3.5 to BR3.7).';

-- The nights (leaving BR3.10) --------------------------------------------------------------------------------------------

-- Does one thing on the list, if it is still time. Answers whether something was deleted.
create function editorial.clean_one(p_kind text, p_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  case p_kind
    when 'invitation' then
      perform editorial.remove_access(p_id, null, now());
      return false;
    when 'text' then return editorial.clean_text(p_id) is not distinct from 'delete';
    when 'person' then return editorial.erase_person(p_id);
    when 'profile' then return editorial.delete_profile(p_id, false);
  end case;
end;
$$;

-- Links that stopped working 30 days ago, but never a person's newest invitation, and never the newest that was sent: the list and
-- the 12 months count from them (leaving BR3.9).
create function editorial.delete_old_links()
returns void
language sql
set search_path = ''
as $$
  delete from editorial.access_links l
  where least(l.used_at, l.stopped_at, l.valid_until) < now() - interval '30 days'
    and (l.purpose = 'password' or (
      l.fingerprint is distinct from (editorial.newest_invitation(l.contributor_id)).fingerprint
      and (l.sent_at is null or exists (
        select 1 from editorial.access_links newer
        where newer.contributor_id = l.contributor_id and newer.purpose = 'invitation'
          and (newer.sent_at, newer.made_at) > (l.sent_at, l.made_at)
      ))
    ));
$$;

-- The three procedures save along the way, so they can have neither "set search_path" nor the rights of their owner. Every name is
-- written with its schema. Only the owner of the database may run them, which the jobs do (leaving NFR1.61).
create procedure editorial.clean_each(p_step text)
language plpgsql
as $$
declare
  v_run bigint;
  v_due jsonb;
  v_one jsonb;
  v_deleted integer := 0;
  v_failed boolean := false;
begin
  insert into editorial.cleaning_runs (step) values (p_step) returning id into v_run;
  commit;
  select coalesce(jsonb_agg(jsonb_build_object('kind', due.kind, 'id', due.id) order by due.place), '[]') into v_due
  from editorial.due(p_step, now()) with ordinality as due (kind, id, place);

  for v_place in 0 .. jsonb_array_length(v_due) - 1 loop
    v_one := v_due -> v_place;
    begin
      if editorial.clean_one(v_one ->> 'kind', (v_one ->> 'id')::uuid) then
        v_deleted := v_deleted + 1;
      end if;
    exception when others then
      -- Never the message, which can hold what is in a row (leaving NFR7.119).
      v_failed := true;
      raise warning 'cleaning % % failed: %', v_one ->> 'kind', v_one ->> 'id', sqlstate;
    end;
    -- What this one did, and its locks, are let go of before the next one.
    commit;
  end loop;

  if p_step = 'texts' then
    delete from editorial.cleaning_runs where began_at < now() - interval '90 days';
  else
    perform editorial.delete_old_links();
  end if;
  update editorial.cleaning_runs set succeeded_at = case when not v_failed then now() end, deleted = v_deleted where id = v_run;
end;
$$;

create procedure editorial.clean_texts()
language plpgsql
as $$
begin
  call editorial.clean_each('texts');
end;
$$;

create procedure editorial.clean_people()
language plpgsql
as $$
begin
  call editorial.clean_each('people');
end;
$$;

comment on procedure editorial.clean_texts() is 'Run every night by the job "texts-clean": invitations that nobody used, and texts (leaving BR3.10).';
comment on procedure editorial.clean_people() is 'Run every night by the job "people-clean": people, old links and profiles that nobody has (leaving BR3.10).';

-- Beside the function `feed`, whose address every release writes (editorial.set_feed_address). Without that address, as on a
-- developer's computer, nothing happens.
create function editorial.start_account_cleaning()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_address text := (select decrypted_secret from vault.decrypted_secrets where name = 'feed_address');
begin
  if v_address is null or v_address !~ '/feed$' then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_address, '/feed$', '/access'),
    body := '{"action": "clean"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    timeout_milliseconds := 30000
  );
end;
$$;

comment on function editorial.start_account_cleaning() is 'Run every night by the job "accounts-clean": asks the function "access" to delete accounts (leaving BR3.8).';

select cron.schedule('texts-clean', '41 2 * * *', 'call editorial.clean_texts()');
select cron.schedule('people-clean', '51 2 * * *', 'call editorial.clean_people()');
select cron.schedule('accounts-clean', '1 3 * * *', 'select editorial.start_account_cleaning()');

-- Function "access" only -----------------------------------------------------------------------------------------------

-- Settles what can be settled without deleting an account, and gives the accounts to delete, at most 20 (leaving BR3.8). Anybody
-- can ask the function for it, so a run that began in the last hour is the same run.
create function public.access_accounts_to_delete()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_due jsonb;
begin
  perform editorial.settle_account(waiting.id)
  from (
    select c.id from editorial.contributors c
    where c.erased_at is not null and c.account_done_at is null
    order by c.erased_at, c.id
  ) as waiting;

  select coalesce(jsonb_agg(jsonb_build_object('contributor_id', due.id, 'account_id', due.account)), '[]') into v_due
  from (
    select c.id, account
    from editorial.contributors c
    cross join lateral editorial.account_to_delete(c.id) as account
    where c.erased_at is not null and c.account_done_at is null and account is not null
    order by c.erased_at, c.id
    limit 20
  ) as due;

  if not exists (select 1 from editorial.cleaning_runs where step = 'accounts' and began_at > now() - interval '1 hour') then
    insert into editorial.cleaning_runs (step) values ('accounts');
  end if;
  if v_due = '[]' then
    perform editorial.accounts_cleaned(0);
  end if;
  return v_due;
end;
$$;

-- Counts in the latest run, which has succeeded when nothing is left to delete.
create function editorial.accounts_cleaned(p_deleted integer)
returns void
language sql
set search_path = ''
as $$
  update editorial.cleaning_runs set
    deleted = deleted + p_deleted,
    succeeded_at = coalesce(succeeded_at, case when not exists (
      select 1 from editorial.contributors c
      where c.erased_at is not null and c.account_done_at is null and editorial.account_to_delete(c.id) is not null
    ) then now() end)
  where id = (select max(id) from editorial.cleaning_runs where step = 'accounts');
$$;

-- Asked again directly before a deletion. Outcomes: delete with the account, keep, or uncertain.
create function public.access_account_check(p_contributor uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_account uuid := editorial.account_to_delete(p_contributor);
begin
  if v_account is not null then
    return jsonb_build_object('outcome', 'delete', 'account_id', v_account);
  end if;
  return jsonb_build_object('outcome', case when exists (
    select 1 from editorial.accounts_of(p_contributor) as account where editorial.account_use(account) = 'uncertain'
  ) then 'uncertain' else 'keep' end);
end;
$$;

-- An account is gone. Lets go of it, unless the person had another one.
create function public.access_account_done(p_contributor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform editorial.settle_account(p_contributor);
  perform editorial.accounts_cleaned(1);
end;
$$;

-- For the monitor (leaving BR3.11). "late" is whether something was already due 26 hours ago: a day, and two hours for the time
-- between two nights. An account that nobody could delete before is late from when the last invitation to its address ended.
create function public.access_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'late', exists (select 1 from editorial.due('texts', now() - interval '26 hours'))
      or exists (select 1 from editorial.due('people', now() - interval '26 hours'))
      or exists (
        select 1
        from editorial.contributors c
        join auth.users u on u.id = editorial.account_to_delete(c.id)
        where c.erased_at is not null and c.account_done_at is null
          and greatest(c.erased_at, (
            select max(invited.removed_at) from editorial.contributors invited where invited.email = lower(u.email)
          )) < now() - interval '26 hours'
      ),
    'uncertain_account', exists (
      select 1
      from editorial.contributors c
      cross join lateral editorial.accounts_of(c.id) as account
      where c.erased_at is not null and c.account_done_at is null and editorial.account_use(account) = 'uncertain'
    )
  );
$$;

comment on function public.access_accounts_to_delete() is 'Function "access" only: the accounts of erased people that are to be deleted (leaving BR3.8).';
comment on function public.access_account_check(uuid) is 'Function "access" only: whether an erased person''s account may still be deleted (leaving BR3.8).';
comment on function public.access_account_done(uuid) is 'Function "access" only: records that an erased person''s account is gone (leaving BR3.8).';
comment on function public.access_status() is 'Function "access" only: whether a deletion is late, and whether it is uncertain if Fulcrum uses an account (leaving BR3.11).';

-- Profiles that move (leaving BR3.7) ------------------------------------------------------------------------------------

-- As before, but worked out from every article that has the profile as byline, whoever wrote it, so that it also works after the
-- profile has moved to a new row for the same person. A time that has passed is never changed.
drop function editorial.set_visible_from(uuid);
create function editorial.set_visible_from(p_profile uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_first timestamptz;
begin
  -- For itself alone, so that two texts that are released at the same moment see each other's time. Not a stronger lock: both
  -- calls have already pointed to the profile, and would wait for each other.
  perform 1 from public.contributors where id = p_profile for no key update;
  select min(p.published_at) into v_first
  from public.articles p
  where p.contributor_id = p_profile and p.status = 'published';
  update public.contributors set visible_from = v_first
  where id = p_profile and (visible_from <= now()) is not true and visible_from is distinct from v_first;
end;
$$;

create or replace function editorial.public_article_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from editorial.articles where id = new.id and from_contributor is not null) then
    perform editorial.set_visible_from(new.contributor_id);
  end if;
  return null;
end;
$$;

-- An erased person cannot get a profile.
select pg_temp.change('editorial.lock_for_profile(uuid)', 'where id = p_contributor for update', 'where id = p_contributor and erased_at is null for update');

-- One that only an erased person has is free. It moves in the same step: their articles keep it as their byline.
select pg_temp.change('editorial.connect_profile(uuid, uuid)', words, new_words)
from (values
  ($w$  update editorial.contributors set profile_id = p_profile where id = p_contributor;$w$,
   $w$  update editorial.contributors set profile_id = null where profile_id = p_profile and erased_at is not null;
  update editorial.contributors set profile_id = p_profile where id = p_contributor;$w$),
  ('editorial.set_visible_from(p_contributor)', 'editorial.set_visible_from(p_profile)')
) as changed (words, new_words);
select pg_temp.change('public.editorial_connect_profile(uuid, uuid)', words, new_words)
from (values
  ('  select * into v_profile from public.contributors where id = p_profile for update;',
   $w$  -- The one it may move from is locked before the profile, as when a text of theirs is published.
  perform 1 from editorial.contributors where profile_id = p_profile and erased_at is not null for update;
  select * into v_profile from public.contributors where id = p_profile for update;$w$),
  ('select 1 from editorial.contributors where profile_id = p_profile)',
   'select 1 from editorial.contributors where profile_id = p_profile and erased_at is null)')
) as changed (words, new_words);
select pg_temp.change('editorial.contributor_json(public.contributors)', 'on owner.profile_id = p_contributor.id',
  'on owner.profile_id = p_contributor.id and owner.erased_at is null');

-- The guard --------------------------------------------------------------------------------------------------------------

-- What the guard lets be deleted. It sees the text, and not who is asking: the function that deletes checks that.
--   * A draft or returned text: its contributor and the night if it has never been public (pictures BR6.1, leaving BR3.2), and an
--     administrator if it has (leaving BR4.1) or is in the archive (after BR5.1)
--   * A declined text: the night if it has never been public (leaving BR3.1), and an administrator if it has
--   * A text that waits and has once been public: an administrator
-- Never one that waits for its first decision, and never one that is published or scheduled.
create or replace function editorial.may_be_deleted(p_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from editorial.articles w
    join editorial.contributor_texts t on t.id = w.id
    left join public.articles p on p.id = w.id
    where w.id = p_id and editorial.state_of(p) = 'draft' and (
      t.state in ('draft', 'returned', 'declined')
      or (t.state = 'waiting' and editorial.once_public(p_id)))
  );
$$;

-- The byline. The editors' version may keep the one it has, or have the writer's present profile. The public version always has the
-- same as the editors' version, from which it is made. Correcting, taking down and publishing again then work whoever has the
-- profile now (leaving NFR7.94). The function is checked after each change, so the variable goes first.
select pg_temp.change('editorial.refuse_contributor_change()', words, new_words)
from (values
  ($w$  v_held_by text;
$w$, $w$  v_held_by text;
  v_byline uuid;
$w$),
  ('select from_contributor, held_by into v_from, v_held_by from editorial.articles',
   'select from_contributor, held_by, contributor_id into v_from, v_held_by, v_byline from editorial.articles'),
  ($w$    v_refused := new.contributor_id is not null and not exists (
      select 1 from editorial.contributors c where c.id = v_from and c.profile_id = new.contributor_id);$w$,
   $w$    if tg_table_schema = 'public' then
      v_refused := new.contributor_id is distinct from v_byline;
    elsif tg_op = 'INSERT' or new.contributor_id is distinct from old.contributor_id then
      v_refused := new.contributor_id is not null and not exists (
        select 1 from editorial.contributors c where c.id = v_from and c.profile_id = new.contributor_id);
    end if;$w$)
) as changed (words, new_words);

-- Deleting for good, and what editors see -----------------------------------------------------------------------------------

-- Whether the signed-in person may delete a contributor's text for good without archiving it: an administrator, when it has once been
-- public and is not published or scheduled now (leaving BR4.1).
create function editorial.can_delete(p_article editorial.articles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_article.from_contributor is not null
    and editorial.once_public(p_article.id)
    and not exists (select 1 from public.articles p where p.id = p_article.id and editorial.state_of(p) <> 'draft')
    and editorial.is_admin_now();
$$;

-- As before, with one more state (leaving BR4.4):
--   left  somebody without access holds it, until it becomes the editors' or is deleted (public.editorial_records)
create or replace function editorial.held_state(p_article editorial.articles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when t.state in ('waiting', 'declined') then t.state
    when t.state = 'accepted' then null
    when p_article.held_by = 'contributor' and c.removed_at is not null then 'left'
    when t.state = 'returned' then 'returned'
    when p_article.held_by = 'contributor' then 'working'
    when c.removed_at is null then 'unchanged'
  end
  from editorial.contributor_texts t
  join editorial.contributors c on c.id = t.contributor_id
  where t.id = p_article.id and p_article.from_contributor is not null;
$$;

-- The name of a text's writer, for editors: when the person has been erased the one that readers see, or null (leaving NFR7.107).
create function editorial.writer_name(p_contributor editorial.contributors, p_byline uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(p_contributor.name, (select profile.name from public.contributors profile where profile.id = p_byline));
$$;

-- What the page for an article gets moves inside, so that a declined text can be read with the same words. It also says whether the
-- text can be deleted for good.
alter function editorial.article_json(uuid) rename to any_article_json;
select pg_temp.change('editorial.any_article_json(uuid)', words, new_words)
from (values
  ($w$'contributor_name', c.name,$w$, $w$'contributor_name', editorial.writer_name(c, w.contributor_id),$w$),
  ($w$'profile_missing', c.profile_id is null,$w$, $w$'profile_missing', c.profile_id is null and c.erased_at is null,
      'can_delete', editorial.can_delete(w),$w$),
  (' and editorial.is_open(w)', '')
) as changed (words, new_words);

create function editorial.article_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select editorial.any_article_json(w.id) from editorial.articles w where w.id = p_id and editorial.is_open(w);
$$;

-- A declined text that is in the list of articles, as it was declined (leaving BR4.3). Outcomes: done, or not_found, also for a text
-- that was never accepted: only its decisions can be read.
create function public.editorial_declined_text(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return coalesce(
    (
      select jsonb_build_object('outcome', 'done', 'article', editorial.any_article_json(w.id))
      from editorial.articles w
      join editorial.contributor_texts t on t.id = w.id
      where w.id = p_id and w.accepted_at is not null and t.state = 'declined'
    ),
    jsonb_build_object('outcome', 'not_found')
  );
end;
$$;

comment on function public.editorial_declined_text(uuid) is 'Editor tool: a declined text that is in the list of articles, to read (leaving BR4.3).';

-- The page for a text that editors do not have: from which day they get it or it is deleted, and what a deletion needs. An accepted text is also found
-- when its writer has been erased, and its records with them.
select pg_temp.change('public.editorial_records(uuid)', words, new_words)
from (values
  ($w$'contributor_name', c.name,$w$, $w$'contributor_name', editorial.writer_name(c, w.contributor_id),
        'has_access', c.removed_at is null,
        'revision', w.revision,
        'once_public', editorial.once_public(w.id),
        'can_delete', editorial.can_delete(w),
        'editors_from', case when editorial.held_state(w) = 'left'
          and editorial.text_fate(t, c.removed_at, editorial.texts_end(c.removed_at)) = 'to_editors' then
          editorial.swedish_day(editorial.texts_end(c.removed_at)) end,
        'deleted_on', case when editorial.held_state(w) = 'left'
          and editorial.text_fate(t, c.removed_at, editorial.texts_end(c.removed_at)) = 'delete' then
          editorial.swedish_day(editorial.texts_end(c.removed_at)) end,$w$),
  ('newest.id is not null', '(newest.id is not null or w.accepted_at is not null)')
) as changed (words, new_words);

-- Editors open the pictures of a declined text that they can read, and only those in the version that was declined
-- (leaving NFR1.60).
select pg_temp.change('editorial.may_open_picture(text)', $w$w.held_by = 'editors' and used.address = '/bilder/' || p_name$w$,
  $w$used.address = '/bilder/' || p_name and (
      w.held_by = 'editors'
      or (t.state = 'declined' and w.accepted_at is not null
        and used.address in (select editorial.pictures_in(w.body, w.lead_image_url))))$w$);

-- As before (20261231130000_after_the_decision.sql). A contributor's text that has once been public need not be archived, whoever
-- holds it (leaving BR4.1). The page then also sends who had the text, since a contributor who saves or loses the access does not
-- change the editors' version (leaving BR4.2). Outcomes as before. state_changed also when it is published or scheduled.
drop function public.editorial_delete(uuid, integer, text);
create function public.editorial_delete(
  p_id uuid, p_revision integer, p_reason text, p_contributor_state text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
  p public.articles;
  v_images text[];
begin
  if not editorial.is_admin_now() then
    return jsonb_build_object('outcome', 'not_allowed');
  end if;
  -- The address is given up under the same lock as it is given out.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select * into w from editorial.articles where id = p_id for update;
  if w.from_contributor is not null and w.archived_at is null and editorial.once_public(p_id) then
    select * into p from public.articles where id = p_id for update;
    perform 1 from editorial.contributor_texts where id = p_id for update;
    perform 1 from editorial.contributors where id = w.from_contributor for update;
    if editorial.state_of(p) <> 'draft' or editorial.held_state(w) is distinct from p_contributor_state then
      return editorial.state_changed_json(w);
    end if;
    if p_revision is distinct from w.revision then
      return editorial.conflict(w);
    end if;
  else
    w := editorial.lock_article(p_id);
    if w.id is null then
      return editorial.not_there(p_id);
    end if;
    if p_revision is distinct from w.revision then
      return editorial.conflict(w);
    end if;
    if w.archived_at is null then
      return jsonb_build_object('outcome', 'not_archived');
    end if;
    select * into p from public.articles where id = p_id;
    if w.from_contributor is not null then
      perform 1 from editorial.contributor_texts where id = p_id for update;
      perform 1 from editorial.contributors where id = w.from_contributor for update;
    end if;
  end if;

  -- 1. The files that nothing else uses, which the tool may then remove (archive FR4.6).
  v_images := editorial.list_unused_images(p_id, v_editor);

  -- 2. The record, which outlives the article (archive FR5.2), and the address, which is never given out
  --    again (archive FR4.7).
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'deleted', w.slug, w.headline, v_editor, v_reason);
  insert into editorial.deleted_slugs (slug)
  select distinct s from unnest(array[w.slug, p.slug]) as s where s is not null
  on conflict (slug) do nothing;

  -- 3. Everything about it. The other side of a pair is unpaired by "on delete set null" (archive FR4.4).
  if w.from_contributor is not null then
    perform editorial.delete_text(p_id);
  else
    -- A draft run stays, with its cost, but without the article's text (archive FR4.5).
    update editorial.draft_runs set deleted_article_id = article_id, article_id = null, claims = null
    where article_id = p_id;
    -- The links, the record of publications with its copies, the public row and the working version (archive FR4.3).
    delete from editorial.article_analyses where article_id = p_id;
    delete from editorial.article_events where article_id = p_id;
    delete from public.articles where id = p_id;
    delete from editorial.articles where id = p_id;
  end if;
  return jsonb_build_object('outcome', 'done', 'images', to_jsonb(v_images));
end;
$$;

comment on function public.editorial_delete(uuid, integer, text, text) is 'Editor tool: deletes an archived article, or a contributor''s text that has once been public, permanently, for an administrator (archive FR4, leaving BR4.1).';

-- Two faults in earlier parts ------------------------------------------------------------------------------------------------

-- Two e-mails with links for a password that were sent at the same moment could each leave the other's link. The lock that counts them
-- is taken first, so that one call at a time stops the older ones (leaving BR6.1).
select pg_temp.change('public.access_sent(text, text)', $w$begin
  update editorial.access_links$w$, $w$begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.code_mails'));
  update editorial.access_links$w$);

-- An e-mail that got no answer may have arrived. It counts for 24 hours also when a later attempt is refused (leaving BR6.2).
create or replace function editorial.mail_counts(p_mail editorial.outgoing_mail)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(p_mail.tried_at > now() - interval '24 hours', false)
      and coalesce(p_mail.failure, 'unreachable') = 'unreachable'
    or coalesce(p_mail.unanswered_at > now() - interval '24 hours', false);
$$;
select pg_temp.change('public.mail_next()', 'tried_at = now(), failure = null',
  $w$tried_at = now(), failure = null,
    unanswered_at = case
      when m.tried_at is not null and coalesce(m.failure, 'unreachable') = 'unreachable' then m.tried_at
      else m.unanswered_at end$w$);

drop function pg_temp.change(regprocedure, text, text);

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves.
revoke execute on all functions in schema editorial from public;
revoke execute on procedure editorial.clean_each(text), editorial.clean_texts(), editorial.clean_people()
from public, anon, authenticated, service_role;

revoke execute on function
  public.access_accounts_to_delete(),
  public.access_account_check(uuid),
  public.access_account_done(uuid),
  public.access_status()
from public, anon, authenticated;

grant execute on function
  public.access_accounts_to_delete(),
  public.access_account_check(uuid),
  public.access_account_done(uuid),
  public.access_status()
to service_role;

revoke execute on function
  public.editorial_removal_preview(uuid),
  public.editorial_remove_access(uuid),
  public.editorial_restore_access(uuid),
  public.editorial_declined_text(uuid),
  public.editorial_delete(uuid, integer, text, text)
from public, anon;

grant execute on function
  public.editorial_removal_preview(uuid),
  public.editorial_remove_access(uuid),
  public.editorial_restore_access(uuid),
  public.editorial_declined_text(uuid),
  public.editorial_delete(uuid, integer, text, text)
to authenticated;
