\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role;
create schema app;
create table app.exchanges(id uuid primary key, status text not null, exchange_date date, drawn_at timestamptz, draw_error text);
create table app.participants(
 id uuid primary key default gen_random_uuid(), exchange_id uuid not null references app.exchanges,
 name text not null, token_hash text not null unique, claim_code text unique, is_organizer boolean not null default false,
 takes_part boolean not null default true, created_at timestamptz not null default now(), contact text, photo text
);
create unique index unique_names on app.participants(exchange_id,lower(btrim(name)));
create table app.assignments(giver_id uuid primary key references app.participants,receiver_id uuid unique references app.participants,exchange_id uuid references app.exchanges);
create table app.exclusions(exchange_id uuid,a_id uuid,b_id uuid);
create function app.hash_token(text) returns text language sql immutable as $$ select $1 $$;
create function app.new_token() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.unique_code() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants;
begin
 select * into p from app.participants where token_hash=p_token and is_organizer;
 if not found then raise exception 'Only the organizer can do that.'; end if;
 return p;
end; $$;
create function app.require_open(p_exchange uuid) returns void language plpgsql stable as $$
begin if (select status from app.exchanges where id=p_exchange)<>'open' then raise exception 'Draw already closed'; end if; end; $$;
create function app.check_name_free(p_exchange uuid,p_name text) returns void language plpgsql stable as $$
begin
 if exists(select 1 from app.participants where exchange_id=p_exchange and lower(name)=lower(p_name)) then raise exception 'Duplicate name'; end if;
 if (select count(*) from app.participants where exchange_id=p_exchange)>=100 then raise exception 'Full'; end if;
end; $$;
create function app.enqueue(uuid,text) returns boolean language sql as $$ select false $$;
\ir repeat_exchange_candidate.sql
insert into app.exchanges(id,status,exchange_date) values
 ('00000000-0000-4000-8000-000000000001','drawn',current_date-365),
 ('00000000-0000-4000-8000-000000000002','open',current_date+10);
insert into app.participants(id,exchange_id,name,token_hash,claim_code,is_organizer,contact,photo) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Organizer','old-organizer',null,true,'private@example.com','old-photo'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','A','old-a',null,false,'a@example.com','old-photo'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','B','old-b',null,false,'b@example.com','old-photo'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001','C','old-c',null,false,'c@example.com','old-photo'),
 ('00000000-0000-4000-8000-000000000015','00000000-0000-4000-8000-000000000001','Pending','old-pending','unused',false,null,null),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','Organizer','new-organizer',null,true,null,null);
insert into app.assignments values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001');
do $$
begin
 if has_table_privilege('anon','app.repeat_blocked_pairs','select') or has_table_privilege('authenticated','app.repeat_blocked_pairs','select')
 or has_function_privilege('anon','app.draw_inputs_for(uuid)','execute') or has_function_privilege('authenticated','app.draw_inputs_for(uuid)','execute')
 then raise exception 'History exposure'; end if;
end; $$;
set local role anon;
do $$
declare ids uuid[] := array['00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000014']::uuid[];
begin
 begin
  perform public.repeat_exchange_people('new-organizer','old-a',ids,true);
  raise exception 'Unauthorized source accepted';
 exception when raise_exception then if sqlerrm <> 'Only the organizer can do that.' then raise; end if; end;
 begin
  perform public.repeat_exchange_people('new-organizer','old-organizer',array['00000000-0000-4000-8000-000000000015']::uuid[],true);
  raise exception 'Unconfirmed source accepted';
 exception when raise_exception then if sqlerrm <> 'Choose joined participants from the previous exchange.' then raise; end if; end;
 if public.repeat_exchange_people('new-organizer','old-organizer',ids,true) <> 3 then raise exception 'Wrong import count'; end if;
 if public.repeat_exchange_info('new-organizer') <> '{"imported":true,"avoid_previous":true}'::jsonb then raise exception 'Unexpected public rule metadata'; end if;
 begin
  perform public.repeat_exchange_people('new-organizer','old-organizer',ids,true);
  raise exception 'Duplicate import accepted';
 exception when raise_exception then if sqlerrm <> 'A previous exchange has already been imported.' then raise; end if; end;
end; $$;
reset role;
do $$
declare d uuid := '00000000-0000-4000-8000-000000000002';
 a uuid; b uuid; c uuid; o uuid := '00000000-0000-4000-8000-000000000021';
 original jsonb; reverse_draw jsonb;
begin
 select id into a from app.participants where exchange_id=d and name='A';
 select id into b from app.participants where exchange_id=d and name='B';
 select id into c from app.participants where exchange_id=d and name='C';
 if (select count(*) from app.participants where exchange_id=d)<>4
 or exists(select 1 from app.participants where exchange_id=d and not is_organizer and (contact is not null or photo is not null or claim_code is null or token_hash like 'old-%'))
 then raise exception 'Import copied private data or missed people'; end if;
 if jsonb_array_length(app.draw_inputs_for(d)->'prior_matches')<>4 then raise exception 'Incomplete historical snapshot'; end if;
 original := jsonb_build_array(jsonb_build_object('giver',o,'receiver',a),jsonb_build_object('giver',a,'receiver',b),jsonb_build_object('giver',b,'receiver',c),jsonb_build_object('giver',c,'receiver',o));
 reverse_draw := jsonb_build_array(jsonb_build_object('giver',a,'receiver',o),jsonb_build_object('giver',b,'receiver',a),jsonb_build_object('giver',c,'receiver',b),jsonb_build_object('giver',o,'receiver',c));
 begin
  perform app.save_pairs(d,original);
  raise exception 'Historical repeat accepted';
 exception when raise_exception then if sqlerrm not like 'The draw does not satisfy%' then raise; end if; end;
 perform public.set_repeat_avoidance('new-organizer',false);
 if jsonb_array_length(app.draw_inputs_for(d)->'prior_matches')<>0 then raise exception 'Toggle failed'; end if;
 perform public.set_repeat_avoidance('new-organizer',true);
 perform app.save_pairs(d,reverse_draw);
 if (select count(*) from app.assignments where exchange_id=d)<>4 then raise exception 'Valid reverse draw failed'; end if;
 begin
  perform public.set_repeat_avoidance('new-organizer',false);
  raise exception 'Post-draw toggle accepted';
 exception when raise_exception then if sqlerrm <> 'Draw already closed' then raise; end if; end;
 raise notice 'PASS: repeat roster authorization, fresh invites, private historical rules, directional validation and closed draw lock';
end; $$;
rollback;
