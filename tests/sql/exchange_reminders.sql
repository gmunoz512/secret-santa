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
insert into app.exchanges values ('00000000-0000-4000-8000-000000000001','Synthetic Christmas','open',current_date+5,now()+interval '1 day');
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,claim_code,token_hash,token_enc,created_at)
select id::uuid,'00000000-0000-4000-8000-000000000001',n,org,takes,kind,contact,claim,token,convert_to(token,'UTF8'),created
from (values
 ('00000000-0000-4000-8000-000000000011','Organizer',true,false,'email','org@example.invalid',null,'org',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000012','Pending',false,true,'email','pending@example.invalid','pending-code','pending',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000013','Empty',false,true,'email','empty@example.invalid',null,'empty',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000014','Wishlist',false,true,'email','wishlist@example.invalid',null,'wishlist',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000015','SMS',false,true,'sms','+12025550100','sms-code','sms',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000016','New',false,true,'email','new@example.invalid','new-code','new',now()),
 ('00000000-0000-4000-8000-000000000017','Opted out',false,true,'email','out@example.invalid',null,'out',now()-interval '2 days')
) as v(id,n,org,takes,kind,contact,claim,token,created);
insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000014');
do $$
begin
 if has_function_privilege('anon','public.queue_due_reminders()','execute') or has_function_privilege('authenticated','public.queue_due_reminders()','execute')
 or not has_function_privilege('service_role','public.queue_due_reminders()','execute') then raise exception 'Queue privilege regression'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Default opt-in violated'; end if;
 if app.has_due_reminders() then raise exception 'Default-off scheduler wakeup'; end if;
 if not exists(select 1 from cron.jobs where name='santaclaude-due-reminders' and schedule='0 * * * *') then raise exception 'Independent hourly schedule missing'; end if;
 execute (select command from cron.jobs where name='santaclaude-due-reminders');
 if exists(select 1 from net.calls) then raise exception 'Idle scheduler called sender'; end if;
end; $$;
set local role anon;
do $$
begin
 begin
  perform public.set_exchange_reminders('empty',true,true);
  raise exception 'Participant edited organizer rules';
 exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
 perform public.set_my_reminder_preference('out',true);
 perform public.set_exchange_reminders('org',true,true);
 if public.exchange_reminder_settings('out')->>'opted_out' <> 'true' then raise exception 'Opt-out missing'; end if;
end; $$;
reset role;
do $$
begin
 if not app.has_due_reminders() then raise exception 'Due reminders not detected with empty delivery queue'; end if;
 execute (select command from cron.jobs where name='santaclaude-due-reminders');
 if (select count(*) from net.calls)<>1 then raise exception 'Scheduled sender wakeup failed'; end if;
end; $$;
set local role service_role;
do $$
begin
 if public.queue_due_reminders()<>2 then raise exception 'Expected exactly two eligible reminders'; end if;
 if public.queue_due_reminders()<>0 then raise exception 'Duplicate reminders queued'; end if;
end; $$;
reset role;
do $$
begin
 if app.has_due_reminders() then raise exception 'Already queued reminders still trigger scheduler'; end if;
 execute (select command from cron.jobs where name='santaclaude-due-reminders');
 if (select count(*) from net.calls)<>1 then raise exception 'Duplicate scheduled wakeup'; end if;
 if not exists(select 1 from app.deliveries where participant_id='00000000-0000-4000-8000-000000000012' and kind='rsvp_reminder') or
 not exists(select 1 from app.deliveries where participant_id='00000000-0000-4000-8000-000000000013' and kind='wishlist_reminder') then raise exception 'Wrong reminder recipients'; end if;
 update app.participants set claim_code=null where id='00000000-0000-4000-8000-000000000012';
 insert into app.wish_items(participant_id) values('00000000-0000-4000-8000-000000000012');
 perform public.set_my_reminder_preference('empty',true);
 if jsonb_array_length(public.claim_deliveries(50))<>0 then raise exception 'Obsolete reminders escaped claim recheck'; end if;
 if (select count(*) from app.deliveries where status='failed' and error='Reminder no longer needed.')<>2 then raise exception 'Obsolete reminders not canceled'; end if;
 perform public.set_my_reminder_preference('empty',false);
 if public.queue_due_reminders()<>0 then raise exception 'Duplicate reminder after opt-out toggle'; end if;
 raise notice 'PASS: default-off reminders, organizer permission, email-only eligibility, opt-out, no duplicates and stale reminder cancellation';
end; $$;
rollback;
