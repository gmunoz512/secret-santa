\set ON_ERROR_STOP on
begin;
create extension if not exists pgcrypto;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema app; create schema auth;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
create table app.participants(id uuid primary key, exchange_id uuid, name text, email text, contact_kind text, contact text,
  is_organizer boolean, claim_code text, token_hash text, token_enc bytea);
create table app.deliveries(id uuid primary key default gen_random_uuid(), participant_id uuid, exchange_id uuid, kind text, channel text, to_contact text);
create function app.hash_token(t text) returns text language sql immutable as $$ select encode(public.digest(coalesce(t,''),'sha256'),'hex') $$;
create function app.new_token() returns text language sql volatile as $$ select translate(encode(public.gen_random_bytes(18),'base64'),'+/=','-_') $$;
create function app.seal(t text) returns bytea language sql as $$ select convert_to(t,'UTF8') $$;
create function app.me(t text) returns app.participants language plpgsql stable as $$
declare r app.participants; begin select * into r from app.participants where token_hash=app.hash_token(t);
 if not found then raise exception 'This link doesn''t match anyone.' using errcode='PT404'; end if; return r; end $$;
\ir ../../supabase/migrations/20261211160000_rotate_private_link.sql
insert into auth.users values ('00000000-0000-4000-8000-0000000000aa','org@example.com',now());
insert into app.participants values
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000000e1','Org','org@example.com','email','org@example.com',true,null,app.hash_token('orgtoken-old-123456'),null),
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000000e1','Mem',null,'email','mem@example.com',false,null,app.hash_token('memtoken-old-123456'),null);
do $$ declare t text; n int; begin
  -- a member rotates their own link: old stops working, new works
  t := public.rotate_my_link('memtoken-old-123456');
  if (select name from app.me(t)) <> 'Mem' then raise exception 'new member link broken'; end if;
  begin perform app.me('memtoken-old-123456'); raise exception 'old member link still works'; exception when sqlstate 'PT404' then null; end;
  -- someone holding the organizer link but not signed in can't rotate it
  begin perform public.rotate_my_link('orgtoken-old-123456'); raise exception 'leaked organizer link rotated'; exception when insufficient_privilege then null; end;
  -- the signed-in organizer can
  perform set_config('test.uid','00000000-0000-4000-8000-0000000000aa',true);
  t := public.rotate_my_link('orgtoken-old-123456');
  begin perform app.me('orgtoken-old-123456'); raise exception 'old organizer link still works'; exception when sqlstate 'PT404' then null; end;
  -- operator rotation queues exactly one lost_link email and nothing else
  t := app.rotate_participant_link('00000000-0000-4000-8000-000000000001');
  select count(*) into n from app.deliveries where kind='lost_link' and to_contact='org@example.com';
  if n <> 1 then raise exception 'expected one lost_link delivery, got %', n; end if;
end $$;
-- anon cannot call the operator function
set local role anon;
do $$ begin perform app.rotate_participant_link('00000000-0000-4000-8000-000000000002'); raise exception 'anon rotated';
exception when insufficient_privilege then null; end $$;
rollback;
\echo rotate_private_link OK
