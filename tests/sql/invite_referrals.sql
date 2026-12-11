\set ON_ERROR_STOP on
-- Disposable PostgreSQL database only; synthetic data.
begin;
create role anon; create role authenticated;
create schema app;
create table app.exchanges(id uuid primary key, name text, budget text, exchange_date date, message text, status text, drawn_at timestamptz, occasion text, theme text, draw_at timestamptz, draw_error text, invite_code text);
create table app.participants(id uuid primary key, exchange_id uuid, name text, photo text, email text, is_organizer boolean, takes_part boolean, contact_kind text, contact text, claim_code text, token_hash text, token_enc bytea, created_at timestamptz default now());
create table app.assignments(giver_id uuid, receiver_id uuid);
create table app.wish_items(id uuid primary key default gen_random_uuid(), participant_id uuid);
create table app.exclusions(id uuid primary key default gen_random_uuid(), exchange_id uuid, a_id uuid, b_id uuid, created_at timestamptz default now());
create table app.deliveries(id uuid primary key default gen_random_uuid(), participant_id uuid, kind text, channel text, status text, error text, updated_at timestamptz default now(), created_at timestamptz default now());
create function app.hash_token(t text) returns text language sql immutable as $$ select t $$;
create function app.seal(t text) returns bytea language sql as $$ select convert_to(t,'UTF8') $$;
create function app.wishlist(p uuid) returns jsonb language sql as $$ select '[]'::jsonb $$;
create function app.thread(p uuid, w text) returns jsonb language sql as $$ select '[]'::jsonb $$;
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants; begin select * into p from app.participants where token_hash=p_token and is_organizer; if not found then raise exception 'Only the organizer can do that.' using errcode='42501'; end if; return p; end; $$;
create function app.is_admin() returns boolean language sql as $$ select coalesce(current_setting('test.admin', true), '') = '1' $$;
-- two exchanges, one existing participant row BEFORE the migration (backfill check)
insert into app.exchanges(id,name,status,invite_code) values
 ('00000000-0000-4000-8000-0000000000e1','Synthetic','open','abcd2345'),
 ('00000000-0000-4000-8000-0000000000e2','Other','open','zzzz9999');
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,token_hash,created_at) values
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000000e1','Org',true,true,'org-token',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000000e1','Mem',false,true,'mem-token',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-0000000000e2','Stranger',true,true,'str-token',now()-interval '2 days');
\ir ../../supabase/migrations/20261211170000_members_see_invite_code.sql
\ir ../../supabase/migrations/20261211180000_invite_referrals.sql
do $$ declare mem_ref text; org_ref text; str_ref text; v jsonb; ok boolean; begin
  -- backfilled, short, unique, and never the token
  if (select count(*) from app.participants where ref_code is null) <> 0 then raise exception 'missing ref'; end if;
  if (select count(distinct ref_code) from app.participants) <> 3 then raise exception 'refs not unique'; end if;
  if exists (select 1 from app.participants where length(ref_code) <> 10 or ref_code = token_hash) then raise exception 'bad ref'; end if;
  v := public.get_my_view('mem-token');
  mem_ref := v->'me'->>'ref';
  if mem_ref is distinct from (select ref_code from app.participants where name='Mem') then raise exception 'member did not get own ref'; end if;
  if v->'exchange'->>'invite_code' <> 'abcd2345' then raise exception 'member did not get invite code'; end if;
  if v::text like '%org-token%' or v::text like '%mem-token%' or v::text ilike '%'||(select ref_code from app.participants where name='Org')||'%' then raise exception 'view leaks a token or another member''s ref'; end if;
  org_ref := (select ref_code from app.participants where name='Org');
  str_ref := (select ref_code from app.participants where name='Stranger');
  -- opens: one per visitor per sharer; unknown/foreign refs and bad input record nothing
  perform public.record_invite_event('abcd2345', mem_ref, 'open', 'visitor0001');
  perform public.record_invite_event('abcd2345', mem_ref, 'open', 'visitor0001');
  perform public.record_invite_event('abcd2345', mem_ref, 'open', 'visitor0002');
  if public.record_invite_event('abcd2345', 'nope', 'open', 'visitor0003') then raise exception 'bad ref recorded'; end if;
  if public.record_invite_event('abcd2345', str_ref, 'open', 'visitor0003') then raise exception 'foreign ref recorded'; end if;
  if public.record_invite_event('nocode', mem_ref, 'open', 'visitor0003') then raise exception 'bad code recorded'; end if;
  if public.record_invite_event('abcd2345', mem_ref, 'open', 'x') then raise exception 'bad visitor recorded'; end if;
  if public.record_invite_event('abcd2345', mem_ref, 'click', 'visitor0003') then raise exception 'bad kind recorded'; end if;
  if (select count(*) from app.invite_events where kind='open') <> 2 then raise exception 'expected 2 opens, got %', (select count(*) from app.invite_events where kind='open'); end if;
  -- joins need a fresh member's own token in this exchange
  insert into app.participants(id,exchange_id,name,is_organizer,takes_part,token_hash) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-0000000000e1','New',false,true,'new-token');
  if public.record_invite_event('abcd2345', mem_ref, 'join', 'visitor0002', 'wrong-token') then raise exception 'join without a real token'; end if;
  if public.record_invite_event('abcd2345', mem_ref, 'join', 'visitor0002', 'org-token') then raise exception 'old member counted as a join'; end if;
  if not public.record_invite_event('abcd2345', mem_ref, 'join', 'visitor0002', 'new-token') then raise exception 'join not recorded'; end if;
  perform public.record_invite_event('abcd2345', org_ref, 'join', 'visitor0009', 'new-token');
  if (select count(*) from app.invite_events where kind='join') <> 1 then raise exception 'a person was counted as joined twice'; end if;
  -- organizer sees counts; a plain member and a stranger cannot
  v := public.invite_stats('org-token');
  if (v->0->>'name') <> 'Mem' or (v->0->>'opens')::int <> 2 or (v->0->>'joins')::int <> 1 then raise exception 'bad organizer stats: %', v; end if;
  begin perform public.invite_stats('mem-token'); raise exception 'member read stats'; exception when sqlstate '42501' then null; end;
  -- admin only
  begin perform public.admin_invite_stats(); raise exception 'non-admin read admin stats'; exception when sqlstate '42501' then null; end;
  perform set_config('test.admin','1',true);
  if jsonb_array_length(public.admin_invite_stats()) <> 1 then raise exception 'admin stats wrong'; end if;
end $$;
-- anon can record but cannot read the table or the stats
set local role anon;
do $$ begin
  perform public.record_invite_event('abcd2345','x','open','visitor0004');
  begin perform count(*) from app.invite_events; raise exception 'anon read table'; exception when insufficient_privilege then null; end;
  begin perform public.admin_invite_stats(); raise exception 'anon ran admin stats'; exception when insufficient_privilege then null; end;
end $$;
rollback;
