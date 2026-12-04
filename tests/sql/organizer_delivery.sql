\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create table app.exchanges(id uuid primary key,drawn_at timestamptz,status text default 'drawn',draw_at timestamptz,draw_error text);
create table app.participants(id uuid primary key,exchange_id uuid,name text,token text,is_organizer boolean,contact_kind text,contact text,created_at timestamptz default now(),claim_code text);
create table app.deliveries(id uuid primary key default gen_random_uuid(),exchange_id uuid,participant_id uuid,kind text,channel text,to_contact text,status text,created_at timestamptz default now(),error text,updated_at timestamptz default now());
create table app.assignments(giver_id uuid primary key,receiver_id uuid,exchange_id uuid);
create table app.messages(giver_id uuid,body text);
create table app.late_rounds(exchange_id uuid);
create function app.organizer(p_token text) returns app.participants language plpgsql stable set search_path='' as $$
declare p app.participants; begin select * into p from app.participants where token=p_token and is_organizer; if not found then raise exception 'Only the organizer can do that.' using errcode='42501'; end if; return p; end; $$;
create function app.current_kind(uuid) returns text language sql stable as $$ select case when exists(select 1 from app.assignments where giver_id=$1) then 'match' when is_organizer then 'created' else 'joined' end from app.participants where id=$1 $$;
create function app.send_allowed(uuid) returns boolean language sql stable as $$ select count(*)<5 from app.deliveries where participant_id=$1 and created_at>now()-interval '1 hour' $$;
create function app.enqueue(uuid,text) returns boolean language plpgsql as $$ begin insert into app.deliveries(exchange_id,participant_id,kind,channel,to_contact,status) select exchange_id,id,$2,contact_kind,contact,'queued' from app.participants where id=$1; return found; end; $$;
create function app.me(p_token text) returns app.participants language plpgsql stable as $$
declare p app.participants; begin select * into p from app.participants where token=p_token; if not found then raise exception 'Invalid link' using errcode='42501'; end if; return p; end;
$$;
create function app.normalize_contact(text,text) returns text language sql immutable as $$ select nullif(btrim($2),'') $$;
\ir draw_reset_candidate.sql
\ir organizer_delivery_candidate.sql
insert into app.exchanges(id,drawn_at) values
 ('00000000-0000-4000-8000-000000000001',now()-interval '1 hour'),
 ('00000000-0000-4000-8000-000000000002',now()-interval '1 hour');
insert into app.participants(id,exchange_id,name,token,is_organizer,contact_kind,contact) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Organizer','org',true,'email','org@example.invalid'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','Failed','guest',false,'email','fail@example.invalid'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','Pending','pending',false,'email','pending@example.invalid'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001','SMS','sms',false,'sms','+15552014477'),
 ('00000000-0000-4000-8000-000000000015','00000000-0000-4000-8000-000000000001','Missing','missing',false,null,null),
 ('00000000-0000-4000-8000-000000000016','00000000-0000-4000-8000-000000000001','New draw','redraw',false,'email','redraw@example.invalid'),
 ('00000000-0000-4000-8000-000000000017','00000000-0000-4000-8000-000000000001','Changed contact','changed',false,'email','new@example.invalid'),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','Other','other',true,'email','other@example.invalid');
insert into app.assignments select id,id,exchange_id from app.participants;
insert into app.deliveries(exchange_id,participant_id,kind,channel,to_contact,status,created_at)
select exchange_id,id,'match',contact_kind,contact,case name when 'Organizer' then 'sent' when 'Pending' then 'sending' else 'failed' end,now()-interval '10 minutes' from app.participants where name in ('Organizer','Failed','Pending','SMS','Other');
insert into app.deliveries(exchange_id,participant_id,kind,channel,to_contact,status,created_at)
select exchange_id,id,'match',contact_kind,case name when 'Changed contact' then 'old@example.invalid' else contact end,'sent',case name when 'New draw' then now()-interval '2 hours' else now()-interval '10 minutes' end from app.participants where name in ('New draw','Changed contact');
insert into app.deliveries(exchange_id,participant_id,kind,channel,to_contact,status,created_at)
select exchange_id,id,'match',contact_kind,contact,'failed',now()-interval '1 minute' from app.participants where name='Organizer';
do $$ begin
 if has_function_privilege('anon','app.current_link_delivery(uuid)','execute') then raise exception 'Private helper exposed'; end if;
end $$;
set local role anon;
do $$ declare r jsonb; begin
 begin perform public.organizer_delivery_summary('guest'); raise exception 'Guest summary admitted'; exception when insufficient_privilege then null; end;
 begin perform public.retry_unsent_links('guest',array['email']); raise exception 'Guest retry admitted'; exception when insufficient_privilege then null; end;
 r:=public.organizer_delivery_summary('org');
 if jsonb_array_length(r)<>7 or (select count(*) from jsonb_array_elements(r) x where x->>'status'='not_sent')<>2 then raise exception 'Wrong scope or outdated delivery accepted'; end if;
 if exists(select 1 from jsonb_array_elements(r) x where x ? 'contact' or x ? 'to_contact' or x ? 'token') then raise exception 'Private contact exposed'; end if;
 begin perform public.retry_unsent_links('org',array['bad']); raise exception 'Invalid channel admitted'; exception when raise_exception then if sqlerrm<>'Choose an available delivery channel.' then raise; end if; end;
 r:=public.retry_unsent_links('org',array['email']);
 if r->>'queued'<>'3' or r->>'skipped'<>'2' then raise exception 'Wrong targeted retry: %',r; end if;
 r:=public.retry_unsent_links('org',array['email']);
 if r->>'queued'<>'0' then raise exception 'Duplicate retry queued'; end if;
 r:=public.resend_links('org','00000000-0000-4000-8000-000000000012');
 if r->>'queued'<>'0' or r->>'pending'<>'1' then raise exception 'Manual resend duplicated pending link'; end if;
 begin perform public.resend_links('org','00000000-0000-4000-8000-000000000021'); raise exception 'Cross-exchange resend admitted'; exception when sqlstate 'PT404' then null; end;
 if not exists(select 1 from jsonb_array_elements(public.organizer_delivery_summary('org')) x where x->>'id'='00000000-0000-4000-8000-000000000011' and x->>'status'='sent') then raise exception 'Failed resend hid accepted link'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from app.deliveries where status='queued')<>3 or exists(select 1 from app.deliveries where status='queued' and (channel<>'email' or to_contact in ('org@example.invalid','other@example.invalid','old@example.invalid'))) then raise exception 'Retry scope regression'; end if;
 raise notice 'PASS: organizer delivery summary, privacy, changed contacts and draws, channel scope, duplicate prevention';
end $$;
-- Combined lifecycle: finish in-flight work, reset, resend open links, redraw,
-- and verify that prior-draw history is not reused.
update app.deliveries set status='sent' where status='sending';
set local role anon;
select public.reset_draw_checked('org',now()-interval '1 hour',false);
do $$ declare r jsonb; begin
 r:=public.resend_links('org','00000000-0000-4000-8000-000000000011');
 if r->>'queued'<>'1' then raise exception 'Open exchange did not resend private link'; end if;
 r:=public.set_contact('guest',null,'email','guest-new@example.invalid');
 if r->>'queued'<>'true' then raise exception 'Contact change did not enqueue open private link'; end if;
 begin perform public.set_contact('org','00000000-0000-4000-8000-000000000012','email','wrong@example.invalid'); raise exception 'Organizer changed confirmed guest contact'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if exists(select 1 from app.deliveries where exchange_id='00000000-0000-4000-8000-000000000001' and kind='match' and status='queued') then raise exception 'Old queued match survived reset'; end if;
 if not exists(select 1 from app.deliveries where kind='created' and status='queued') then raise exception 'New private link missing'; end if;
 if not exists(select 1 from app.deliveries where kind='joined' and to_contact='guest-new@example.invalid' and status='queued') then raise exception 'New contact link has wrong kind'; end if;
 if not exists(select 1 from app.assignments where exchange_id='00000000-0000-4000-8000-000000000002') then raise exception 'Reset changed another exchange'; end if;
end $$;
update app.exchanges set status='drawn',drawn_at=now()+interval '1 second' where id='00000000-0000-4000-8000-000000000001';
insert into app.assignments select id,id,exchange_id from app.participants where exchange_id='00000000-0000-4000-8000-000000000001';
set local role anon;
do $$ begin
 if not exists(select 1 from jsonb_array_elements(public.organizer_delivery_summary('org')) x where x->>'id'='00000000-0000-4000-8000-000000000011' and x->>'status'='not_sent') then raise exception 'Redraw reused accepted delivery'; end if;
 raise notice 'PASS: reset, manual resend, redraw and current-link status work together';
end $$;
rollback;
