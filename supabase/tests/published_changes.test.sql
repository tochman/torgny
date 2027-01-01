-- pgTAP tests for changes to published texts (US-0211). Ids such as FR4.2 are those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/published_changes.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by moving rows
-- back. No e-mail is sent.

begin;

create extension if not exists pgtap with schema extensions;

select plan(59);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('ac000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'bo', 'left', 'nobody', 'eva', 'nils', 'gone'], p_who)::text, 12, '0'))::uuid;
$$;
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'ac000000', 'ac100000')::uuid;
$$;
create function pg_temp.profile(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'ac000000', 'cc000000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('bc000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'service' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', pg_temp.person(p_who))::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' when 'service' then 'service_role' else 'authenticated' end, true);
$$;
-- What a call answers for one person, or how it is refused. Whatever it did is taken back.
create function pg_temp.attempt(p_who text, p_call text) returns text language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become(p_who);
  execute p_call into v_answer;
  raise exception using errcode = 'ZZ001', message = 'answered ' || coalesce(v_answer, 'nothing');
exception
  when sqlstate 'ZZ001' then return sqlerrm;
  when others then return sqlstate;
end;
$$;
create function pg_temp.outcome(p_who text, p_call text) returns text language plpgsql as $$
declare
  v_answer text := pg_temp.attempt(p_who, p_call);
begin
  if v_answer !~ '^answered [\[{]' then
    return v_answer;
  end if;
  return coalesce(substr(v_answer, 10)::jsonb ->> 'outcome', case when v_answer = 'answered []' then 'empty' else 'shown' end);
end;
$$;
-- The same, but what it did stays.
create function pg_temp.does(p_who text, p_call text) returns jsonb language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become(p_who);
  execute p_call into v_answer;
  perform set_config('role', 'none', true);
  return nullif(v_answer, '')::jsonb;
end;
$$;

insert into auth.users (id, email, email_confirmed_at, created_at)
select pg_temp.person(who), 'change-' || who || '@example.org', now(), now()
from unnest(array['anna', 'bo', 'left', 'nobody', 'eva', 'nils', 'gone']) as who;
select editorial.add_editor('change-anna@example.org', 'Anna Ek');
select editorial.add_editor('change-bo@example.org', 'Bo Ek');
select editorial.add_editor('change-left@example.org', 'Slutat Redaktör');
select editorial.remove_editor('change-left@example.org');
select editorial.allow_admin('change-anna@example.org', true);
-- Eva gets her messages in English.
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
select pg_temp.writer(who), name, 'change-' || who || '@example.org', case who when 'eva' then 'en' else 'sv' end, pg_temp.person(who), true,
  pg_temp.person('anna'), now()
from (values ('eva', 'Eva Exempel'), ('nils', 'Nils Prov'), ('gone', 'Borttagen Kontonamn')) as people (who, name);
insert into editorial.terms_acceptances (contributor_id, version)
select id, (select max(version) from editorial.terms_versions) from editorial.contributors where email like 'change-%';
select pg_temp.does('anna', format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer(who), pg_temp.profile(who),
  jsonb_build_object('name', 'Profil ' || who, 'slug', 'andring-' || who, 'role', 'Krönikör', 'language', 'sv', 'bio', 'En text.', 'topics', '[]'::jsonb)))
from unnest(array['eva', 'nils', 'gone']) as who;

create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select revision from editorial.articles where id = pg_temp.id(p_number);
$$;
create function pg_temp.text_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.contributor_texts where id = pg_temp.id(p_number);
$$;
-- The calls about one text, with its newest version. Without a change, "save" and "edit" send what is there.
create function pg_temp.call(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'save' then format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number), coalesce((select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
        jsonb_build_object('language', 'sv', 'headline', 'Byn ' || p_number, 'standfirst', 'En ingress', 'body', 'Första stycket.',
          'suggested_section', 'politik')) || coalesce(p_value, '{}')::jsonb)
    when 'submit' then format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'take_back' then format('select public.contributor_take_back(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'remove' then format('select public.contributor_delete(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'opened' then format('select public.contributor_opened(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'read' then format('select public.contributor_text(%L)', pg_temp.id(p_number))
    when 'edit' then format('select public.editorial_save(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      (select to_jsonb(w) || coalesce(p_value, '{}')::jsonb from editorial.articles w where w.id = pg_temp.id(p_number)))
    when 'get' then format('select public.editorial_get(%L)', pg_temp.id(p_number))
    when 'return' then format('select public.editorial_return(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'decline' then format('select public.editorial_decline(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'unpublish' then format('select public.editorial_unpublish(%L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'archive' then format('select public.editorial_archive(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'restore' then format('select public.editorial_restore(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'delete' then format('select public.editorial_delete(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    -- publish, update, schedule and reschedule
    else format('select public.editorial_publish(%L, %L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_value)
  end;
$$;
create function pg_temp.act(p_who text, p_action text, p_number integer, p_value text default null) returns jsonb language sql as $$
  select pg_temp.does(p_who, pg_temp.call(p_action, p_who, p_number, p_value));
$$;

create function pg_temp.stop() returns trigger language plpgsql as $$ begin raise exception 'Stopped by the test.'; end; $$;

create function pg_temp.change_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.text_changes where text_id = pg_temp.id(p_number);
$$;
-- The calls about a change, with its newest version. "write" sends what readers see, or the change as it is, with p_value laid
-- over it. "approve" can be given other answers and versions in p_value.
create function pg_temp.about(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'look' then format('select public.contributor_change(%L)', pg_temp.id(p_number))
    when 'write' then format('select public.contributor_save_change(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.change_revision(p_number),
      coalesce((select to_jsonb(ch) from editorial.text_changes ch where ch.text_id = pg_temp.id(p_number)),
        (select to_jsonb(p) || '{"explanation": "Fel årtal."}' from public.articles p where p.id = pg_temp.id(p_number)),
        '{"headline": "Gissat", "body": "Text", "explanation": "x"}') || coalesce(p_value, '{}')::jsonb)
    when 'send' then format('select public.contributor_submit_change(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), coalesce(p_value::integer, pg_temp.change_revision(p_number)))
    when 'regret' then format('select public.contributor_take_back_change(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'drop' then format('select public.contributor_delete_change(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), coalesce(p_value::integer, pg_temp.change_revision(p_number)))
    when 'open' then format('select public.editorial_change(%L)', pg_temp.id(p_number))
    when 'adjust' then format('select public.editorial_save_change(%L, %L, %L)', pg_temp.id(p_number), pg_temp.change_revision(p_number),
      (select to_jsonb(ch) from editorial.text_changes ch where ch.text_id = pg_temp.id(p_number)) || p_value::jsonb)
    when 'hand_back' then format('select public.editorial_return_change(%L, %L, %L)', pg_temp.id(p_number), pg_temp.change_revision(p_number), coalesce(p_value, 'Skäl'))
    when 'approve' then (
      select format('select public.editorial_publish_change(%L, %L, %L, %L, %L, %L, %L)', pg_temp.id(p_number), v ->> 'revision', v ->> 'article', v ->> 'correct',
        v ->> 'what', v ->> 'why', v ->> 'replace')
      from (select jsonb_build_object('revision', pg_temp.change_revision(p_number), 'article', pg_temp.revision(p_number), 'correct', false, 'replace', false)
        || coalesce(p_value, '{}')::jsonb) as given (v))
  end;
$$;
create function pg_temp.change(p_who text, p_action text, p_number integer, p_value text default null) returns jsonb language sql as $$
  select pg_temp.does(p_who, pg_temp.about(p_action, p_who, p_number, p_value));
$$;
-- Several steps about a text and its change, each by whoever may take it. A word with a body writes that body.
create function pg_temp.way(p_who text, p_number integer, p_steps text) returns text language plpgsql as $$
declare
  v_step text;
  v_outcomes text[] := '{}';
begin
  foreach v_step in array string_to_array(p_steps, ' ') loop
    v_outcomes := v_outcomes || (case
      when v_step in ('write', 'send', 'regret', 'drop') then
        pg_temp.change(p_who, v_step, p_number, case v_step when 'write' then '{"body": "Året var 1994."}' end)
      when v_step in ('hand_back', 'approve') then pg_temp.change('anna', v_step, p_number)
      when v_step in ('save', 'submit') then pg_temp.act(p_who, v_step, p_number)
      else pg_temp.act('anna', v_step, p_number, case v_step when 'schedule' then (now() + interval '3 days')::text end)
    end ->> 'outcome');
  end loop;
  return array_to_string(v_outcomes, ' ');
end;
$$;
-- Everything that readers, editors and the contributor have of a text, but not its change.
create function pg_temp.untouched(p_number integer) returns jsonb language sql as $$
  select jsonb_build_array(
    (select to_jsonb(w) from editorial.articles w where w.id = pg_temp.id(p_number)),
    (select to_jsonb(p) from public.articles p where p.id = pg_temp.id(p_number)),
    (select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
    (select count(*) from editorial.article_events where article_id = pg_temp.id(p_number)), (select count(*) from editorial.review_records where text_id = pg_temp.id(p_number)),
    (select count(*) from editorial.article_corrections where article_id = pg_temp.id(p_number)));
$$;
create function pg_temp.kinds(p_number integer) returns text language sql as $$
  select string_agg(kind, ' ' order by id) from editorial.change_records where text_id = pg_temp.id(p_number);
$$;
-- The e-mails about a text and its change: + is sent, - given up, ? waits.
create function pg_temp.mails(p_number integer) returns text language sql as $$
  select string_agg(kind || case when sent_at is not null then '+' when given_up_at is not null then '-' else '?' end, ' ' order by kind, given_up_at nulls last)
  from editorial.outgoing_mail where text_id = pg_temp.id(p_number);
$$;
-- Makes what has happened to a text happen earlier, since now() stands still.
create function pg_temp.earlier(p_number integer, p_time interval) returns void language sql as $$
  update editorial.article_events set at = at - p_time where article_id = pg_temp.id(p_number);
  update editorial.change_records set at = at - p_time where text_id = pg_temp.id(p_number);
  update editorial.text_changes set saved_at = saved_at - p_time where text_id = pg_temp.id(p_number);
  update public.articles set published_at = published_at - p_time where id = pg_temp.id(p_number);
$$;

-- Who may call what (NFR1, FR1.6) ----------------------------------------------------------------------------------

select is(
  (select string_agg(pg_temp.way('eva', n, 'save submit publish'), ', ' order by n) from generate_series(1, 12) as n),
  (select string_agg('saved submitted done', ', ') from generate_series(1, 12)), 'The texts in these tests are published'
);
select pg_temp.way('eva', 1, 'write');
select results_eq(
  $$ select who, string_agg(pg_temp.outcome(who, pg_temp.about(action, case who when 'visitor' then 'eva' else who end, 1)), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'anna', 'left', 'gone', 'nils', 'eva']) with ordinality as people (who, nr)
     cross join unnest(array['look', 'write', 'send', 'regret', 'drop']) with ordinality as actions (action, place)
     where who <> 'gone' group by who, nr order by nr $$,
  $$ values ('visitor', '42501 42501 42501 42501 42501'), ('nobody', '42501 42501 42501 42501 42501'), ('anna', '42501 42501 42501 42501 42501'),
       ('left', '42501 42501 42501 42501 42501'), ('nils', 'not_found not_found not_found not_found not_found'), ('eva', 'done saved submitted state_changed deleted') $$,
  'NFR1, FR1.6: only the writer of a text can read, save, submit, take back or delete a change to it. For another writer it does not exist'
);
select is(
  (select string_agg(pg_temp.outcome('eva', replace(pg_temp.about(action, 'eva', 1), pg_temp.writer('eva')::text, pg_temp.writer('nils')::text)), ' ')
   from unnest(array['write', 'send', 'regret', 'drop']) as action), '42501 42501 42501 42501', 'NFR1: nor from a page that was opened for somebody else'
);
select pg_temp.way('gone', 21, 'save submit publish write');
select is(pg_temp.outcome('gone', pg_temp.about('look', 'gone', 21)), 'done', 'NFR1: a writer with access can open their change');
select editorial.set_contributor_removed(pg_temp.writer('gone'));
select is(
  (select string_agg(pg_temp.outcome('gone', pg_temp.about(action, 'gone', 21)), ' ') from unnest(array['look', 'write', 'send', 'regret', 'drop']) as action),
  '42501 42501 42501 42501 42501', 'NFR1: but not when the access is removed'
);
select pg_temp.way('eva', 2, 'write send');
select results_eq(
  $$ select who, string_agg(pg_temp.outcome(who, pg_temp.about(action, who, 2, case action when 'adjust' then '{"headline": "Byn två"}' end)), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'eva', 'gone', 'left', 'bo', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array['open', 'adjust', 'hand_back', 'approve']) with ordinality as actions (action, place) group by who, nr order by nr $$,
  $$ select who, case when who in ('anna', 'bo') then 'done saved done done' else '42501 42501 42501 42501' end
     from unnest(array['visitor', 'nobody', 'eva', 'gone', 'left', 'bo', 'anna']) as who $$,
  'NFR1: only an editor can open, adjust, return or publish a change, and not the writer'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'editorial'::regnamespace and p.proname not in ('is_editor', 'may_remove_image', 'may_open_picture', 'may_add_picture')
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
         or has_function_privilege('service_role', p.oid, 'execute')) $$,
  'NFR1: none of the functions inside can be called'
);
select results_eq(
  $$ select c.relname::text collate "default", c.relrowsecurity, (select count(*)::integer from pg_policy where polrelid = c.oid),
       string_agg(pg_temp.attempt(who, format('select count(*) from editorial.%I', c.relname)), ' ') collate "default"
     from pg_class c cross join unnest(array['visitor', 'eva', 'anna', 'service']) as who
     where c.oid in ('editorial.text_changes'::regclass, 'editorial.change_records'::regclass) group by c.oid, c.relname, c.relrowsecurity order by 1 $$,
  $$ values ('change_records', true, 0, '42501 42501 42501 42501'), ('text_changes', true, 0, '42501 42501 42501 42501') $$, 'NFR1: nobody can read the tables themselves'
);
select is(
  (select string_agg(pg_temp.outcome('anna', pg_temp.about('open', 'anna', n)), ' ' order by n) from unnest(array[1, 3]) as n)
    || ' ' || (select (pg_temp.does('anna', format('select public.editorial_waiting()')) -> 'changes')::text like '%' || pg_temp.id(1) || '%'),
  'not_found not_found false', 'FR1.6: editors do not see a draft of a change, nor that there is one'
);

-- Starting, saving and deleting (FR1, NFR2) ---------------------------------------------------------------------------------

create temp table before (nr integer primary key, kept jsonb);
insert into before select n, pg_temp.untouched(n) from generate_series(3, 4) as n;
select is(
  pg_temp.change('eva', 'look', 3) - 'text',
  jsonb_build_object('outcome', 'done', 'change', null, 'records', '[]'::jsonb, 'published', jsonb_build_object('language', 'sv', 'article_address', '/articles/byn-3',
    'changed_by_editors_at', null, 'content', '{"headline": "Byn 3", "standfirst": "En ingress", "body": "Första stycket.", "lead_image_url": null, "lead_image_alt": null, "lead_image_credit": null}'::jsonb)),
  'FR1.1, FR1.2: a change starts from what readers see now'
);
select is(
  pg_temp.change('eva', 'write', 3, E'{"headline": " Byn\\ntre ", "body": "Ett.\\r\\n\\r\\nTvå.", "lead_image_alt": "Utan bild", "slug": "ny", "language": "en", "explanation": " \\n "}')
    #- '{change,saved_at}' -> 'change',
  '{"state": "draft", "revision": 1, "explanation": null, "published_changed": false, "changed_by_editor": false, "content":
    {"headline": "Byn tre", "standfirst": "En ingress", "body": "Ett.\n\nTvå.", "lead_image_url": null, "lead_image_alt": null, "lead_image_credit": null}}'::jsonb,
  'FR1.2, FR1.4: it is saved with tidy lines, and the address and the language cannot be changed'
);
select results_eq(
  $$ select pg_temp.untouched(3) = (select kept from before where nr = 3), pg_temp.change('eva', 'look', 3) #>> '{text,change,state}', (select count(*)::integer from editorial.text_changes where text_id = pg_temp.id(3)),
       pg_temp.outcome('eva', regexp_replace(pg_temp.about('write', 'eva', 3, '{"headline": "Ny"}'), E', ''1'', ', ', null, ')) $$,
  $$ values (true, 'draft', 1, 'conflict') $$, 'FR1.3, FR1.4: nothing else is touched, and there is one change for each text, also when two windows start one'
);
select results_eq(
  $$ select pg_temp.way('eva', 3, 'write write') , pg_temp.change_revision(3), pg_temp.outcome('eva', pg_temp.about('drop', 'eva', 3, '1')), pg_temp.way('eva', 3, 'drop drop'), pg_temp.untouched(3) = (select kept from before where nr = 3) $$,
  $$ values ('saved saved', 2, 'conflict', 'deleted deleted', true) $$, 'FR1.4, FR1.5: the same again changes nothing, and a change can be deleted, but not one that was saved in another window'
);
select is(
  pg_temp.change('eva', 'write', 3, jsonb_build_object('headline', repeat('x', 301), 'explanation', repeat('x', 2001))::text),
  '{"outcome": "problems", "problems": [{"field": "headline", "reason": "too_long", "detail": null}, {"field": "explanation", "reason": "too_long", "detail": null}]}'::jsonb,
  'FR2.1: what is too long is refused, the explanation too'
);
select is(
  pg_temp.way('eva', 31, 'save submit schedule write') || ' ' || pg_temp.way('eva', 32, 'save write') || ' ' || pg_temp.way('eva', 33, 'save submit publish unpublish write'),
  'saved submitted done state_changed saved state_changed saved submitted done done state_changed', 'FR1.1, FR1.7: only for a text that readers can see now: not a scheduled one, a draft or one that was taken down'
);

-- Submitting and taking back (FR2) ------------------------------------------------------------------------------------------

select pg_temp.change('eva', 'write', 4, '{"explanation": "Inget."}');
select is(pg_temp.change('eva', 'send', 4), '{"outcome": "unchanged"}'::jsonb, 'FR2.2: a change that is the same as what readers see cannot be submitted');
select pg_temp.change('eva', 'write', 4, '{"headline": "", "standfirst": "", "body": "", "explanation": "", "lead_image_url": "https://example.org/a.jpg"}');
select is(
  (select string_agg(concat_ws(':', p ->> 'field', p ->> 'reason'), ' ') from jsonb_array_elements(pg_temp.change('eva', 'send', 4) -> 'problems') as p),
  'headline:missing standfirst:missing body:missing lead_image_url:image_not_allowed lead_image_alt:image_alt_missing explanation:missing', 'FR2.1: the checks of a text, and the explanation, all at once'
);
select pg_temp.change('eva', 'write', 4, '{"headline": "Byn fyra", "standfirst": "Ny ingress", "body": "Året var 1994.", "explanation": "Fel årtal.\r\nDet var 1994.", "lead_image_url": null}');
select results_eq(
  $$ select pg_temp.outcome('eva', pg_temp.about('send', 'eva', 4, '1')), pg_temp.way('eva', 4, 'send send'), pg_temp.kinds(4), pg_temp.untouched(4) = (select kept from before where nr = 4),
       pg_temp.way('eva', 4, 'write drop') $$,
  $$ values ('conflict', 'submitted submitted', 'submitted', true, 'state_changed state_changed') $$,
  'FR2.1, FR2.4: it is submitted once, the published text is untouched, and a change that waits cannot be changed or deleted'
);
select is(pg_temp.way('eva', 4, 'regret regret'), 'taken_back taken_back', 'FR2.3: and it can be taken back');
select results_eq(
  $$ select pg_temp.kinds(4), state, explanation, revision from editorial.text_changes where text_id = pg_temp.id(4) $$,
  $$ values ('submitted taken_back', 'draft', E'Fel årtal.\nDet var 1994.', 4) $$, 'FR2.3: with everything that was written'
);

-- The editor (FR3) ------------------------------------------------------------------------------------------------------------

select pg_temp.way('eva', 4, 'send');
select results_eq(
  $$ select answer -> 'count' = to_jsonb(jsonb_array_length(answer -> 'texts')), c ->> 'contributor_name', c ->> 'headline', c ->> 'submitted_before', answer -> 'texts' @> jsonb_build_array(jsonb_build_object('id', pg_temp.id(4)))
     from (values (pg_temp.does('anna', 'select public.editorial_waiting()'))) as a (answer), jsonb_array_elements(answer -> 'changes') as c where c ->> 'id' = pg_temp.id(4)::text $$,
  $$ values (true, 'Eva Exempel', 'Byn fyra', 'true', false) $$, 'FR3.1, C1: a change waits in a list of its own, and the number that an open tool shows is still that of the texts'
);
create temp table seen as select pg_temp.change('anna', 'open', 4) as answer;
select results_eq(
  $$ select answer ->> 'contributor_name', answer #>> '{change,explanation}', answer #>> '{change,content,headline}', answer #>> '{published,content,headline}',
       answer ->> 'has_changes', answer #>> '{change,published_changed}', (answer ->> 'article_revision')::integer, jsonb_path_query_array(answer, '$.records[*].kind'), answer #>> '{records,0,by}' from seen $$,
  $$ values ('Eva Exempel', E'Fel årtal.\nDet var 1994.', 'Byn fyra', 'Byn 4', 'false', 'false', 2, '["submitted", "taken_back", "submitted"]'::jsonb, 'Eva Exempel') $$,
  'FR3.2, FR3.7: the editor sees the explanation, both versions and what has happened'
);
select pg_temp.earlier(4, interval '1 hour');
select results_eq(
  $$ select pg_temp.change('anna', 'adjust', 4, '{"standfirst": "Redaktörens ingress", "explanation": "Inte redaktörens"}') ->> 'outcome', pg_temp.outcome('anna', pg_temp.about('adjust', 'anna', 4, '{"headline": ""}')),
       pg_temp.outcome('bo', replace(pg_temp.about('approve', 'bo', 4), '''5''', '''4''')), pg_temp.untouched(4) -> 2 = (select kept -> 2 from before where nr = 4),
       (select explanation from editorial.text_changes where text_id = pg_temp.id(4)) $$,
  $$ values ('saved', 'problems', 'conflict', true, E'Fel årtal.\nDet var 1994.') $$, 'FR3.3, FR4.2: an editor can adjust it, but not the explanation. Another editor does not publish what they have not seen'
);
select results_eq(
  $$ select pg_temp.outcome('anna', pg_temp.about('hand_back', 'anna', 4, v)) from unnest(array[' ', repeat('x', 2001)]) as v $$,
  $$ values ('comment_missing'), ('comment_missing') $$, 'FR3.6: a change is not sent back without a comment of a fair length'
);
select pg_temp.earlier(4, interval '1 hour');
select results_eq(
  $$ select pg_temp.change('anna', 'hand_back', 4, E' Källa?\n') ->> 'outcome', pg_temp.change('anna', 'hand_back', 4, 'Källa?') ->> 'outcome', pg_temp.outcome('bo', pg_temp.about('hand_back', 'bo', 4, 'Källa?')) $$,
  $$ values ('done', 'done', 'state_changed') $$, 'FR3.6: a change is sent back once, also when the answer was lost'
);
select results_eq(
  $$ select answer #>> '{change,state}', answer #>> '{change,changed_by_editor}', answer #>> '{change,content,standfirst}', answer -> 'records' -> -1, answer #>> '{text,change,state}', pg_temp.untouched(4) -> 2 = (select kept -> 2 from before where nr = 4)
     from pg_temp.change('eva', 'look', 4) as answer $$,
  $$ values ('returned', 'true', 'Redaktörens ingress', jsonb_build_object('kind', 'returned', 'at', now(), 'comment', 'Källa?'), 'returned', true) $$,
  'FR3.6: the writer gets it back with the comment and the editor''s words, and not who it was'
);

-- Publishing with and without a correction (FR3.4, FR3.5) --------------------------------------------------------------------

select pg_temp.way('eva', 4, 'write send');
select pg_temp.change('eva', 'look', 4);
create temp table answers_before as select pg_temp.untouched(4) as kept;
select results_eq(
  $$ select pg_temp.outcome('anna', pg_temp.about('approve', 'anna', 4, v)) from unnest(array['{"correct": null}', '{"correct": true}', '{"correct": true, "what": "x", "why": " "}',
       '{"article": 0}', '{"revision": 0}']) as v $$,
  $$ values ('no_answer'), ('problems'), ('problems'), ('conflict'), ('conflict') $$, 'FR3.4, FR4.2: no answer about the correction, half of one, or a version that was not seen publishes nothing'
);
create trigger stopped_by_test before insert on editorial.article_corrections for each row execute function pg_temp.stop();
select is(
  pg_temp.outcome('anna', pg_temp.about('approve', 'anna', 4, '{"correct": true, "what": "Årtalet", "why": "Fel"}')) || ' ' || (pg_temp.untouched(4) = (select kept from answers_before)) || ' ' || (select state from editorial.text_changes where text_id = pg_temp.id(4)),
  'P0001 true waiting', 'FR3.5: when the correction cannot be saved, nothing is published'
);
drop trigger stopped_by_test on editorial.article_corrections;
select is(pg_temp.change('anna', 'approve', 4, '{"correct": true, "what": " Årtalet är rättat. ", "why": "Det var fel."}'), '{"outcome": "done"}'::jsonb, 'FR3.4: a change is published with its correction');
select results_eq(
  $$ select p.headline, p.standfirst, p.body, p.slug, p.published_at = (select (kept -> 1 ->> 'published_at')::timestamptz from answers_before), w.headline = p.headline and w.body = p.body, t.headline = p.headline and t.body = p.body, t.state,
       (select count(*)::integer from editorial.text_changes where text_id = p.id), pg_temp.kinds(4) ~ 'submitted published$'
     from public.articles p join editorial.articles w using (id) join editorial.contributor_texts t using (id) where p.id = pg_temp.id(4) $$,
  $$ values ('Byn fyra', 'Redaktörens ingress', 'Året var 1994.', 'byn-4', true, true, true, 'accepted', 0, true) $$,
  'FR3.4, FR3.5: readers see it at the same address with the same date, and every copy of the text is the same'
);
select results_eq(
  $$ select (select array_agg(c ->> 'what_changed') from jsonb_array_elements(to_jsonb(pg_temp.does('visitor', format('select jsonb_agg(c) from public.article_corrections(%L) as c', pg_temp.id(4))))) as c),
       (select count(*)::integer from editorial.article_events where article_id = pg_temp.id(4) and action = 'changes_published' and content ->> 'headline' = 'Byn fyra'),
       pg_temp.change('eva', 'look', 4) #>> '{text,changed_by_editors_at}', pg_temp.outcome('bo', pg_temp.about('approve', 'bo', 4, '{"revision": 1}')) $$,
  $$ values (array['Årtalet är rättat.'], 1, null::text, 'state_changed') $$, 'FR3.4, FR5.4: the correction is shown, a copy is kept, the writer is not told that an editor changed the text, and it is not published twice'
);
select is(
  pg_temp.way('eva', 5, 'write send approve') || ' ' || (select count(*) from editorial.article_corrections where article_id = pg_temp.id(5)), 'saved submitted done 0', 'FR3.4: or without one, when the editor says so'
);

-- At the same time (FR4.1 to FR4.3) -------------------------------------------------------------------------------------------

select pg_temp.way('eva', 6, 'write send');
select pg_temp.earlier(6, interval '1 hour');
select pg_temp.act('anna', 'edit', 6, '{"headline": "Byn sex", "topic": "Bygden"}');
select is(pg_temp.act('anna', 'update', 6) ->> 'outcome', 'done', 'FR4.1: an editor publishes changes of their own while a change waits');
select is(pg_temp.does('anna', format('select public.editorial_publish_correction(%L, ''Rubriken'', ''Fel'', null)', pg_temp.id(6))) ->> 'outcome', 'done', 'FR4.1: and a correction');
select pg_temp.act('anna', 'edit', 6, '{"topic": "Ej publicerat"}');
select results_eq(
  $$ select e #>> '{change,state}', e #>> '{change,published_changed}', e ->> 'has_changes', (e #>> '{published,changed_by_editors_at}')::timestamptz = now(), w #>> '{change,published_changed}', (w #>> '{text,changed_by_editors_at}')::timestamptz = now()
     from pg_temp.change('anna', 'open', 6) as e, pg_temp.change('eva', 'look', 6) as w $$,
  $$ values ('waiting', 'true', 'true', true, 'true', true) $$, 'FR4.2, FR4.3, FR5.4: both are told that the published text has been changed since, and the editor of what is saved and not published'
);
select results_eq(
  $$ select pg_temp.outcome('anna', pg_temp.about('approve', 'anna', 6)), pg_temp.change('anna', 'approve', 6, '{"replace": true}') ->> 'outcome' $$,
  $$ values ('has_changes', 'done') $$, 'FR4.3: what is saved and not published is replaced only when the editor says so'
);
select results_eq(
  $$ select p.headline, p.body, p.topic, w.topic from public.articles p join editorial.articles w using (id) where p.id = pg_temp.id(6) $$,
  $$ values ('Byn 6', 'Året var 1994.', 'Bygden', 'Bygden') $$, 'FR4.3: and then both are what readers saw with the change laid over it'
);

-- Taken down, archived and deleted (FR4.4, FR4.6) ----------------------------------------------------------------------------

select results_eq(
  $$ select n, pg_temp.way('eva', n, steps) from (values (7, 'write send unpublish'), (8, 'write send archive'), (9, 'write unpublish')) as t (n, steps) $$,
  $$ values (7, 'saved submitted done'), (8, 'saved submitted done'), (9, 'saved done') $$, 'FR4.4: a text can be taken down or archived whatever its change is'
);
select results_eq(
  $$ select n, a #>> '{text,change,state}', a #>> '{text,change,closed}', a -> 'published', a #>> '{change,content,body}', pg_temp.outcome('eva', pg_temp.about('write', 'eva', n, '{"body": "Ny"}')), pg_temp.outcome('eva', pg_temp.about('send', 'eva', n)),
       pg_temp.outcome('eva', pg_temp.about('drop', 'eva', n)), pg_temp.outcome('anna', pg_temp.about('open', 'anna', n))
     from unnest(array[7, 8, 9]) as n cross join lateral pg_temp.change('eva', 'look', n) as a $$,
  $$ values (7, 'draft', 'true', 'null'::jsonb, 'Året var 1994.', 'state_changed', 'state_changed', 'deleted', 'state_changed'), (8, 'draft', 'true', 'null', 'Året var 1994.', 'state_changed', 'state_changed', 'deleted', 'state_changed'),
       (9, 'draft', 'false', 'null', 'Året var 1994.', 'state_changed', 'state_changed', 'deleted', 'not_found') $$,
  'FR4.4: when the text is taken down or archived, the writer can read and delete the change, and not submit it'
);
select pg_temp.way('eva', 7, 'save submit publish send');
select is(pg_temp.kinds(7), 'submitted closed submitted', 'FR4.4: it can be submitted again when the text is public again');
select is(
  pg_temp.way('eva', 10, 'write send unpublish archive delete') || ' ' || (select count(*) from editorial.text_changes where text_id = pg_temp.id(10)) || (select count(*) from editorial.change_records where text_id = pg_temp.id(10)),
  'saved submitted done done done 00', 'FR4.6: a deleted text takes its change and the history along'
);

-- E-mails (FR5.1, FR5.2) --------------------------------------------------------------------------------------------------------

delete from editorial.outgoing_mail;
select pg_temp.way('nils', 41, 'save submit publish write send');
select results_eq(
  $$ select kind, language, recipient, headline, contributor_name, article_address, record_id from editorial.outgoing_mail where text_id = pg_temp.id(41) and sent_at is null and given_up_at is null order by kind $$,
  $$ values ('change_submitted', 'sv', 'torgny-magasin@auctum.se', 'Byn 41', 'Nils Prov', null::text, null::bigint),
       ('published', 'sv', 'change-nils@example.org', 'Byn 41', null, '/articles/byn-41', (select id from editorial.review_records where text_id = pg_temp.id(41) and kind = 'accepted')) $$,
  'FR5.1: a submitted change gives an e-mail to Torgny, and the one about the text still waits'
);
select pg_temp.way('eva', 11, 'write send hand_back'), pg_temp.way('eva', 12, 'write send approve'), pg_temp.way('nils', 41, 'regret');
select results_eq(
  $$ select n, pg_temp.mails(n) from unnest(array[11, 12, 41]) as n order by n $$,
  $$ values (11, 'change_returned? change_submitted-'), (12, 'change_published? change_submitted-'), (41, 'change_submitted- published? submitted-') $$,
  'FR5.1: the writer is told of each decision, a newer step takes the place of what waits, and taking back tells nobody'
);
select results_eq(
  $$ select kind, language, recipient, contributor_name, article_address from editorial.outgoing_mail where text_id in (pg_temp.id(11), pg_temp.id(12)) and recipient is not null order by kind $$,
  $$ values ('change_published', 'en', 'change-eva@example.org', null::text, '/articles/byn-12'), ('change_returned', 'en', 'change-eva@example.org', null, null) $$, 'FR5.1: in the writer''s own language'
);
select pg_temp.way('nils', 41, 'send unpublish');
select is(pg_temp.mails(41), 'change_submitted- change_submitted- not_published? published- submitted-', 'FR5.1: taking down gives up both, and is told in one e-mail');
-- At most three e-mails a day tell of what one writer has submitted (20261231130000_after_the_decision.sql).
create function pg_temp.sent_before(p_count integer) returns text language plpgsql as $$
begin
  delete from editorial.outgoing_mail;
  insert into editorial.outgoing_mail (kind, contributor_id, language, tried_at, sent_at)
  select case when n % 2 = 0 then 'submitted' else 'change_submitted' end, pg_temp.writer('nils'), 'sv', now() - interval '10 minutes', now() from generate_series(1, p_count) as n;
  perform pg_temp.way('nils', 42, 'send');
  return pg_temp.does('service', 'select public.mail_next()') ->> 'kind';
end;
$$;
select pg_temp.way('nils', 42, 'save submit publish write');
select results_eq(
  $$ select pg_temp.sent_before(2), pg_temp.way('nils', 42, 'regret'), pg_temp.sent_before(3), pg_temp.mails(42) $$,
  $$ values ('change_submitted', 'taken_back', null::text, 'change_submitted-') $$, 'FR5.2: submitted changes and submitted texts share the limit for each writer'
);

-- Pictures (FR1.3, NFR2, NFR6) ------------------------------------------------------------------------------------------------

create function pg_temp.file(p_number integer, p_picture integer) returns text language sql as $$
  select pg_temp.id(p_number) || '/ec000000-0000-4000-8000-' || lpad(p_picture::text, 12, '0') || '.jpg';
$$;
-- "yes" when somebody can open or add the file, taken back.
create function pg_temp.files(p_who text, p_statement text) returns text language plpgsql as $$
declare
  v_count bigint;
begin
  perform pg_temp.become(p_who);
  execute p_statement;
  get diagnostics v_count = row_count;
  raise exception using errcode = 'ZZ001', message = case v_count when 0 then 'no' else 'yes' end;
exception
  when sqlstate 'ZZ001' then return sqlerrm;
  when insufficient_privilege then return 'no';
end;
$$;
create function pg_temp.pictures(p_number integer) returns text language sql as $$
  select concat_ws(' ', pg_temp.files('eva', format('insert into storage.objects (bucket_id, name, owner_id) values (''contributor-pictures'', %L, auth.uid()::text)', pg_temp.file(p_number, 9))),
    pg_temp.files('anna', format('select 1 from storage.objects where name = %L', pg_temp.file(p_number, 1))), pg_temp.files('nils', format('select 1 from storage.objects where name = %L', pg_temp.file(p_number, 1))),
    public.public_picture(pg_temp.id(p_number), split_part(pg_temp.file(p_number, 1), '/', 2)));
$$;
create temp table picture_steps (nr integer, step text, answer text);
select pg_temp.way('eva', 51, 'save submit publish');
insert into picture_steps values (1, 'published', pg_temp.pictures(51));
select pg_temp.way('eva', 51, 'write');
insert into storage.objects (bucket_id, name) values ('contributor-pictures', pg_temp.file(51, 1));
select pg_temp.change('eva', 'write', 51, jsonb_build_object('lead_image_url', '/bilder/' || pg_temp.file(51, 1), 'lead_image_alt', 'En by', 'lead_image_credit', 'Eva')::text);
insert into picture_steps values (2, 'draft', pg_temp.pictures(51));
select is(pg_temp.way('eva', 51, 'send'), 'submitted', 'FR1.3: a change can have a new picture of the writer''s own');
insert into picture_steps values (3, 'waiting', pg_temp.pictures(51));
select pg_temp.way('eva', 51, 'hand_back');
insert into picture_steps values (4, 'returned', pg_temp.pictures(51));
update storage.objects set created_at = now() - interval '2 days' where name = pg_temp.file(51, 1);
select is(editorial.image_is_used(pg_temp.file(51, 1)) || ' ' || coalesce(pg_temp.does('service', 'select public.pictures_to_delete()')::text, '') !~ pg_temp.file(51, 1), true, 'NFR6: the cleaning keeps a picture that only a change uses');
select pg_temp.way('eva', 51, 'send approve');
insert into picture_steps values (5, 'public', pg_temp.pictures(51));
select results_eq(
  $$ select step, answer from picture_steps order by nr $$,
  $$ values ('published', 'no no no f'), ('draft', 'yes no no f'), ('waiting', 'no yes no f'), ('returned', 'yes no no f'), ('public', 'no yes no t') $$,
  'NFR2, FR1.3, FR1.6: the writer adds pictures while they write, editors open them while the change waits, and readers see them when it is published'
);

-- An editor can put a picture from Torgny's open storage in a change, and then send it back.
select editorial.set_feed_address('https://example.org/functions/v1/feed');
insert into storage.objects (bucket_id, name) select 'images', format('ec000000-0000-4000-8000-00000000010%s.jpg', n) from generate_series(1, 2) as n;
create function pg_temp.open_picture(p_picture integer) returns text language sql as $$
  select jsonb_build_object('body', format(E'Text.\n\n![En by](https://example.org/storage/v1/object/public/images/ec000000-0000-4000-8000-00000000010%s.jpg) Byn | Foto: Eva', p_picture))::text;
$$;
select pg_temp.way('eva', 52, 'save submit publish write send');
select pg_temp.change('anna', 'adjust', 52, pg_temp.open_picture(1));
select pg_temp.way('eva', 52, 'hand_back');
select results_eq(
  $$ select pg_temp.change('eva', 'send', 52) ->> 'outcome', pg_temp.change('eva', 'regret', 52) ->> 'outcome', pg_temp.change('eva', 'write', 52, pg_temp.open_picture(3)) ->> 'outcome', pg_temp.change('eva', 'send', 52) ->> 'outcome' $$,
  $$ values ('submitted', 'taken_back', 'saved', 'problems') $$, 'FR2.1, FR3.6: a change with an editor''s picture can be submitted again, but not with an address that is no file of Torgny''s'
);
select pg_temp.change('eva', 'write', 52, pg_temp.open_picture(2));
select is(editorial.image_is_used('ec000000-0000-4000-8000-000000000102.jpg'), true, 'NFR6: a picture that only a change uses is used');
select pg_temp.way('eva', 52, 'drop');
select is((select string_agg(name, ' ') from editorial.image_deletions where article_id = pg_temp.id(52)), 'ec000000-0000-4000-8000-000000000102.jpg', 'NFR6: and is on the list of files to delete when the change is gone');

-- When an access is removed (FR4.5) and a person's data is deleted (FR4.6) ------------------------------------------------------

select pg_temp.way('nils', 61, 'save submit publish write send'), pg_temp.way('nils', 62, 'save submit publish write');
create temp table public_before as select to_jsonb(p) as row from public.articles p where p.id in (pg_temp.id(61), pg_temp.id(62));
select is(pg_temp.does('anna', format('select public.editorial_removal_preview(%L)', pg_temp.writer('nils'))) ->> 'changes', '4', 'FR4.5: the question before a removal tells how many changes there are');
select pg_temp.does('anna', format('select public.editorial_remove_access(%L)', pg_temp.writer('nils')));
select results_eq(
  $$ select ch.state, pg_temp.kinds(61), pg_temp.change('anna', 'open', 61) #>> '{record,kind}', pg_temp.mails(61) from editorial.text_changes ch where ch.text_id = pg_temp.id(61) $$,
  $$ values ('draft', 'submitted taken_back', 'access_removed', 'change_submitted- published- submitted-') $$, 'FR4.5: a change that waits is taken back, and nobody gets an e-mail about it'
);
create function pg_temp.due(p_age interval) returns text language sql as $$
  update editorial.contributors set removed_at = now() - p_age where id = pg_temp.writer('nils');
  select string_agg(kind || ' ' || ltrim(right(id::text, 12), '0'), ', ' order by id) from editorial.due('texts', now()) where id in (pg_temp.id(61), pg_temp.id(62));
$$;
select is(pg_temp.due(interval '30 days' - interval '1 minute'), null, 'FR4.5: the change stays for 30 days');
select is(pg_temp.due(interval '30 days'), 'change 61, change 62', 'FR4.5: and is then on the night''s list');
select results_eq(
  $$ select editorial.clean_one('change', pg_temp.id(61)), editorial.clean_one('change', pg_temp.id(61)), pg_temp.due(interval '30 days'), pg_temp.due(interval '1 day'), editorial.clean_one('change', pg_temp.id(62)),
       (select jsonb_agg(to_jsonb(p) order by p.id) from public.articles p where p.id in (pg_temp.id(61), pg_temp.id(62))) = (select jsonb_agg(row order by row ->> 'id') from public_before) $$,
  $$ values (true, false, 'change 62', null::text, false, true) $$, 'FR4.5: the night deletes it once, not when the access was removed later after all, and the published texts stay'
);
select pg_temp.due(interval '13 months');
select is((select count(*) > 0 from editorial.change_records where text_id = pg_temp.id(61)), true, 'The history is there until then');
select editorial.erase_person(pg_temp.writer('nils'));
select is(
  (select count(*) from editorial.change_records r where r.text_id in (pg_temp.id(41), pg_temp.id(61), pg_temp.id(62))) + (select count(*) from editorial.text_changes where text_id in (pg_temp.id(41), pg_temp.id(62))), 0::bigint,
  'FR4.6: when a person''s data is deleted, the changes and their history go too'
);

select * from finish();
rollback;
