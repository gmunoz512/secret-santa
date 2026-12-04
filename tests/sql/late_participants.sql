\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role;
create schema app;
create table app.exchanges(id uuid primary key,status text not null,exchange_date date,drawn_at timestamptz,draw_at timestamptz,draw_error text);
create table app.participants(id uuid primary key default gen_random_uuid(),exchange_id uuid not null references app.exchanges on delete cascade,name text not null,
 token_hash text not null unique,claim_code text unique,token_enc bytea,is_organizer boolean not null default false,takes_part boolean not null default true);
create unique index unique_names on app.participants(exchange_id,lower(btrim(name)));
create table app.assignments(giver_id uuid primary key references app.participants on delete cascade,receiver_id uuid unique references app.participants on delete cascade,exchange_id uuid not null references app.exchanges);
create table app.exclusions(exchange_id uuid,a_id uuid,b_id uuid);
create table app.messages(id uuid primary key default gen_random_uuid(),giver_id uuid references app.participants,body text);
create table app.test_delivery(participant_id uuid,kind text);
create function app.hash_token(text) returns text language sql immutable as $$ select $1 $$;
create function app.new_token() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.unique_code() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants; begin select * into p from app.participants where token_hash=p_token and is_organizer; if not found then raise exception 'Only the organizer can do that.'; end if; return p; end; $$;
create function app.check_name_free(p_exchange uuid,p_name text) returns void language plpgsql stable as $$
begin
 if exists(select 1 from app.participants where exchange_id=p_exchange and lower(name)=lower(btrim(p_name))) then raise exception 'Duplicate name'; end if;
 if (select count(*) from app.participants where exchange_id=p_exchange)>=100 then raise exception 'Full'; end if;
end; $$;
create function app.enqueue(uuid,text) returns boolean language sql volatile as $$ insert into app.test_delivery values($1,$2) returning true $$;
\ir late_participants_candidate.sql

insert into app.exchanges(id,status,exchange_date,drawn_at) values
 ('00000000-0000-4000-8000-000000000001','drawn',current_date+5,now()-interval '1 day'),
 ('00000000-0000-4000-8000-000000000002','open',current_date+5,null),
 ('00000000-0000-4000-8000-000000000003','drawn',current_date-5,now()-interval '6 days');
insert into app.participants(id,exchange_id,name,token_hash,is_organizer,token_enc) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Organizer','org',true,'\x01'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','Original A','a',false,'\x01'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','Original B','b',false,'\x01'),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','Other organizer','other',true,'\x01'),
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000003','Past organizer','past',true,'\x01');
insert into app.assignments values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001');
insert into app.messages(giver_id,body) values('00000000-0000-4000-8000-000000000011','Private original message');
do $$
begin
 if has_table_privilege('anon','app.late_round_members','select') or has_table_privilege('authenticated','app.late_rounds','select') then raise exception 'Late membership exposed'; end if;
end; $$;
set local role anon;
do $$
declare v_round uuid; v_person uuid;
begin
 begin perform public.add_late_people('a',array['Late A','Late B','Late C']); raise exception 'Non-organizer admitted'; exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
 begin perform public.add_late_people('other',array['Late A','Late B','Late C']); raise exception 'Open exchange admitted'; exception when raise_exception then if sqlerrm not like 'Late invitations are available%' then raise; end if; end;
 begin perform public.add_late_people('past',array['Late A','Late B','Late C']); raise exception 'Past exchange admitted'; exception when raise_exception then if sqlerrm not like 'Late invitations are available%' then raise; end if; end;
 begin perform public.add_late_people('org',array['Late A']); raise exception 'One person admitted'; exception when raise_exception then if sqlerrm not like 'Enter distinct names%' then raise; end if; end;
 begin perform public.add_late_people('org',array['Late A','late a','Late C']); raise exception 'Duplicate names admitted'; exception when raise_exception then if sqlerrm not like 'Enter distinct names%' then raise; end if; end;
 begin perform public.add_late_people('org',array['Late A','Original A','Late C']); raise exception 'Existing name admitted'; exception when raise_exception then if sqlerrm <> 'Duplicate name' then raise; end if; end;
 if public.late_round_status('org') is not null then raise exception 'Failed invite left a round'; end if;
 if public.add_late_people('org',array['Late A','Late B','Late C']) <> 3 then raise exception 'Wrong invite count'; end if;
 v_round := (public.late_round_status('org')->>'id')::uuid;
 if jsonb_array_length(public.late_round_status('org')->'member_ids')<>3 then raise exception 'Wrong late membership'; end if;
 begin perform public.complete_late_round('org',v_round); raise exception 'Unconfirmed late members drawn'; exception when raise_exception then if sqlerrm not like 'All late participants must confirm%' then raise; end if; end;
 v_person := (public.late_round_status('org')->'member_ids'->>0)::uuid;
 begin perform public.remove_late_pending('org',v_round,v_person); raise exception 'Group smaller than three'; exception when raise_exception then if sqlerrm not like 'Keep at least three%' then raise; end if; end;
 perform public.add_late_people('org',array['Late D']);
 perform public.remove_late_pending('org',v_round,v_person);
 if jsonb_array_length(public.late_round_status('org')->'member_ids')<>3 then raise exception 'Removal failed'; end if;
end; $$;
reset role;
-- Simulate claim_spot without sending anything or accessing real contacts.
update app.participants set claim_code=null,token_enc='\x02' where id in(select participant_id from app.late_round_members);
do $$
declare v_round uuid := (public.late_round_status('org')->>'id')::uuid; v_person uuid;
begin
 select participant_id into v_person from app.late_round_members limit 1;
 perform public.add_late_people('org',array['Late E']);
 begin perform public.remove_late_pending('org',v_round,v_person); raise exception 'Confirmed participant removed'; exception when raise_exception then if sqlerrm <> 'Only an unconfirmed late invitation can be removed.' then raise; end if; end;
 perform public.remove_late_pending('org',v_round,(select id from app.participants where name='Late E'));
 if public.complete_late_round('org',v_round)<>3 then raise exception 'Wrong late draw size'; end if;
 if public.late_round_status('org') is not null then raise exception 'Draw did not close round'; end if;
 if (select count(*) from app.assignments)<>6 or (select count(*) from app.test_delivery)<>3 then raise exception 'Missing assignments or deliveries'; end if;
 if exists(select 1 from app.assignments a join app.late_round_members m on m.participant_id=a.giver_id where not exists(select 1 from app.late_round_members n where n.participant_id=a.receiver_id and n.round_id=m.round_id)) then raise exception 'Late member assigned outside round'; end if;
 if exists(select 1 from app.assignments where giver_id=receiver_id) then raise exception 'Self draw'; end if;
 if not exists(select 1 from app.assignments where giver_id='00000000-0000-4000-8000-000000000011' and receiver_id='00000000-0000-4000-8000-000000000012')
 or not exists(select 1 from app.assignments where giver_id='00000000-0000-4000-8000-000000000012' and receiver_id='00000000-0000-4000-8000-000000000013')
 or not exists(select 1 from app.assignments where giver_id='00000000-0000-4000-8000-000000000013' and receiver_id='00000000-0000-4000-8000-000000000011')
 or (select drawn_at from app.exchanges where id='00000000-0000-4000-8000-000000000001') <> now()-interval '1 day'
 or not exists(select 1 from app.messages where body='Private original message') then raise exception 'Original draw changed'; end if;
 begin perform public.complete_late_round('org',v_round); raise exception 'Duplicate draw admitted'; exception when raise_exception then if sqlerrm <> 'This late draw is no longer pending.' then raise; end if; end;
 perform public.reset_draw('org');
 if exists(select 1 from app.late_rounds) or exists(select 1 from app.assignments) or exists(select 1 from app.messages) or (select count(*) from app.participants where exchange_id='00000000-0000-4000-8000-000000000001')<>6 then raise exception 'Reset did not retain roster and clear assignments'; end if;
 raise notice 'PASS: late invitations, confirmation gate, organizer authorization, separate draw, original assignments/messages preserved, one draw, reset';
end; $$;
rollback;
