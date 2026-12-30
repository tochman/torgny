-- Getting in as a contributor, the second part of US-0201: the terms, people who already have an account, and
-- forgotten passwords. Ids such as "entry BR2.3" are those of this part's rules, and "writing BR2.4" those of
-- the first part, 20261231090000_contributor_writing.sql, whose functions are replaced here where they change.
--
-- How it fits together:
--   * A person is active when they have accepted the terms, and no longer when they have chosen a password
--     (entry BR1.5). The words are in src/domain/contributorTerms.ts. The database knows only the versions.
--   * An account that somebody already has, for example in Fulcrum, is found by its confirmed address and tied
--     to the invitation when the person accepts the terms (entry BR2.3). It is never changed.
--   * A link for a forgotten password names the account it is for, and works for editors too (entry BR3.4).
--
-- Locks are taken in the same order as before, with the account added: the counter of e-mails, the addresses,
-- the article, the text, the contributor, the account, the link.
--
-- Everything is added, and the functions keep their form, so the site and the functions that are live before
-- the release keep working. It can stay in place after a rollback.

-- A new password must end earlier sign-ins (entry BR3.5). The release stops here if that is not possible.
do $$
begin
  if row_security_active('auth.sessions') then
    raise exception 'The database may not end sign-ins: row security hides them.';
  end if;
  delete from auth.sessions where false;
end;
$$;

-- Tables -------------------------------------------------------------------------------

create table editorial.terms_versions (
  -- The day it applies from.
  version date primary key,
  must_be_accepted boolean not null
);

comment on table editorial.terms_versions is 'The versions of the terms for contributors (entry BR1.1). Rows are added by migrations only.';

create table editorial.terms_acceptances (
  contributor_id uuid not null references editorial.contributors (id),
  version date not null references editorial.terms_versions (version),
  accepted_at timestamptz not null default now(),
  primary key (contributor_id, version)
);

comment on table editorial.terms_acceptances is 'Which version of the terms a contributor has accepted, and when (entry BR1.4). Rows are only ever added.';

alter table editorial.terms_versions enable row level security;
alter table editorial.terms_acceptances enable row level security;

-- The same date as CONTRIBUTOR_TERMS_VERSION in src/domain/contributorTerms.ts, which a test compares. It is
-- changed in both places to the day of the release, until this file has been released.
insert into editorial.terms_versions (version, must_be_accepted) values ('2026-12-31', true);

alter table editorial.access_links
  -- Whose password a link for a password may change (entry BR3.4).
  add column account_id uuid references auth.users (id) on delete cascade,
  -- SHA-256 of the address that the e-mail went to. The link stops working when the account gets another one.
  add column address_fingerprint text,
  add constraint access_links_password_has_account
    check (purpose <> 'password' or (account_id is not null and address_fingerprint is not null));

create index access_links_account_idx on editorial.access_links (account_id, made_at desc);

alter table editorial.code_mails
  add column purpose text not null default 'invitation'
    constraint code_mails_purpose_check check (purpose in ('invitation', 'password'));

-- Helpers: people and terms -------------------------------------------------------------------------------------

-- Who the signed-in account belongs to, also before the terms are accepted, or null (entry BR2.3):
--   1. the contributor it is tied to
--   2. otherwise the invited person without an account who has the address that this account has now
-- An account that is tied to somebody, also to somebody removed, never goes on to 2. One that is an editor's,
-- blocked or deleted belongs to nobody.
create function editorial.account_contributor()
returns editorial.contributors
language sql
stable
set search_path = ''
as $$
  select c
  from auth.users u
  join editorial.contributors c on c.account_id = u.id
    or (
      c.account_id is null
      and c.accepted_at is null
      and u.email_confirmed_at is not null
      and c.email = lower(u.email)
      and not exists (select 1 from editorial.contributors tied where tied.account_id = u.id)
    )
  where u.id = (select auth.uid())
    and c.removed_at is null
    and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
    and not editorial.is_editor();
$$;

-- Whether the person must accept the terms before they write (entry BR1.2). Somebody who has never accepted
-- any always must, also if no version is marked: nothing else makes them active.
create function editorial.terms_missing(p_contributor editorial.contributors)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_contributor.accepted_at is null or exists (
    select 1
    from editorial.terms_versions v
    where v.must_be_accepted and not exists (
      select 1 from editorial.terms_acceptances a
      where a.contributor_id = p_contributor.id and a.version >= v.version
    )
  );
$$;

-- Helpers: links ----------------------------------------------------------------------------------------

-- The address of an account that may choose a new password with a link right now, otherwise null (entry BR3.2):
-- an editor's, or one that is tied to a contributor whose access is not removed.
create function editorial.password_address(p_account uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = p_account
    and u.email_confirmed_at is not null
    and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
    and (
      editorial.is_editor_now(u.id)
      or exists (select 1 from editorial.contributors c where c.account_id = u.id and c.removed_at is null)
    );
$$;

create function editorial.address_fingerprint(p_address text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_address, 'utf8')), 'hex');
$$;

-- As before, and for a password the access and the address are looked up again (entry NFR1.18).
create or replace function editorial.link_problem(p_link editorial.access_links)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_link.fingerprint is null then 'unknown'
    when p_link.used_at is not null then 'used'
    when p_link.stopped_at is not null then 'stopped'
    when p_link.valid_until <= now() then 'old'
    when p_link.purpose = 'password' then
      case when p_link.address_fingerprint is distinct from
        editorial.address_fingerprint(editorial.password_address(p_link.account_id)) then 'closed' end
    when not exists (
      select 1 from editorial.contributors c
      where c.id = p_link.contributor_id and editorial.contributor_state(c) = 'invited'
    ) then 'closed'
  end;
$$;

-- As before, and says which e-mail it is (entry BR2.2). The limit counts invitations only. "mail" is:
--   sign_in  the person has a password already: their own account's, or one chosen with an earlier link
--   link     otherwise, also after a try that was interrupted, since the person may not know that password
-- Both save a link and count, so that nothing tells an editor which one it was (entry BR2.4). In the first case
-- its code is in no e-mail.
create or replace function editorial.make_invitation(p_contributor editorial.contributors, p_fingerprint text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_newest editorial.access_links := editorial.newest_invitation(p_contributor.id);
  v_has_password boolean;
begin
  if v_newest.made_at > now() - interval '30 seconds' and v_newest.sent_at is null and v_newest.failure is null then
    return jsonb_build_object('outcome', 'busy');
  end if;

  delete from editorial.code_mails where at <= now() - interval '24 hours';
  -- The limit for the whole of Torgny in 24 hours (writing NFR9.1). It is changed here and nowhere else.
  if (select count(*) from editorial.code_mails where purpose = 'invitation') >= 20 then
    return jsonb_build_object('outcome', 'limit');
  end if;
  insert into editorial.code_mails (purpose) values ('invitation');

  v_has_password := p_contributor.account_id is not null or exists (
    select 1 from auth.users u
    where lower(u.email) = p_contributor.email
      and u.deleted_at is null
      and u.raw_app_meta_data ->> 'torgny_contributor' is distinct from p_contributor.id::text
  );
  update editorial.access_links set stopped_at = now()
  where contributor_id = p_contributor.id and purpose = 'invitation' and used_at is null and stopped_at is null;
  insert into editorial.access_links (fingerprint, purpose, contributor_id, valid_until)
  values (p_fingerprint, 'invitation', p_contributor.id, now() + interval '7 days');
  return jsonb_build_object(
    'outcome', 'send',
    'mail', case when v_has_password then 'sign_in' else 'link' end,
    'name', p_contributor.name,
    'email', p_contributor.email,
    'language', p_contributor.message_language
  );
end;
$$;

-- Function "access" only ------------------------------------------------------------------------------------

-- As before, but an address that now belongs to another contributor's account gives the answer about that
-- contributor. The account could never accept a second invitation, and the person would stay invited for ever.
create or replace function public.access_invite(
  p_editor uuid, p_id uuid, p_name text, p_email text, p_language text, p_fingerprint text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  c editorial.contributors;
  v_tied editorial.contributors;
begin
  if editorial.is_editor_now(p_editor) is not true then
    return jsonb_build_object('outcome', 'refused');
  end if;
  -- One invitation at a time, so that 21 at once give 20 e-mails, and one address one contributor. It is
  -- never held while an e-mail is sent.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.code_mails'));

  if exists (
    select 1
    from editorial.editors e
    join auth.users u on u.id = e.user_id
    where lower(u.email) = v_email and editorial.is_editor_now(e.user_id)
  ) then
    return jsonb_build_object('outcome', 'is_editor');
  end if;

  select * into c from editorial.contributors where id = p_id for update;
  if c.id is not null and c.email <> v_email then
    return jsonb_build_object('outcome', 'invalid');
  end if;
  if c.id is null then
    select * into c from editorial.contributors where email = v_email for update;
  end if;
  select tied.* into v_tied
  from editorial.contributors tied
  join auth.users u on u.id = tied.account_id
  where lower(u.email) = v_email and u.deleted_at is null
  limit 1;
  if v_tied.id is not null then
    c := v_tied;
  end if;
  if c.id <> p_id or c.removed_at is not null then
    return jsonb_build_object(
      'outcome', case editorial.contributor_state(c)
        when 'invited' then 'already_invited' when 'active' then 'already_active' else 'was_removed' end,
      'contributor_id', c.id,
      'name', c.name,
      'since', coalesce(c.removed_at, c.accepted_at, c.invited_at)
    );
  end if;
  -- The same call again, after an answer that never arrived (writing BR1.5).
  if c.accepted_at is not null or (editorial.newest_invitation(c.id)).sent_at is not null then
    return jsonb_build_object('outcome', 'sent');
  end if;

  if c.id is null then
    begin
      insert into editorial.contributors (id, name, email, message_language, invited_by)
      values (p_id, btrim(p_name), v_email, p_language, p_editor)
      returning * into c;
    exception when check_violation or not_null_violation then
      -- The database's own message holds the name and the address, and would end up in its log.
      raise exception 'A field has a value that is not allowed.' using errcode = '22023';
    end;
  end if;
  return editorial.make_invitation(c, p_fingerprint);
end;
$$;

-- Saves a link for a forgotten password, before the e-mail is sent (entry W4). The page has had its answer
-- already, so none of this is ever told to whoever asked. Outcomes:
--   send       with the account's own address, the language, and the id of the contributor or the editor
--   no_access  no such account, or one without access right now (entry BR3.2)
--   limit      three links for the account, or ten e-mails for passwords in all, in 24 hours (entry NFR9.4)
create function public.access_forgot(p_email text, p_language text, p_fingerprint text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account uuid;
  v_address text;
  c editorial.contributors;
begin
  -- Looked up before the lock, so that questions about unknown addresses never hold up an invitation.
  select u.id, editorial.password_address(u.id) into v_account, v_address
  from auth.users u
  where lower(u.email) = lower(btrim(p_email)) and not u.is_sso_user
  limit 1;
  if v_address is null then
    return jsonb_build_object('outcome', 'no_access');
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.code_mails'));
  delete from editorial.code_mails where at <= now() - interval '24 hours';
  if (
    select count(*) from editorial.access_links
    where account_id = v_account and purpose = 'password' and made_at > now() - interval '24 hours'
  ) >= 3 or (select count(*) from editorial.code_mails where purpose = 'password') >= 10 then
    return jsonb_build_object('outcome', 'limit');
  end if;
  insert into editorial.code_mails (purpose) values ('password');

  if not editorial.is_editor_now(v_account) then
    select * into c from editorial.contributors where account_id = v_account;
  end if;
  -- The time is taken while the lock is held, so that two links never have the same (entry NFR9.7).
  insert into editorial.access_links (
    fingerprint, purpose, contributor_id, account_id, address_fingerprint, made_at, valid_until
  )
  values (
    p_fingerprint, 'password', c.id, v_account, editorial.address_fingerprint(v_address), clock_timestamp(),
    clock_timestamp() + interval '1 hour'
  );
  return jsonb_build_object(
    'outcome', 'send',
    'email', v_address,
    'language', coalesce(c.message_language, p_language),
    'id', coalesce(c.id, v_account)
  );
end;
$$;

-- As before. When an e-mail for a password has been taken, the account's older links stop working, and not
-- before (entry NFR7.24). One that is in use right now is left: its call is about to finish it.
create or replace function public.access_sent(p_fingerprint text, p_failure text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l editorial.access_links;
begin
  update editorial.access_links
  set sent_at = case when p_failure is null then now() end,
    failure = p_failure
  where fingerprint = p_fingerprint and sent_at is null
  returning * into l;
  if l.purpose = 'password' and l.sent_at is not null then
    update editorial.access_links set stopped_at = now()
    where account_id = l.account_id and purpose = 'password' and made_at < l.made_at
      and used_at is null and stopped_at is null
      and (reserved_until is null or reserved_until <= now());
  end if;
end;
$$;

-- As before, and says "password" for a link that is for a forgotten one.
create or replace function public.access_open(p_fingerprint text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  l editorial.access_links;
  v_problem text;
begin
  select * into l from editorial.access_links where fingerprint = p_fingerprint;
  v_problem := editorial.link_problem(l);
  return jsonb_build_object(
    'outcome', case when v_problem is null then l.purpose else 'invalid' end,
    'reason', v_problem,
    'contributor_id', l.contributor_id
  );
end;
$$;

-- Locks what a link is about, in the agreed order, and gives the link as it is then.
create function editorial.lock_link(p_fingerprint text)
returns editorial.access_links
language plpgsql
set search_path = ''
as $$
declare
  l editorial.access_links;
begin
  select * into l from editorial.access_links where fingerprint = p_fingerprint;
  perform 1 from editorial.contributors where id = l.contributor_id for update;
  if l.account_id is not null then
    -- Not the row in auth.users, which the account service itself changes meanwhile.
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtext('editorial.account'), pg_catalog.hashtext(l.account_id::text));
  end if;
  select * into l from editorial.access_links where fingerprint = p_fingerprint for update;
  return l;
end;
$$;

-- As before, also for a password. "purpose" says which kind it is. For a password the account is always the
-- one that the link names, and only one link for an account is in use at a time (entry BR3.4, NFR1.19).
create or replace function public.access_reserve(p_fingerprint text, p_mark uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l editorial.access_links := editorial.lock_link(p_fingerprint);
  c editorial.contributors;
  v_problem text := editorial.link_problem(l);
  v_account uuid;
  v_ours boolean;
begin
  if v_problem is not null then
    return jsonb_build_object('outcome', 'invalid', 'reason', v_problem, 'contributor_id', l.contributor_id);
  end if;
  if exists (
    select 1 from editorial.access_links other
    where (other.contributor_id = l.contributor_id or other.account_id = l.account_id)
      and other.reserved_until > now() and other.reserved_by <> p_mark
  ) then
    return jsonb_build_object('outcome', 'busy', 'contributor_id', l.contributor_id);
  end if;
  update editorial.access_links set reserved_until = now() + interval '60 seconds', reserved_by = p_mark
  where fingerprint = p_fingerprint;

  if l.purpose = 'password' then
    return jsonb_build_object(
      'outcome', 'reserved',
      'purpose', 'password',
      'contributor_id', l.contributor_id,
      'email', editorial.password_address(l.account_id),
      'account', 'ours',
      'account_id', l.account_id
    );
  end if;

  select * into c from editorial.contributors where id = l.contributor_id;
  select u.id, coalesce(u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text, false)
  into v_account, v_ours
  from auth.users u
  where lower(u.email) = c.email and u.deleted_at is null
  order by 2 desc
  limit 1;
  return jsonb_build_object(
    'outcome', 'reserved',
    'purpose', 'invitation',
    'contributor_id', c.id,
    'email', c.email,
    'account', case when v_account is null then 'none' when v_ours then 'ours' else 'other' end,
    'account_id', case when v_ours then v_account end
  );
end;
$$;

-- Uses up the link, in one step and after a new check. An invitation ties the account to the person, who is
-- active first when they accept the terms (entry BR1.5). A password writes nothing about a contributor. It ends
-- every sign-in that the account had, and stops its other links (entry BR3.5). Outcomes:
--   done
--   invalid  with may_delete, as before. Never for a password.
create or replace function public.access_finish(p_fingerprint text, p_mark uuid, p_account uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l editorial.access_links := editorial.lock_link(p_fingerprint);
  c editorial.contributors;
  v_problem text := editorial.link_problem(l);
  v_ours boolean;
begin
  if l.purpose = 'password' then
    -- First, and whatever the answer is: the password has been changed by now, also when the link has stopped
    -- working or been taken by another call meanwhile.
    delete from auth.sessions where user_id = l.account_id;
  end if;
  if l.reserved_by is distinct from p_mark or p_mark is null then
    return jsonb_build_object('outcome', 'invalid', 'reason', 'not_reserved', 'may_delete', false);
  end if;
  select * into c from editorial.contributors where id = l.contributor_id;
  v_ours := case l.purpose
    when 'password' then p_account is not distinct from l.account_id
    else exists (
      select 1 from auth.users u
      where u.id = p_account and u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text
    )
  end;
  update editorial.access_links
  set reserved_until = null, reserved_by = null, used_at = case when v_problem is null and v_ours then now() else used_at end
  where fingerprint = p_fingerprint;
  if v_problem is null and v_ours then
    if l.purpose = 'password' then
      update editorial.access_links set stopped_at = now()
      where account_id = l.account_id and purpose = 'password' and used_at is null and stopped_at is null;
    else
      update editorial.contributors set account_id = p_account, account_made_for_torgny = true where id = c.id;
    end if;
    return jsonb_build_object('outcome', 'done');
  end if;
  return jsonb_build_object(
    'outcome', 'invalid',
    'reason', coalesce(v_problem, 'other_account'),
    'may_delete', l.purpose = 'invitation'
      and v_ours
      and c.removed_at is not null
      and not exists (select 1 from editorial.contributors where account_id = p_account)
      and not exists (
        select 1 from editorial.access_links where contributor_id = c.id and reserved_until > now()
      )
  );
end;
$$;

-- What the tool calls: who is this, and the terms ------------------------------------------------------------

-- As before, but also for an invited person, who can do nothing but accept the terms (entry BR1.6). "terms" has
-- the newest version, whether it must be accepted now, and whether it would be the first time.
create or replace function public.tool_me()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_editor text := public.editorial_me();
  c editorial.contributors;
begin
  if v_editor is not null then
    return jsonb_build_object('role', 'editor', 'name', v_editor);
  end if;
  c := editorial.account_contributor();
  if c.id is null then
    return jsonb_build_object('role', 'none');
  end if;
  return jsonb_build_object(
    'role', 'contributor',
    'contributor_id', c.id,
    'name', c.name,
    'language', c.message_language,
    'terms', jsonb_build_object(
      'must_accept', editorial.terms_missing(c),
      'version', (select max(version) from editorial.terms_versions),
      'first', c.accepted_at is null
    )
  );
end;
$$;

-- Accepts the version of the terms that the page showed. p_contributor is who the page was opened for, so that
-- nobody accepts for another person who has signed in since. The first time it makes the person active, and
-- ties an account that they had before (entry BR1.3, BR1.4, BR2.3). Outcomes:
--   accepted       also when it already was, with the first time kept
--   newer_version  it is not the newest version, and nothing is saved
create function public.contributor_accept_terms(p_contributor uuid, p_version date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c editorial.contributors := editorial.account_contributor();
begin
  if c.id is null then
    raise exception 'Only contributors may do this.' using errcode = '42501';
  end if;
  if p_contributor is distinct from c.id then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  perform 1 from editorial.contributors where id = c.id for update;
  -- Again, now that nobody else can change it: the access may have been removed meanwhile.
  c := editorial.account_contributor();
  if c.id is distinct from p_contributor then
    raise exception 'Only contributors may do this.' using errcode = '42501';
  end if;

  if p_version is distinct from (select max(version) from editorial.terms_versions) then
    return jsonb_build_object('outcome', 'newer_version');
  end if;
  insert into editorial.terms_acceptances (contributor_id, version) values (c.id, p_version)
  on conflict do nothing;
  if c.account_id is null then
    update editorial.contributors set
      account_id = auth.uid(),
      account_made_for_torgny = exists (
        select 1 from auth.users u
        where u.id = auth.uid() and u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text
      )
    where id = c.id;
  end if;
  update editorial.contributors set accepted_at = now() where id = c.id and accepted_at is null;
  return jsonb_build_object('outcome', 'accepted');
end;
$$;

-- As before, with one more outcome that comes before all others: terms_required, when there are terms that the
-- person must accept first (entry BR1.2). Nothing is changed, and nothing is said about the text.
create or replace function public.contributor_save(p_contributor uuid, p_id uuid, p_revision integer, p_content jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  t editorial.contributor_texts;
  n editorial.contributor_texts;
  v_problems jsonb;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  if p_id is null then
    raise exception 'A text needs an id.' using errcode = '22004';
  end if;

  n.language := editorial.line(p_content, 'language');
  n.headline := editorial.line(p_content, 'headline');
  n.standfirst := editorial.line(p_content, 'standfirst');
  n.body := replace(replace(coalesce(p_content ->> 'body', ''), E'\r\n', E'\n'), E'\r', E'\n');
  n.suggested_format := editorial.line(p_content, 'suggested_format');
  n.suggested_section := editorial.line(p_content, 'suggested_section');
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (values
    (1, 'language', 'invalid', n.language not in ('sv', 'en')),
    (2, 'suggested_format', 'invalid', n.suggested_format not in ('analysis', 'column', 'explainer', 'interview')),
    (3, 'suggested_section', 'invalid', n.suggested_section not in ('politik', 'eu', 'analys', 'debatt', 'ideer')),
    (4, 'headline', 'too_long', char_length(n.headline) > 300),
    (5, 'standfirst', 'too_long', char_length(n.standfirst) > 2000),
    (6, 'body', 'too_long', char_length(n.body) > 200000)
  ) as checks (place, field, reason, wrong)
  where wrong;

  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);
  if (select editorial.terms_missing(c) from editorial.contributors c where c.id = v_contributor) then
    return jsonb_build_object('outcome', 'terms_required');
  end if;

  if t.id is null and p_revision is null and v_problems = '[]' then
    if exists (select 1 from editorial.articles where id = p_id)
      or exists (select 1 from public.articles where id = p_id) then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    insert into editorial.contributor_texts (
      id, contributor_id, language, headline, standfirst, body, suggested_format, suggested_section
    )
    values (
      p_id, v_contributor, n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section
    )
    on conflict (id) do nothing
    returning * into t;
    if t.id is not null then
      return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
    end if;
    -- The same first save arrived twice at once, and the other one was first: compared below.
    select * into t from editorial.contributor_texts where id = p_id for update;
  end if;

  if t.id is not null and t.contributor_id <> v_contributor then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state <> 'draft' then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;
  if t.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if (t.language, t.headline, t.standfirst, t.body, t.suggested_format, t.suggested_section)
    is not distinct from (n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section) then
    return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;

  update editorial.contributor_texts set
    language = n.language,
    headline = n.headline,
    standfirst = n.standfirst,
    body = n.body,
    suggested_format = n.suggested_format,
    suggested_section = n.suggested_section,
    revision = revision + 1,
    saved_at = now()
  where id = p_id
  returning * into t;
  return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
end;
$$;

-- As before, with terms_required as for saving.
create or replace function public.contributor_submit(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  v_from uuid;
  v_article boolean;
  t editorial.contributor_texts;
  v_problems jsonb;
  v_address text;
  v_free text;
  v_number integer := 1;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  -- One address is given out at a time, as in editorial.save_article.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select true, from_contributor into v_article, v_from from editorial.articles where id = p_id for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);
  if (select editorial.terms_missing(c) from editorial.contributors c where c.id = v_contributor) then
    return jsonb_build_object('outcome', 'terms_required');
  end if;

  if t.id is null or t.contributor_id <> v_contributor then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state = 'waiting' and t.revision = p_revision then
    return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
  end if;
  if t.state <> 'draft' then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;

  with problems (place, nth, field, reason, detail) as (
    select 1, 0::bigint, 'language', 'missing', null::text where t.language is null
    union all
    select 2, 0, 'headline', 'missing', null where t.headline is null
    union all
    select 3, 0, 'standfirst', 'missing', null where t.standfirst is null
    union all
    select 4, 0, 'body', 'missing', null where editorial.is_blank(t.body)
    union all
    select 4, found.nth, 'body', found.reason, found.detail
    from editorial.body_problems(t.body) with ordinality as found (reason, detail, nth)
    where found.reason = 'link_invalid'
    union all
    -- No picture is allowed until contributors can add their own (writing BR5.2). One line says it.
    select 5, 0, 'body', 'image_not_allowed', null where t.body ~ '!\[[^\]]*\]\(' or t.body ~ '(^|\n)\s*!\['
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth), '[]')
  into v_problems
  from problems;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  -- A draft has no article, and its id was free when it was first saved. Whatever has it now is not this
  -- text (writing BR5.6). Raised, so that it is in the database's log.
  if v_article or exists (select 1 from public.articles where id = p_id) then
    raise exception 'An article that is not this text has its id.' using errcode = '22023';
  end if;

  v_address := editorial.address_from_headline(t.headline);
  v_free := v_address;
  while editorial.slug_taken(v_free, p_id) loop
    v_number := v_number + 1;
    v_free := v_address || '-' || v_number;
  end loop;

  -- Without a suggestion it is a column: one person's own view (writing BR5.5).
  insert into editorial.articles (
    id, slug, language, headline, standfirst, body, format, sections, origin, lead_image_url, lead_image_alt,
    lead_image_credit, from_contributor
  )
  values (
    t.id, v_free, t.language, t.headline, t.standfirst, t.body, coalesce(t.suggested_format, 'column'),
    case when t.suggested_section is null then '{}' else array[t.suggested_section] end, 'contributor',
    t.lead_image_url, t.lead_image_alt, t.lead_image_credit, v_contributor
  );
  update editorial.contributor_texts set state = 'waiting', saved_at = now() where id = p_id returning * into t;
  insert into editorial.review_records (text_id, kind, actor, revision)
  values (t.id, 'submitted', v_contributor, t.revision);
  return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
end;
$$;

comment on function public.access_forgot(text, text, text) is 'Function "access" only: saves a link for a forgotten password (entry BR3.2 to BR3.6).';
comment on function public.contributor_accept_terms(uuid, date) is 'The tool: accepts the terms for contributors (entry BR1.3, BR1.4).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves.
revoke execute on all functions in schema editorial from public;

revoke execute on function public.access_forgot(text, text, text) from public, anon, authenticated;
grant execute on function public.access_forgot(text, text, text) to service_role;

revoke execute on function public.contributor_accept_terms(uuid, date) from public, anon;
grant execute on function public.contributor_accept_terms(uuid, date) to authenticated;
