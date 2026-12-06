-- Saved groups test harness. Run from the repo root, for example:
-- psql -f tests/sql/saved_groups.sql
-- The \ir below is relative to tests/sql, the same way repeat_exchange.sql
-- loads repeat_exchange_candidate.sql from its own directory.
-- The stubs below are minimal stand ins for the real helpers, not the real
-- implementations. They only trim, hash by identity, and seal by encoding,
-- so contact format validation and real token sealing are not covered here.
-- Everything runs in one transaction and rolls back at the end.
\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role;
create schema app;
create table app.exchanges(
  id uuid primary key default gen_random_uuid(), status text not null default 'open', exchange_date date,
  drawn_at timestamptz, draw_error text, name text, budget text, theme text,
  occasion text, message text, invite_code text, draw_at timestamptz
);
create table app.participants(
  id uuid primary key default gen_random_uuid(), exchange_id uuid not null references app.exchanges,
  name text not null, token_hash text not null unique, token_enc bytea, claim_code text unique,
  email text, is_organizer boolean not null default false,
  takes_part boolean not null default true, created_at timestamptz not null default now(),
  contact_kind text, contact text, photo text
);
create unique index unique_names on app.participants(exchange_id, lower(btrim(name)));
create table app.assignments(
  giver_id uuid primary key references app.participants,
  receiver_id uuid unique references app.participants,
  exchange_id uuid references app.exchanges
);
create table app.exclusions(exchange_id uuid, a_id uuid, b_id uuid);
create table app.repeat_rules(
  exchange_id uuid primary key references app.exchanges(id) on delete cascade,
  source_id uuid references app.exchanges(id) on delete set null,
  avoid_previous boolean not null default false
);
create table app.repeat_blocked_pairs(
  exchange_id uuid not null references app.repeat_rules(exchange_id) on delete cascade,
  giver_id uuid not null references app.participants(id) on delete cascade,
  receiver_id uuid not null references app.participants(id) on delete cascade,
  primary key(exchange_id, giver_id, receiver_id),
  check(giver_id <> receiver_id)
);
create function app.hash_token(text) returns text language sql immutable as $$ select $1 $$;
create function app.new_token() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.unique_code() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.seal(text) returns bytea language sql immutable as $$ select convert_to($1, 'UTF8') $$;
create function app.unseal(bytea) returns text language sql immutable as $$ select convert_from($1, 'UTF8') $$;
create function app.clean(text) returns text language sql immutable as $$ select nullif(btrim($1), '') $$;
create function app.normalize_contact(text, text) returns text language sql immutable as $$ select case when $2 is null or btrim($2) = '' then null else btrim($2) end $$;
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants;
begin
  select * into p from app.participants where token_hash = p_token and is_organizer;
  if not found then raise exception 'Only the organizer can do that.'; end if;
  return p;
end; $$;
create function app.require_open(p_exchange uuid) returns void language plpgsql stable as $$
begin if (select status from app.exchanges where id = p_exchange) <> 'open' then raise exception 'Draw already closed'; end if; end; $$;
create function app.check_name_free(p_exchange uuid, p_name text) returns void language plpgsql stable as $$
begin
  if exists(select 1 from app.participants where exchange_id = p_exchange and lower(name) = lower(p_name)) then raise exception 'Duplicate name'; end if;
  if (select count(*) from app.participants where exchange_id = p_exchange) >= 100 then raise exception 'Full'; end if;
end; $$;
create function app.enqueue(uuid, text) returns boolean language sql as $$ select false $$;
\ir ../../supabase/migrations/20261206080000_saved_groups.sql
\ir ../../supabase/migrations/20261206090000_saved_group_roster.sql
create temp table test_groups(label text primary key, group_id uuid, group_token text);
insert into app.exchanges(id, status, exchange_date, name, budget, theme, occasion, message, invite_code) values
  ('00000000-0000-4000-8000-000000000001', 'drawn', current_date - 365, 'Christmas 2025', '$50', 'snow', 'christmas', 'old message', 'OLDCODE'),
  ('00000000-0000-4000-8000-000000000002', 'open', current_date + 10, 'Open Exchange', '$40', 'giftbox', 'christmas', null, 'OPENCODE'),
  ('00000000-0000-4000-8000-000000000003', 'drawn', current_date + 30, 'Future Exchange', '$40', 'giftbox', 'christmas', null, 'FUTURECODE'),
  ('00000000-0000-4000-8000-000000000004', 'open', current_date + 20, 'Fix7 Exchange', '$40', 'giftbox', 'christmas', null, 'FIX7CODE'),
  ('00000000-0000-4000-8000-000000000005', 'open', null, 'Dateless Exchange', '$40', 'giftbox', 'christmas', null, 'DATELESS');
insert into app.participants(id, exchange_id, name, token_hash, claim_code, email, is_organizer, contact_kind, contact) values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'Organizer', 'org-src', null, 'organizer@example.com', true, 'email', 'organizer@example.com'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'A', 'a-src', null, null, false, 'email', 'a@example.com'),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'B', 'b-src', null, null, false, 'sms', '555-0102'),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', 'C', 'c-src', null, null, false, 'email', 'c@example.com'),
  ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000001', 'D', 'd-src', null, null, false, null, null),
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000002', 'Organizer', 'org-open', null, 'open-organizer@example.com', true, 'email', 'open-organizer@example.com'),
  ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000003', 'Organizer', 'org-future', null, 'future-organizer@example.com', true, 'email', 'future-organizer@example.com'),
  ('00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000004', 'Organizer', 'org-fix7', null, 'fix7-organizer@example.com', true, 'email', 'fix7-organizer@example.com'),
  ('00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000005', 'Organizer', 'org-nodate', null, 'nodate-organizer@example.com', true, 'email', 'nodate-organizer@example.com');
insert into app.assignments values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001');
insert into app.exclusions values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000013'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000014'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000015');
insert into app.repeat_rules values ('00000000-0000-4000-8000-000000000001', null, true);
-- 1. Invisibility and RLS, plus the public RPC grants.
do $$
begin
  if has_table_privilege('anon', 'app.saved_groups', 'select')
    or has_table_privilege('anon', 'app.saved_groups', 'insert')
    or has_table_privilege('authenticated', 'app.saved_groups', 'select')
    or has_table_privilege('anon', 'app.saved_group_members', 'select')
    or has_table_privilege('authenticated', 'app.saved_group_members', 'select')
    or has_table_privilege('anon', 'app.saved_group_exclusions', 'select')
    or has_table_privilege('authenticated', 'app.saved_group_exclusions', 'select')
    or has_table_privilege('authenticated', 'app.saved_group_exclusions', 'delete')
  then raise exception 'Saved group tables visible to anon or authenticated'; end if;
  if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'app' and c.relname in ('saved_groups', 'saved_group_members', 'saved_group_exclusions')
      and c.relrowsecurity) <> 3
  then raise exception 'RLS not enabled on all three saved group tables'; end if;
  if has_function_privilege('anon', 'app.saved_group(text)', 'execute')
    or has_function_privilege('authenticated', 'app.saved_group(text)', 'execute')
  then raise exception 'Internal saved group helper exposed'; end if;
  if not has_function_privilege('anon', 'public.create_saved_group(text,text)', 'execute')
    or not has_function_privilege('anon', 'public.my_saved_groups(text)', 'execute')
    or not has_function_privilege('anon', 'public.get_saved_group(text)', 'execute')
    or not has_function_privilege('anon', 'public.exchange_group(text)', 'execute')
    or not has_function_privilege('anon', 'public.update_saved_group(text,text,text,boolean)', 'execute')
    or not has_function_privilege('anon', 'public.set_saved_group_member(text,uuid,text,text,text,boolean,uuid[])', 'execute')
    or not has_function_privilege('anon', 'public.remove_saved_group_member(text,uuid)', 'execute')
    or not has_function_privilege('anon', 'public.start_group_exchange(text,text,date,text,timestamptz,text,text,text)', 'execute')
    or not has_function_privilege('anon', 'public.set_draw_schedule(text,timestamptz)', 'execute')
  then raise exception 'Public saved group RPC not granted to anon'; end if;
end; $$;
-- 2. Group copy from the drawn source exchange, plus the other groups used below.
do $$
declare
  v_result jsonb;
  v_group uuid;
  v_token text;
begin
  v_result := public.create_saved_group('org-src', 'Family Christmas');
  v_group := (v_result ->> 'id')::uuid;
  v_token := v_result ->> 'token';
  if v_group is null or v_token is null or v_token = '' then raise exception 'Create group returned no id or token'; end if;
  insert into test_groups values ('main', v_group, v_token);
  if (select name from app.saved_groups where id = v_group) <> 'Family Christmas'
    or (select budget from app.saved_groups where id = v_group) <> '$50'
    or (select theme from app.saved_groups where id = v_group) <> 'snow'
    or (select occasion from app.saved_groups where id = v_group) <> 'christmas'
    or (select owner_email from app.saved_groups where id = v_group) <> 'organizer@example.com'
    or not (select avoid_previous from app.saved_groups where id = v_group)
    or (select last_exchange_id from app.saved_groups where id = v_group) <> '00000000-0000-4000-8000-000000000001'
  then raise exception 'Group copy missed budget, theme, occasion, owner email, or avoid previous'; end if;
  if (select count(*) from app.saved_group_members where group_id = v_group) <> 5
    or (select count(*) from app.saved_group_members where group_id = v_group and takes_part) <> 5
    or (select count(*) from app.saved_group_members where group_id = v_group and source_participant_id is null) <> 0
  then raise exception 'Group roster copy wrong'; end if;
  if (select sort_order from app.saved_group_members where group_id = v_group and name = 'Organizer') <> 0
    or (select sort_order from app.saved_group_members where group_id = v_group and name = 'A') <> 1
    or (select sort_order from app.saved_group_members where group_id = v_group and name = 'D') <> 4
  then raise exception 'Group roster order wrong'; end if;
  if (select contact_kind from app.saved_group_members where group_id = v_group and name = 'A') <> 'email'
    or (select contact from app.saved_group_members where group_id = v_group and name = 'A') <> 'a@example.com'
    or (select contact_kind from app.saved_group_members where group_id = v_group and name = 'B') <> 'sms'
    or (select contact from app.saved_group_members where group_id = v_group and name = 'B') <> '555-0102'
    or (select contact from app.saved_group_members where group_id = v_group and name = 'D') is not null
  then raise exception 'Group roster contact copy wrong'; end if;
  if (select count(*) from app.saved_group_exclusions where group_id = v_group) <> 3
  then raise exception 'Group exclusion copy wrong'; end if;
  -- Null name falls back to the source exchange name.
  v_result := public.create_saved_group('org-open', null);
  insert into test_groups values ('open', (v_result ->> 'id')::uuid, v_result ->> 'token');
  if (select name from app.saved_groups where id = (v_result ->> 'id')::uuid) <> 'Open Exchange'
  then raise exception 'Group name fallback failed'; end if;
  v_result := public.create_saved_group('org-future', 'Future Group');
  insert into test_groups values ('future', (v_result ->> 'id')::uuid, v_result ->> 'token');
  v_result := public.create_saved_group('org-src', 'Small Group');
  insert into test_groups values ('small', (v_result ->> 'id')::uuid, v_result ->> 'token');
end; $$;
-- 3. Non-organizer, bad token, and exchange token used as a group token.
do $$
declare
  v_token text;
  v_group uuid;
begin
  select group_token, group_id into v_token, v_group from test_groups where label = 'main';
  begin
    perform public.create_saved_group('a-src', 'Nope');
    raise exception 'Non organizer create accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  begin
    perform public.create_saved_group('no-such-token', 'Nope');
    raise exception 'Bad token create accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  begin
    perform public.my_saved_groups('a-src');
    raise exception 'Non organizer listing accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  begin
    perform public.my_saved_groups('no-such-token');
    raise exception 'Bad token listing accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  begin
    perform public.update_saved_group('org-src', 'Nope', null, null);
    raise exception 'Exchange token accepted as group token';
  exception when no_data_found then if sqlerrm <> 'This group link doesn''t match a saved group. Check you copied the whole link.' then raise; end if; end;
  begin
    perform public.start_group_exchange('org-src', null, current_date + 30, null, now() + interval '2 days');
    raise exception 'Exchange token accepted as group token on start';
  exception when no_data_found then if sqlerrm <> 'This group link doesn''t match a saved group. Check you copied the whole link.' then raise; end if; end;
  begin
    perform public.remove_saved_group_member('bad-group-token', '00000000-0000-4000-8000-000000000099');
    raise exception 'Bad group token remove accepted';
  exception when no_data_found then if sqlerrm <> 'This group link doesn''t match a saved group. Check you copied the whole link.' then raise; end if; end;
  begin
    perform public.set_saved_group_member('bad-group-token', null, 'X', null, null, true, null);
    raise exception 'Bad group token member edit accepted';
  exception when no_data_found then if sqlerrm <> 'This group link doesn''t match a saved group. Check you copied the whole link.' then raise; end if; end;
end; $$;
-- 4. Listing via my_saved_groups.
do $$
declare
  v_groups jsonb;
  v_group uuid;
  v_token text;
begin
  select group_id, group_token into v_group, v_token from test_groups where label = 'main';
  v_groups := public.my_saved_groups('org-src');
  if jsonb_array_length(v_groups) <> 2 then raise exception 'My saved groups returned wrong count: %', jsonb_array_length(v_groups); end if;
  if not exists(select 1 from jsonb_array_elements(v_groups) e
    where (e ->> 'id')::uuid = v_group and e ->> 'name' = 'Family Christmas'
    and e ->> 'token' = v_token and (e ->> 'member_count')::int = 5
    and (e ->> 'takes_part_count')::int = 5 and (e ->> 'exclusion_count')::int = 3
    and e ->> 'budget' = '$50' and e ->> 'theme' = 'snow' and e ->> 'occasion' = 'christmas'
    and (e ->> 'avoid_previous')::boolean
    and (e ->> 'last_exchange_id')::uuid = '00000000-0000-4000-8000-000000000001')
  then raise exception 'My saved groups missing main group entry'; end if;
  if jsonb_array_length(public.my_saved_groups('org-open')) <> 1 then raise exception 'Open organizer listing wrong'; end if;
end; $$;
-- 5. Update: rename, budget, avoid previous toggle, empty budget clears.
do $$
declare
  v_token text;
  v_result jsonb;
begin
  select group_token into v_token from test_groups where label = 'main';
  v_result := public.update_saved_group(v_token, 'Renamed Group', '$75', false);
  if v_result ->> 'name' <> 'Renamed Group' or v_result ->> 'budget' <> '$75'
    or (v_result ->> 'avoid_previous')::boolean
  then raise exception 'Update rename failed'; end if;
  v_result := public.update_saved_group(v_token, null, '', true);
  if v_result ->> 'name' <> 'Renamed Group' or v_result ->> 'budget' is not null
    or not (v_result ->> 'avoid_previous')::boolean
  then raise exception 'Update empty budget failed'; end if;
  v_result := public.update_saved_group(v_token, null, '$60', null);
  if v_result ->> 'budget' <> '$60' or v_result ->> 'name' <> 'Renamed Group'
    or not (v_result ->> 'avoid_previous')::boolean
  then raise exception 'Update budget restore failed'; end if;
  begin
    perform public.update_saved_group(v_token, '', null, null);
    raise exception 'Empty update name accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Give your group a name up to 80 characters.' then raise; end if; end;
  begin
    perform public.update_saved_group(v_token, repeat('n', 81), null, null);
    raise exception 'Long update name accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Give your group a name up to 80 characters.' then raise; end if; end;
end; $$;
-- 6. Roster: add, rename, duplicate rejection, takes part off, organizer removal refused.
do $$
declare
  v_token text;
  v_group uuid;
  v_eve uuid;
  v_temp uuid;
  v_org uuid;
  v_b uuid;
  v_d uuid;
begin
  select group_token, group_id into v_token, v_group from test_groups where label = 'main';
  select id into v_org from app.saved_group_members where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000011';
  select id into v_b from app.saved_group_members where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000013';
  select id into v_d from app.saved_group_members where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000015';
  v_eve := public.set_saved_group_member(v_token, null, 'Eve', null, null, true, null);
  if v_eve is null then raise exception 'Add member returned no id'; end if;
  if (select source_participant_id from app.saved_group_members where id = v_eve) is not null
    or (select sort_order from app.saved_group_members where id = v_eve) <> 5
    or not (select takes_part from app.saved_group_members where id = v_eve)
  then raise exception 'Fresh member wrong'; end if;
  perform public.set_saved_group_member(v_token, v_eve, 'Evelyn', null, null, null, null);
  if (select name from app.saved_group_members where id = v_eve) <> 'Evelyn'
  then raise exception 'Rename member failed'; end if;
  begin
    perform public.set_saved_group_member(v_token, null, 'a', null, null, true, null);
    raise exception 'Duplicate add accepted';
  exception when unique_violation then if sqlerrm not like 'Someone called % is already in this group.%' then raise; end if; end;
  begin
    perform public.set_saved_group_member(v_token, v_b, 'A', null, null, null, null);
    raise exception 'Duplicate rename accepted';
  exception when unique_violation then if sqlerrm not like 'Someone called A is already in this group.%' then raise; end if; end;
  begin
    perform public.set_saved_group_member(v_token, null, repeat('x', 61), null, null, true, null);
    raise exception 'Long member name accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Give each member a name up to 60 characters.' then raise; end if; end;
  v_temp := public.set_saved_group_member(v_token, null, 'Temp', null, null, true, null);
  perform public.remove_saved_group_member(v_token, v_temp);
  if exists(select 1 from app.saved_group_members where id = v_temp) then raise exception 'Remove member failed'; end if;
  begin
    perform public.remove_saved_group_member(v_token, v_org);
    raise exception 'Organizer removal accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'The organizer stays in the group. They can sit the draw out instead.' then raise; end if; end;
  perform public.set_saved_group_member(v_token, v_d, null, null, null, false, null);
  if (select takes_part from app.saved_group_members where id = v_d) then raise exception 'Takes part off failed'; end if;
  begin
    perform public.remove_saved_group_member(v_token, '00000000-0000-4000-8000-000000000099');
    raise exception 'Missing member removal accepted';
  exception when sqlstate 'PT404' then if sqlerrm <> 'That member is no longer in this group.' then raise; end if; end;
  if (select count(*) from app.saved_group_members where group_id = v_group) <> 6
    or (select count(*) from app.saved_group_members where group_id = v_group and takes_part) <> 5
  then raise exception 'Roster counts wrong after edits'; end if;
end; $$;
-- 6b. Exclusion edit on the small group, so the main group exclusions stay untouched.
do $$
declare
  v_token text;
  v_group uuid;
  v_a uuid;
  v_c uuid;
begin
  select group_token, group_id into v_token, v_group from test_groups where label = 'small';
  select id into v_a from app.saved_group_members where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000012';
  select id into v_c from app.saved_group_members where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000014';
  perform public.set_saved_group_member(v_token, v_a, null, null, null, null, array[v_c]);
  if not exists(select 1 from app.saved_group_exclusions where group_id = v_group
    and ((a_member_id = v_a and b_member_id = v_c) or (a_member_id = v_c and b_member_id = v_a)))
  then raise exception 'Exclusion edit failed'; end if;
  -- Same pair twice in one call is one exclusion, not an error.
  perform public.set_saved_group_member(v_token, v_a, null, null, null, null, array[v_c, v_c]);
  if (select count(*) from app.saved_group_exclusions where group_id = v_group
    and ((a_member_id = v_a and b_member_id = v_c) or (a_member_id = v_c and b_member_id = v_a))) <> 1
  then raise exception 'Duplicate exclusion pair stored twice'; end if;
  perform public.set_saved_group_member(v_token, v_a, null, null, null, null, '{}'::uuid[]);
  if exists(select 1 from app.saved_group_exclusions where group_id = v_group and (a_member_id = v_a or b_member_id = v_a))
  then raise exception 'Exclusion clear failed'; end if;
  begin
    perform public.set_saved_group_member(v_token, v_a, null, null, null, null, array[v_a]);
    raise exception 'Self exclusion accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Pick two different people.' then raise; end if; end;
end; $$;
-- 7. Start refusals: past date, past draw, draw on the exchange date,
-- unfinished source, and roster below three taking part.
do $$
declare
  v_main text;
  v_open text;
  v_future text;
  v_small text;
  v_small_group uuid;
  v_a uuid;
  v_b uuid;
  v_c uuid;
begin
  select group_token into v_main from test_groups where label = 'main';
  select group_token into v_open from test_groups where label = 'open';
  select group_token into v_future from test_groups where label = 'future';
  select group_token, group_id into v_small, v_small_group from test_groups where label = 'small';
  begin
    perform public.start_group_exchange(v_main, null, current_date, null, now() + interval '2 days');
    raise exception 'Past exchange date accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Pick an exchange date in the future.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_main, null, current_date + 30, null, now() - interval '1 hour');
    raise exception 'Past draw accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Pick a draw time in the future.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_main, null, current_date + 30, null, ((current_date + 30)::text || ' 12:00:00')::timestamptz);
    raise exception 'Draw on exchange date accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Schedule the draw before the exchange date.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_main, null, current_date + 30, null, now() + interval '2 days', 'bogus');
    raise exception 'Invalid occasion accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Choose a valid occasion.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_main, null, current_date + 30, null, now() + interval '2 days', 'christmas', 'bogus');
    raise exception 'Invalid theme accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Choose a valid theme.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_main, repeat('x', 81), current_date + 30, null, now() + interval '2 days');
    raise exception 'Long exchange name accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Give your exchange a name up to 80 characters.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_open, null, current_date + 30, null, now() + interval '2 days');
    raise exception 'Open source start accepted';
  exception when raise_exception then if sqlerrm <> 'Start a new exchange once the last exchange date has passed.' then raise; end if; end;
  begin
    perform public.start_group_exchange(v_future, null, current_date + 30, null, now() + interval '2 days');
    raise exception 'Future dated source start accepted';
  exception when raise_exception then if sqlerrm <> 'Start a new exchange once the last exchange date has passed.' then raise; end if; end;
  select id into v_a from app.saved_group_members where group_id = v_small_group and source_participant_id = '00000000-0000-4000-8000-000000000012';
  select id into v_b from app.saved_group_members where group_id = v_small_group and source_participant_id = '00000000-0000-4000-8000-000000000013';
  select id into v_c from app.saved_group_members where group_id = v_small_group and source_participant_id = '00000000-0000-4000-8000-000000000014';
  perform public.set_saved_group_member(v_small, v_a, null, null, null, false, null);
  perform public.set_saved_group_member(v_small, v_b, null, null, null, false, null);
  perform public.set_saved_group_member(v_small, v_c, null, null, null, false, null);
  begin
    perform public.start_group_exchange(v_small, null, current_date + 30, null, now() + interval '2 days');
    raise exception 'Roster below three accepted';
  exception when raise_exception then if sqlerrm <> 'Keep at least three people taking part, including the organizer.' then raise; end if; end;
end; $$;
-- 8. Successful start, then a second start refused.
do $$
declare
  v_token text;
  v_group uuid;
  v_result jsonb;
  v_new uuid;
  v_new_token text;
  v_draw timestamptz := now() + interval '5 days';
  v_org uuid;
  v_a uuid;
  v_b uuid;
  v_c uuid;
begin
  select group_token, group_id into v_token, v_group from test_groups where label = 'main';
  v_result := public.start_group_exchange(v_token, null, current_date + 30, null, v_draw, 'christmas', 'snow', 'See you there');
  v_new := (v_result ->> 'exchange_id')::uuid;
  v_new_token := v_result ->> 'token';
  if (v_result ->> 'member_count')::int <> 5 then raise exception 'Start member count wrong'; end if;
  if v_new is null or v_new_token is null or v_new_token = '' then raise exception 'Start returned no exchange or token'; end if;
  insert into test_groups values ('new_exchange', v_new, v_new_token);
  if (select last_exchange_id from app.saved_groups where id = v_group) <> v_new
    or (select last_started_at from app.saved_groups where id = v_group) is null
  then raise exception 'Group pointer did not move to the new exchange'; end if;
  if (select name from app.exchanges where id = v_new) <> 'Renamed Group'
    or (select budget from app.exchanges where id = v_new) <> '$60'
    or (select exchange_date from app.exchanges where id = v_new) <> current_date + 30
    or (select draw_at from app.exchanges where id = v_new) <> v_draw
    or (select occasion from app.exchanges where id = v_new) <> 'christmas'
    or (select theme from app.exchanges where id = v_new) <> 'snow'
    or (select message from app.exchanges where id = v_new) <> 'See you there'
  then raise exception 'New exchange fields wrong'; end if;
  if (select count(*) from app.participants where exchange_id = v_new) <> 5
    or (select count(*) from app.participants where exchange_id = v_new and name in ('Organizer', 'A', 'B', 'C', 'Evelyn')) <> 5
    or exists(select 1 from app.participants where exchange_id = v_new and name in ('D', 'Temp'))
  then raise exception 'New participant roster wrong'; end if;
  select id into v_org from app.participants where exchange_id = v_new and is_organizer;
  select id into v_a from app.participants where exchange_id = v_new and name = 'A';
  select id into v_b from app.participants where exchange_id = v_new and name = 'B';
  select id into v_c from app.participants where exchange_id = v_new and name = 'C';
  if (select email from app.participants where id = v_org) <> 'organizer@example.com'
    or (select contact_kind from app.participants where id = v_org) <> 'email'
    or (select contact from app.participants where id = v_org) <> 'organizer@example.com'
    or (select token_hash from app.participants where id = v_org) = 'org-src'
    or (select token_enc from app.participants where id = v_org) is null
  then raise exception 'New organizer contact or token wrong'; end if;
  if exists(select 1 from app.participants where exchange_id = v_new and not is_organizer
    and (contact is not null or contact_kind is not null or email is not null or claim_code is null))
  then raise exception 'Start copied contact or missed a claim code'; end if;
  if (select count(distinct claim_code) from app.participants where exchange_id = v_new and not is_organizer) <> 4
  then raise exception 'New claim codes not distinct'; end if;
  if (select count(*) from app.exclusions where exchange_id = v_new) <> 2
    or not exists(select 1 from app.exclusions where exchange_id = v_new
      and ((a_id = v_a and b_id = v_b) or (a_id = v_b and b_id = v_a)))
    or not exists(select 1 from app.exclusions where exchange_id = v_new
      and ((a_id = v_b and b_id = v_c) or (a_id = v_c and b_id = v_b)))
  then raise exception 'Remapped exclusions wrong'; end if;
  if (select count(*) from app.repeat_blocked_pairs where exchange_id = v_new) <> 3
    or not exists(select 1 from app.repeat_blocked_pairs where exchange_id = v_new and giver_id = v_org and receiver_id = v_a)
    or not exists(select 1 from app.repeat_blocked_pairs where exchange_id = v_new and giver_id = v_a and receiver_id = v_b)
    or not exists(select 1 from app.repeat_blocked_pairs where exchange_id = v_new and giver_id = v_b and receiver_id = v_c)
  then raise exception 'Blocked pairs wrong, leaver pairs were not dropped'; end if;
  if not exists(select 1 from app.repeat_rules where exchange_id = v_new
    and source_id = '00000000-0000-4000-8000-000000000001' and avoid_previous)
  then raise exception 'Repeat rules row missing'; end if;
  if not exists(select 1 from jsonb_array_elements(public.my_saved_groups(v_new_token)) e
    where (e ->> 'id')::uuid = v_group and (e ->> 'last_exchange_id')::uuid = v_new)
  then raise exception 'Chained listing after start failed'; end if;
  begin
    perform public.start_group_exchange(v_token, null, current_date + 30, null, now() + interval '2 days');
    raise exception 'Second start accepted';
  exception when raise_exception then if sqlerrm <> 'This group already has an open exchange. Start again once it is finished.' then raise; end if; end;
end; $$;
-- 8b. Organizer sits the draw out: still created as organizer, takes_part false.
do $$
declare
  v_token text;
  v_group uuid;
  v_result jsonb;
  v_new uuid;
  v_org uuid;
  v_org_member uuid;
begin
  v_result := public.create_saved_group('org-src', 'Sit Out Group');
  v_group := (v_result ->> 'id')::uuid;
  v_token := v_result ->> 'token';
  select id into v_org_member from app.saved_group_members
  where group_id = v_group and source_participant_id = '00000000-0000-4000-8000-000000000011';
  perform public.set_saved_group_member(v_token, v_org_member, null, null, null, false, null);
  v_result := public.start_group_exchange(v_token, null, current_date + 30, null, now() + interval '2 days');
  v_new := (v_result ->> 'exchange_id')::uuid;
  if (v_result ->> 'member_count')::int <> 5 then raise exception 'Sit out start member count wrong'; end if;
  if (select count(*) from app.participants where exchange_id = v_new) <> 5
    or (select count(*) from app.participants where exchange_id = v_new and name in ('Organizer', 'A', 'B', 'C', 'D')) <> 5
  then raise exception 'Sit out roster wrong'; end if;
  select id into v_org from app.participants where exchange_id = v_new and is_organizer;
  if v_org is null or (select takes_part from app.participants where id = v_org)
  then raise exception 'Sitting out organizer was not created as not taking part'; end if;
end; $$;
-- 9. Fix 7 on set_draw_schedule.
do $$
declare
  v_draw timestamptz := now() + interval '2 days';
  v_on_date timestamptz := ((current_date + 20)::text || ' 12:00:00')::timestamptz;
begin
  begin
    perform public.set_draw_schedule('org-fix7', v_on_date);
    raise exception 'Draw on exchange date accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Schedule the draw before the exchange date.' then raise; end if; end;
  begin
    perform public.set_draw_schedule('org-fix7', now() - interval '1 hour');
    raise exception 'Past draw accepted';
  exception when invalid_parameter_value then if sqlerrm <> 'Pick a draw time in the future.' then raise; end if; end;
  perform public.set_draw_schedule('org-fix7', v_draw);
  if (select draw_at from app.exchanges where id = '00000000-0000-4000-8000-000000000004') <> v_draw
  then raise exception 'Valid draw not saved'; end if;
  perform public.set_draw_schedule('org-fix7', null);
  if (select draw_at from app.exchanges where id = '00000000-0000-4000-8000-000000000004') is not null
  then raise exception 'Null draw did not clear the schedule'; end if;
  perform public.set_draw_schedule('org-nodate', v_draw);
  if (select draw_at from app.exchanges where id = '00000000-0000-4000-8000-000000000005') <> v_draw
  then raise exception 'Draw on dateless exchange failed'; end if;
  begin
    perform public.set_draw_schedule('org-src', v_draw);
    raise exception 'Draw schedule on closed exchange accepted';
  exception when raise_exception then if sqlerrm <> 'Draw already closed' then raise; end if; end;
  begin
    perform public.set_draw_schedule('a-src', v_draw);
    raise exception 'Non organizer draw schedule accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  raise notice 'PASS: saved groups invisibility, copy, listing, update, roster, start refusals, successful start, and Fix 7 draw schedule';
end; $$;
-- 10. Roster read and group-started check.
do $$
declare
  v_result jsonb;
  v_token text;
  v_group uuid;
  v_detail jsonb;
  v_member jsonb;
  v_new_token text;
begin
  update app.participants set token_enc = app.seal('org-src-token') where id = '00000000-0000-4000-8000-000000000011';
  v_result := public.create_saved_group('org-src', 'Roster Group');
  v_token := v_result ->> 'token';
  v_group := (v_result ->> 'id')::uuid;
  v_detail := public.get_saved_group(v_token);
  if (v_detail ->> 'name') <> 'Roster Group'
    or (v_detail ->> 'budget') <> '$50'
    or (v_detail ->> 'theme') <> 'snow'
    or (v_detail ->> 'occasion') <> 'christmas'
    or not (v_detail ->> 'avoid_previous')::boolean
    or (v_detail ->> 'last_exchange_id')::uuid <> '00000000-0000-4000-8000-000000000001'
    or (v_detail ->> 'last_exchange_token') <> 'org-src-token'
    or (v_detail ->> 'last_exchange_date')::date <> current_date - 365
    or jsonb_array_length(v_detail -> 'members') <> 5
    or jsonb_array_length(v_detail -> 'exclusions') <> 3
    or (v_detail ->> 'blocked_pair_count')::int <> 5
  then raise exception 'Get saved group detail wrong: %', v_detail; end if;
  select m into v_member from jsonb_array_elements(v_detail -> 'members') m where m ->> 'name' = 'Organizer';
  if v_member is null or not (v_member ->> 'is_organizer')::boolean
    or (v_member ->> 'source_participant_id')::uuid <> '00000000-0000-4000-8000-000000000011'
    or not (v_member ->> 'takes_part')::boolean
  then raise exception 'Get saved group organizer member wrong: %', v_member; end if;
  if not exists(select 1 from jsonb_array_elements(public.my_saved_groups('org-src')) e
    where (e ->> 'id')::uuid = v_group and e ->> 'last_exchange_token' = 'org-src-token')
  then raise exception 'My saved groups missing last exchange token'; end if;
  select group_token into v_new_token from test_groups where label = 'new_exchange';
  if (public.exchange_group(v_new_token) ->> 'name') <> 'Renamed Group'
    or (public.exchange_group(v_new_token) ->> 'id')::uuid <> (select group_id from test_groups where label = 'main')
  then raise exception 'Exchange group missed the started exchange'; end if;
  if public.exchange_group('org-fix7') is not null or public.exchange_group('org-nodate') is not null
  then raise exception 'Exchange group matched an exchange with no group'; end if;
  begin
    perform public.exchange_group('a-src');
    raise exception 'Non organizer exchange group accepted';
  exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
  begin
    perform public.get_saved_group('bad-group-token');
    raise exception 'Bad group token read accepted';
  exception when no_data_found then if sqlerrm <> 'This group link doesn''t match a saved group. Check you copied the whole link.' then raise; end if; end;
  raise notice 'PASS: saved group roster read and group-started check';
end; $$;
rollback;
