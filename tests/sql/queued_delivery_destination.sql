\set ON_ERROR_STOP on
-- Run only in a disposable PostgreSQL database. No actual emails or tokens.
begin;
create role anon;
create role authenticated;
create role service_role;
create schema app;
create table app.exchanges (id uuid primary key, name text not null);
create table app.participants (
  id uuid primary key, exchange_id uuid not null references app.exchanges(id),
  name text not null, is_organizer boolean not null default false,
  contact_kind text, contact text, claim_code text, token_enc bytea
);
create table app.deliveries (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references app.participants(id),
  exchange_id uuid not null references app.exchanges(id),
  kind text not null, channel text not null, to_contact text not null,
  status text not null default 'queued', error text, attempts integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- Stub encryption with synthetic markers to test routing, not cryptography.
create function app.unseal(bytea) returns text language sql immutable
as $$ select convert_from($1, 'UTF8') $$;
\ir ../../supabase/migrations/20261204034550_guard_queued_delivery_destination.sql

do $$
declare
  x uuid := gen_random_uuid();
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  pending uuid := gen_random_uuid();
  d_ok uuid; d_old uuid; d_sms uuid; d_channel uuid; d_removed uuid;
  d_retry_old uuid; d_retry_ok uuid; d_sent uuid; d_pending uuid;
  result jsonb;
begin
  insert into app.exchanges values (x, 'Synthetic exchange');
  insert into app.participants values
    (a,x,'A',true,'email','current@example.invalid',null,convert_to('synthetic-current-token','UTF8')),
    (b,x,'B',false,'sms','+12025550100',null,convert_to('synthetic-sms-token','UTF8')),
    (c,x,'C',false,null,null,null,convert_to('synthetic-removed-token','UTF8')),
    (pending,x,'Pending',false,'email','invite@example.invalid','synthetic-claim-code',null);
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(a,x,'joined','email','current@example.invalid') returning id into d_ok;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(a,x,'match','email','old@example.invalid') returning id into d_old;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(b,x,'match','sms','+12025550100') returning id into d_sms;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(a,x,'match','sms','current@example.invalid') returning id into d_channel;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(c,x,'match','email','removed@example.invalid') returning id into d_removed;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact,status,attempts,updated_at)
    values(a,x,'match','email','old@example.invalid','sending',1,now()-interval '6 minutes') returning id into d_retry_old;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact,status,attempts,updated_at)
    values(a,x,'match','email','current@example.invalid','sending',1,now()-interval '6 minutes') returning id into d_retry_ok;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact,status)
    values(a,x,'match','email','old@example.invalid','sent') returning id into d_sent;
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    values(pending,x,'invite','email','invite@example.invalid') returning id into d_pending;
  result := public.claim_deliveries(50);
  if jsonb_array_length(result) <> 4 then raise exception 'Unexpected claim count'; end if;
  if not exists(select 1 from jsonb_array_elements(result) j where (j->>'id')::uuid=d_ok and j->>'to'='current@example.invalid' and j->>'token'='synthetic-current-token') then raise exception 'Current email delivery lost'; end if;
  if not exists(select 1 from jsonb_array_elements(result) j where (j->>'id')::uuid=d_sms and j->>'token'='synthetic-sms-token') then raise exception 'Current SMS delivery lost'; end if;
  if not exists(select 1 from jsonb_array_elements(result) j where (j->>'id')::uuid=d_pending and j->>'claim_code'='synthetic-claim-code' and j->>'token' is null) then raise exception 'Pending invite delivery changed'; end if;
  if not exists(select 1 from jsonb_array_elements(result) j where (j->>'id')::uuid=d_retry_ok) then raise exception 'Valid retry lost'; end if;
  if exists(select 1 from app.deliveries where id in (d_old,d_channel,d_removed,d_retry_old) and status <> 'failed') then raise exception 'Stale delivery not rejected'; end if;
  if exists(select 1 from jsonb_array_elements(result) j where (j->>'id')::uuid in (d_old,d_channel,d_removed,d_retry_old,d_sent)) then raise exception 'Stale or completed delivery escaped guard'; end if;
  if (select status from app.deliveries where id=d_sent) <> 'sent' then raise exception 'Completed history modified'; end if;
  if (select attempts from app.deliveries where id=d_retry_ok) <> 2 then raise exception 'Retry accounting changed'; end if;
  if jsonb_array_length(public.claim_deliveries(50)) <> 0 then raise exception 'Already claimed items returned twice'; end if;
  if has_function_privilege('anon','public.claim_deliveries(integer)','execute')
    or has_function_privilege('authenticated','public.claim_deliveries(integer)','execute')
    or not has_function_privilege('service_role','public.claim_deliveries(integer)','execute')
  then raise exception 'Queue execution privilege regression'; end if;
  raise notice 'PASS: queued destinations, cleared/changed contacts, retry behavior, claim links, completed history, and service-only execution';
end;
$$;
rollback;
