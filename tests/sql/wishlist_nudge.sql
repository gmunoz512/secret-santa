\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role;
create schema app;
create table app.exchanges(id uuid primary key,name text not null,status text not null,exchange_date date,draw_at timestamptz);
create table app.participants(id uuid primary key,exchange_id uuid not null references app.exchanges,name text not null,
 is_organizer boolean not null default false,takes_part boolean not null default true,contact_kind text,contact text,
 claim_code text,token_hash text not null,token_enc bytea,created_at timestamptz not null default now());
create table app.wish_items(id uuid primary key default gen_random_uuid(),participant_id uuid not null references app.participants);
create table app.deliveries(id uuid primary key default gen_random_uuid(),participant_id uuid not null references app.participants,
 exchange_id uuid not null references app.exchanges,kind text not null check(kind in ('created','joined','invite','match','lost_link')),
 channel text not null,to_contact text not null,status text not null default 'queued',error text,attempts integer not null default 0,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create function app.me(p_token text) returns app.participants language plpgsql stable as $$
declare p app.participants; begin select * into p from app.participants where token_hash=p_token; if not found then raise exception 'Invalid link'; end if; return p; end; $$;
create function app.organizer(p_token text) returns app.participants language plpgsql stable as $$
declare p app.participants:=app.me(p_token); begin if not p.is_organizer then raise exception 'Only the organizer can do that.'; end if; return p; end; $$;
create function app.send_allowed(uuid) returns boolean language sql stable as $$ select count(*)<5 from app.deliveries where participant_id=$1 and created_at>now()-interval '1 hour' $$;
create function app.unseal(bytea) returns text language sql immutable as $$ select convert_from($1,'UTF8') $$;
-- Disposable scheduler and network stubs record calls without making requests.
create schema cron;
create schema net;
create table cron.jobs(name text primary key,schedule text,command text);
create table net.calls(url text,body jsonb,headers jsonb,timeout_milliseconds integer);
create function cron.schedule(text,text,text) returns bigint language sql as $$
 insert into cron.jobs values($1,$2,$3) returning 1::bigint;
$$;
create function net.http_post(url text,body jsonb,headers jsonb,timeout_milliseconds integer) returns bigint language sql as $$
 insert into net.calls values(url,body,headers,timeout_milliseconds) returning 1::bigint;
$$;
\ir exchange_reminders_candidate.sql

\ir ../../supabase/migrations/20261211130000_wishlist_nudge_switch.sql

-- Synthetic people only (example.invalid addresses). Nothing here can send anything:
-- the test database has no providers, no network, and only inserts rows into app.deliveries.
insert into app.exchanges values
 ('00000000-0000-4000-8000-0000000000a1','Soon','open',current_date+5,null),
 ('00000000-0000-4000-8000-0000000000a2','Far away','open',current_date+40,null),
 ('00000000-0000-4000-8000-0000000000a3','Past','open',current_date-2,null),
 ('00000000-0000-4000-8000-0000000000a4','No date','open',null,null);
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,claim_code,token_hash,token_enc,created_at)
select id::uuid,ex::uuid,n,org,takes,kind,contact,claim,token,convert_to(token,'UTF8'),created
from (values
 ('00000000-0000-4000-8000-000000000101','00000000-0000-4000-8000-0000000000a1','Organizer',true,true,'email','org@example.invalid',null,'t-org',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000102','00000000-0000-4000-8000-0000000000a1','Empty',false,true,'email','empty@example.invalid',null,'t-empty',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000103','00000000-0000-4000-8000-0000000000a1','Has wish',false,true,'email','wish@example.invalid',null,'t-wish',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000104','00000000-0000-4000-8000-0000000000a1','Pending',false,true,'email','pending@example.invalid','code','t-pending',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000105','00000000-0000-4000-8000-0000000000a1','Texter',false,true,'sms','+12025550100',null,'t-sms',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000106','00000000-0000-4000-8000-0000000000a1','Just joined',false,true,'email','new@example.invalid',null,'t-new',now()-interval '30 hours'),
 ('00000000-0000-4000-8000-000000000107','00000000-0000-4000-8000-0000000000a1','Opted out',false,true,'email','out@example.invalid',null,'t-out',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000108','00000000-0000-4000-8000-0000000000a1','Sitting out',false,false,'email','sit@example.invalid',null,'t-sit',now()-interval '3 days'),
 ('00000000-0000-4000-8000-000000000109','00000000-0000-4000-8000-0000000000a2','Far member',false,true,'email','far@example.invalid',null,'t-far',now()-interval '3 days'),
 ('00000000-0000-4000-8000-00000000010a','00000000-0000-4000-8000-0000000000a3','Past member',false,true,'email','past@example.invalid',null,'t-past',now()-interval '3 days'),
 ('00000000-0000-4000-8000-00000000010b','00000000-0000-4000-8000-0000000000a4','Undated member',false,true,'email','undated@example.invalid',null,'t-undated',now()-interval '3 days')
) as v(id,ex,n,org,takes,kind,contact,claim,token,created);
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000103');
insert into app.reminder_opt_out(participant_id) values('00000000-0000-4000-8000-000000000107');

-- 1. Off by default: selection empty, nothing queued, no scheduler wake-up, and the switch is private.
do $$
begin
 if app.feature_on('wishlist_nudge') then raise exception 'Nudge must default to off'; end if;
 if exists(select 1 from app.wishlist_nudge_candidates()) then raise exception 'Candidates while off'; end if;
 if app.has_due_reminders() then raise exception 'Scheduler wakes while off'; end if;
 if has_table_privilege('anon','app.feature_switches','select') or has_table_privilege('authenticated','app.feature_switches','update')
  or has_function_privilege('anon','app.wishlist_nudge_candidates()','execute') or has_function_privilege('authenticated','app.feature_on(text)','execute') then
  raise exception 'Switch or selection exposed to the browser roles';
 end if;
end; $$;
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>0 then raise exception 'Queued while off'; end if;
end; $$;
reset role;
do $$ begin if exists(select 1 from app.deliveries) then raise exception 'Delivery rows exist while off'; end if; end; $$;

-- 2. Organizer-enabled wishlist reminders still behave exactly as before while the nudge is off.
insert into app.exchange_reminders(exchange_id,wishlist) values('00000000-0000-4000-8000-0000000000a1',true);
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>3 then raise exception 'Organizer reminders changed: expected Organizer, Empty and Just joined (24h rule)'; end if;
end; $$;
reset role;
delete from app.deliveries;
delete from app.exchange_reminders;

-- 3. Switch on: exactly the right people, no organizer opt-in needed.
update app.feature_switches set enabled=true where name='wishlist_nudge';
do $$
declare got text;
begin
 select string_agg(p.name,',' order by p.name) into got from app.participants p where p.id in (select app.wishlist_nudge_candidates());
 if got is distinct from 'Empty,Organizer' then raise exception 'Wrong nudge candidates: %',got; end if;
 if not app.has_due_reminders() then raise exception 'Scheduler should wake when a nudge is due'; end if;
end; $$;
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>2 then raise exception 'Expected two nudges queued'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Nudge queued twice'; end if;
end; $$;
reset role;
do $$
begin
 if (select count(*) from app.deliveries where kind='wishlist_reminder' and status='queued')<>2 then raise exception 'Wrong delivery rows'; end if;
 if exists(select 1 from app.deliveries where kind<>'wishlist_reminder' or to_contact not like '%@example.invalid') then raise exception 'Unexpected delivery rows'; end if;
 if exists(select 1 from app.wishlist_nudge_candidates()) then raise exception 'Already-queued people are still candidates'; end if;
 if app.has_due_reminders() then raise exception 'Scheduler still waking with nothing left to queue'; end if;
end; $$;

-- 4. Stale nudges are cancelled at claim time: they add a wish, or opt out, or the switch goes off.
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000102');
do $$
begin
 if jsonb_array_length(public.claim_deliveries(50))<>1 then raise exception 'Only the person still without a wishlist should be claimable'; end if;
 if (select count(*) from app.deliveries where status='failed' and error='Reminder no longer needed.')<>1 then raise exception 'Stale nudge not cancelled'; end if;
end; $$;
update app.deliveries set status='queued' where participant_id='00000000-0000-4000-8000-000000000101';
update app.feature_switches set enabled=false where name='wishlist_nudge';
do $$
begin
 if jsonb_array_length(public.claim_deliveries(50))<>0 then raise exception 'Switch off must stop queued nudges'; end if;
 if exists(select 1 from app.wishlist_nudge_candidates()) then raise exception 'Candidates after switching off'; end if;
 raise notice 'PASS: wishlist nudge is off by default, selects only claimed email members without wishes in the next 21 days, skips opt-outs, nobody twice, and the switch cancels queued nudges';
end; $$;
rollback;
