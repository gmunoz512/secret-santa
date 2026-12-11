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
\ir ../../supabase/migrations/20261211150000_wishlist_nudge_skip_test_domains.sql

-- Synthetic people only (example.invalid addresses). Nothing here can send anything.
-- Exchange dates are moved between steps to stand in for the days passing.
insert into app.exchanges values
 ('00000000-0000-4000-8000-0000000000b1','Nine day exchange','open',current_date+9,null),
 ('00000000-0000-4000-8000-0000000000b2','Eight day exchange','open',current_date+8,null),
 ('00000000-0000-4000-8000-0000000000b3','Past exchange','open',current_date-3,null);
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,claim_code,token_hash,token_enc,created_at)
select id::uuid,ex::uuid,n,org,takes,kind,contact,claim,token,convert_to(token,'UTF8'),now()-interval '3 days'
from (values
 ('00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-0000000000b1','Organizer',true,true,'email','org@samplemail.com',null,'t-org'),
 ('00000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-0000000000b1','Empty',false,true,'email','empty@samplemail.com',null,'t-empty'),
 ('00000000-0000-4000-8000-000000000203','00000000-0000-4000-8000-0000000000b1','Has wish',false,true,'email','wish@samplemail.com',null,'t-wish'),
 ('00000000-0000-4000-8000-000000000204','00000000-0000-4000-8000-0000000000b1','Pending',false,true,'email','pending@samplemail.com','code','t-pending'),
 ('00000000-0000-4000-8000-000000000205','00000000-0000-4000-8000-0000000000b1','Texter',false,true,'sms','+12025550100',null,'t-sms'),
 ('00000000-0000-4000-8000-000000000206','00000000-0000-4000-8000-0000000000b1','Opted out',false,true,'email','out@samplemail.com',null,'t-out'),
 ('00000000-0000-4000-8000-000000000207','00000000-0000-4000-8000-0000000000b1','Sitting out',false,false,'email','sit@samplemail.com',null,'t-sit'),
 ('00000000-0000-4000-8000-000000000208','00000000-0000-4000-8000-0000000000b2','Eight days',false,true,'email','eight@samplemail.com',null,'t-eight'),
 ('00000000-0000-4000-8000-000000000209','00000000-0000-4000-8000-0000000000b3','Past member',false,true,'email','past@samplemail.com',null,'t-past'),
 ('00000000-0000-4000-8000-00000000020a','00000000-0000-4000-8000-0000000000b1','Adds later',false,true,'email','adds@samplemail.com',null,'t-adds')
) as v(id,ex,n,org,takes,kind,contact,claim,token);
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000203');
insert into app.reminder_opt_out(participant_id) values('00000000-0000-4000-8000-000000000206');

-- 1. Off by default: nothing selected, nothing queued, private tables.
do $$
begin
 if app.feature_on('wishlist_nudge') then raise exception 'Nudge must default to off'; end if;
 if exists(select 1 from app.wishlist_nudge_candidates(9::smallint)) then raise exception 'Candidates while off'; end if;
 if app.has_due_reminders() then raise exception 'Scheduler wakes while off'; end if;
 if has_table_privilege('anon','app.feature_switches','select') or has_table_privilege('authenticated','app.feature_switches','update')
  or has_table_privilege('anon','app.wishlist_nudge_test_exchanges','select')
  or has_function_privilege('anon','app.wishlist_nudge_candidates(smallint)','execute') then
  raise exception 'Switch or selection exposed to the browser roles';
 end if;
end; $$;
set local role service_role;
do $$ begin if public.queue_due_reminders()<>0 then raise exception 'Queued while off'; end if; end; $$;
reset role;
do $$ begin if exists(select 1 from app.deliveries) then raise exception 'Delivery rows exist while off'; end if; end; $$;

-- 2. Switch on, 9-day mark: exactly the eligible people of the exchange that is 9 days away.
update app.feature_switches set enabled=true where name='wishlist_nudge';
do $$
declare got text;
begin
 select string_agg(p.name,',' order by p.name) into got from app.participants p where p.id in (select app.wishlist_nudge_candidates(9::smallint));
 if got is distinct from 'Adds later,Empty,Organizer' then raise exception 'Wrong 9-day candidates: %',got; end if;
 if exists(select 1 from app.wishlist_nudge_candidates(7::smallint)) or exists(select 1 from app.wishlist_nudge_candidates(5::smallint)) then raise exception 'Wrong mark selected'; end if;
 if not app.has_due_reminders() then raise exception 'Scheduler should wake when a nudge is due'; end if;
end; $$;
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>3 then raise exception 'Expected three 9-day nudges'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Nudge queued twice for the same mark'; end if;
end; $$;
reset role;
do $$
begin
 if (select count(*) from app.deliveries where reminder_mark=9 and status='queued')<>3 then raise exception 'Wrong 9-day rows'; end if;
 if exists(select 1 from app.deliveries where reminder_mark is null or to_contact not like '%@samplemail.com') then raise exception 'Unexpected delivery rows'; end if;
 -- the claim output tells the sender the mark, so the link can open the add-wish sheet
 if exists(select 1 from jsonb_array_elements(public.claim_deliveries(50)) x where (x->>'reminder_mark')::int is distinct from 9) then raise exception 'Claim did not report the mark'; end if;
end; $$;
update app.deliveries set status='sent' where reminder_mark=9;

-- 3. Day 8: no mark, nothing new.
update app.exchanges set exchange_date=exchange_date-1 where id in ('00000000-0000-4000-8000-0000000000b1');
set local role service_role;
do $$ begin if public.queue_due_reminders()<>0 then raise exception 'Nudge on a day that is not a mark'; end if; end; $$;
reset role;

-- 4. Day 7: the same people again, once. "Adds later" adds a wish first, so they drop out.
update app.exchanges set exchange_date=exchange_date-1 where id in ('00000000-0000-4000-8000-0000000000b1');
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-00000000020a');
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>2 then raise exception 'Expected two 7-day nudges (Organizer, Empty)'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Duplicate 7-day nudge'; end if;
end; $$;
reset role;
do $$ begin
 if exists(select 1 from app.deliveries where participant_id='00000000-0000-4000-8000-00000000020a' and reminder_mark=7) then raise exception 'Nudge after a wish was added'; end if;
 if (select count(*) from app.deliveries where reminder_mark=7)<>2 then raise exception 'Wrong 7-day rows'; end if;
end; $$;

-- 5. A wish added after queueing cancels the nudge before it is sent; the switch going off cancels the rest.
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000202');
do $$
begin
 if jsonb_array_length(public.claim_deliveries(50))<>1 then raise exception 'Only the person still without a wishlist should be claimable'; end if;
 if not exists(select 1 from app.deliveries where participant_id='00000000-0000-4000-8000-000000000202' and reminder_mark=7 and status='failed' and error='Reminder no longer needed.') then raise exception 'Stale nudge not cancelled'; end if;
end; $$;
update app.deliveries set status='queued' where participant_id='00000000-0000-4000-8000-000000000201' and reminder_mark=7;
update app.feature_switches set enabled=false where name='wishlist_nudge';
do $$
begin
 if jsonb_array_length(public.claim_deliveries(50))<>0 then raise exception 'Switch off must stop queued nudges'; end if;
 if exists(select 1 from app.deliveries where reminder_mark is not null and status='queued') then raise exception 'Queued nudge survived switching off'; end if;
end; $$;

-- 6. Day 5 with the switch back on: one more nudge, and never a fourth.
update app.feature_switches set enabled=true where name='wishlist_nudge';
update app.exchanges set exchange_date=exchange_date-2 where id in ('00000000-0000-4000-8000-0000000000b1');
delete from app.wish_items where participant_id='00000000-0000-4000-8000-000000000202';
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>2 then raise exception 'Expected two 5-day nudges'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Duplicate 5-day nudge'; end if;
end; $$;
reset role;
do $$
begin
 if (select count(*) from app.deliveries where participant_id='00000000-0000-4000-8000-000000000201' and reminder_mark is not null)<>3 then raise exception 'A member should have at most one nudge per mark'; end if;
 if (select count(distinct reminder_mark) from app.deliveries where participant_id='00000000-0000-4000-8000-000000000201')<>3 then raise exception 'Marks missing'; end if;
end; $$;
update app.deliveries set status='sent' where reminder_mark=5;

-- 7. Same day as the organizer's wishlist reminder: only one email.
-- Put the exchange back on its 7-day mark is impossible now, so use a fresh exchange on day 7.
insert into app.exchanges values ('00000000-0000-4000-8000-0000000000b4','Seven day exchange','open',current_date+7,null);
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,token_hash,token_enc,created_at)
 values ('00000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-0000000000b4','Seven',false,true,'email','seven@samplemail.com','t-seven',convert_to('t-seven','UTF8'),now()-interval '3 days');
insert into app.exchange_reminders(exchange_id,wishlist) values('00000000-0000-4000-8000-0000000000b4',true);
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>1 then raise exception 'Organizer reminder and nudge both queued on the same day'; end if;
end; $$;
reset role;
do $$
begin
 if (select count(*) from app.deliveries where participant_id='00000000-0000-4000-8000-000000000301' and kind='wishlist_reminder')<>1 then raise exception 'Two wishlist emails on one day'; end if;
 if not exists(select 1 from app.deliveries where participant_id='00000000-0000-4000-8000-000000000301' and reminder_mark is null) then raise exception 'The organizer reminder should be the one sent'; end if;
 if exists(select 1 from app.wishlist_nudge_candidates(7::smallint) c where c='00000000-0000-4000-8000-000000000301') then raise exception 'Nudge still a candidate after the organizer reminder today'; end if;
 raise notice 'PASS: nudges at 9, 7 and 5 days only, off by default, skip people with wishes, opt-outs and unclaimed spots, once per mark, switch off cancels queued nudges, no double email with the organizer reminder';
end; $$;
-- 8. Reserved test domains are never nudged, even with the switch on.
insert into app.exchanges values ('00000000-0000-4000-8000-0000000000b5','Test domain exchange','open',current_date+9,null);
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,token_hash,token_enc,created_at)
select id::uuid,'00000000-0000-4000-8000-0000000000b5',n,false,true,'email',contact,tok,convert_to(tok,'UTF8'),now()-interval '3 days'
from (values
 ('00000000-0000-4000-8000-000000000401','Real domain','real@samplemail.com','t-real'),
 ('00000000-0000-4000-8000-000000000402','Example com','a@example.com','t-ex1'),
 ('00000000-0000-4000-8000-000000000403','Example org','b@example.org','t-ex2'),
 ('00000000-0000-4000-8000-000000000404','Example net','c@example.net','t-ex3'),
 ('00000000-0000-4000-8000-000000000405','Dot test','d@team.test','t-ex4'),
 ('00000000-0000-4000-8000-000000000406','Dot invalid','e@example.invalid','t-ex5'),
 ('00000000-0000-4000-8000-000000000407','Upper case','F@EXAMPLE.COM','t-ex6'),
 ('00000000-0000-4000-8000-000000000408','Subdomain','g@mail.example.org','t-ex7')
) v(id,n,contact,tok);
do $$
declare got text;
begin
 if not app.feature_on('wishlist_nudge') then raise exception 'Switch should be on for this step'; end if;
 select string_agg(p.name,',' order by p.name) into got from app.participants p
   where p.exchange_id='00000000-0000-4000-8000-0000000000b5' and p.id in (select app.wishlist_nudge_candidates(9::smallint));
 if got is distinct from 'Real domain' then raise exception 'Test domains were not excluded: %', got; end if;
 if app.is_test_email('ok@example.com') is not true or app.is_test_email('ok@samplemail.com') is not false then raise exception 'Domain check wrong'; end if;
 if has_function_privilege('anon','app.is_test_email(text)','execute') then raise exception 'Helper exposed'; end if;
 raise notice 'PASS: reserved test domains (example.com/.org/.net, *.test, *.invalid) are excluded from nudges';
end; $$;

rollback;
