\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create table app.exchanges(id uuid primary key,status text,drawn_at timestamptz,draw_at timestamptz,draw_error text);
create table app.participants(id uuid primary key,exchange_id uuid,name text,is_organizer boolean,token text);
create table app.assignments(giver_id uuid primary key,receiver_id uuid unique,exchange_id uuid);
create table app.messages(giver_id uuid,body text);
create table app.late_rounds(exchange_id uuid);
create table app.wish_items(participant_id uuid,title text);
create table app.gift_purchase_marks(giver_id uuid references app.assignments(giver_id) on delete cascade);
create table app.shipping_addresses(recipient_id uuid references app.assignments(receiver_id) on delete cascade);
create table app.deliveries(id uuid primary key default gen_random_uuid(),exchange_id uuid,kind text,status text,error text,updated_at timestamptz default now());
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path='' as $$
declare p app.participants; begin select * into p from app.participants where token=p_token and is_organizer; if not found then raise exception 'Only the organizer can do that.' using errcode='42501'; end if; return p; end; $$;
\ir draw_reset_candidate.sql
insert into app.exchanges values
 ('00000000-0000-4000-8000-000000000001','drawn',now()-interval '1 hour',now()+interval '2 days',null),
 ('00000000-0000-4000-8000-000000000002','drawn',now()-interval '1 hour',now()+interval '2 days',null);
insert into app.participants values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Organizer',true,'org'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','Guest',false,'guest'),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','Other',true,'other');
insert into app.assignments values ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001');
insert into app.messages values ('00000000-0000-4000-8000-000000000011','Private message');
insert into app.wish_items values ('00000000-0000-4000-8000-000000000011','Preserved wish');
insert into app.gift_purchase_marks values ('00000000-0000-4000-8000-000000000011');
insert into app.shipping_addresses values ('00000000-0000-4000-8000-000000000012');
insert into app.late_rounds values ('00000000-0000-4000-8000-000000000001');
insert into app.deliveries(exchange_id,kind,status) values
 ('00000000-0000-4000-8000-000000000001','match','queued'),
 ('00000000-0000-4000-8000-000000000001','match','sending'),
 ('00000000-0000-4000-8000-000000000001','match','dry_run'),
 ('00000000-0000-4000-8000-000000000001','joined','queued'),
 ('00000000-0000-4000-8000-000000000002','match','queued');
set local role anon;
do $$ begin
 begin perform public.reset_draw_checked('guest',now()-interval '1 hour',true); raise exception 'Guest reset accepted'; exception when insufficient_privilege then null; end;
 begin perform public.reset_draw_checked('org',now(),true); raise exception 'Stale reset accepted'; exception when raise_exception then if sqlerrm<>'This draw changed. Refresh before resetting.' then raise; end if; end;
 begin perform public.reset_draw_checked('org',now()-interval '1 hour',true); raise exception 'Reset while sending accepted'; exception when raise_exception then if sqlerrm not like 'Match messages are being sent.%' then raise; end if; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from app.assignments)<>1 or (select count(*) from app.deliveries where status='queued')<>3 then raise exception 'Failed reset changed data'; end if;
end $$;
update app.deliveries set status='sent' where status='sending';
set local role anon;
select public.reset_draw_checked('org',now()-interval '1 hour',true);
reset role;
do $$ begin
 if (select status from app.exchanges where id='00000000-0000-4000-8000-000000000001')<>'open'
 or (select draw_at from app.exchanges where id='00000000-0000-4000-8000-000000000001') is distinct from now()+interval '2 days'
 or exists(select 1 from app.assignments) or exists(select 1 from app.messages)
 or exists(select 1 from app.gift_purchase_marks) or exists(select 1 from app.shipping_addresses) or exists(select 1 from app.late_rounds)
 or (select count(*) from app.participants)<>3 or (select count(*) from app.wish_items)<>1
 or (select count(*) from app.deliveries where kind='match' and status='failed')<>1
 or (select count(*) from app.deliveries where status='sent')<>1
 or (select count(*) from app.deliveries where status='dry_run')<>1
 or (select count(*) from app.deliveries where status='queued')<>2
 then raise exception 'Reset scope, history, or schedule regression'; end if;
end $$;
set local role anon;
select public.reset_draw('other');
reset role;
do $$ begin
 if (select draw_at from app.exchanges where id='00000000-0000-4000-8000-000000000002') is not null then raise exception 'Legacy reset kept schedule'; end if;
 raise notice 'PASS: organizer-only current draw reset, in-flight guard, cancellation, preserved history/roster/wishlists, schedule choice, scope';
end $$;
rollback;
