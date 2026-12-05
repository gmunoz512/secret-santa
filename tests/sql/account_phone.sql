\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,phone text,phone_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create table app.exchanges(id uuid primary key,name text);
create table app.participants(id uuid primary key,exchange_id uuid,name text,email text,contact_kind text,contact text,token_hash text,claim_code text,token_enc bytea,is_organizer boolean not null default true,created_at timestamptz default now());
create table app.account_hidden_exchanges(user_id uuid,exchange_id uuid,primary key(user_id,exchange_id));
create function app.hash_token(text) returns text language sql immutable as $$ select $1 $$;
create function app.new_token() returns text language sql volatile as $$ select gen_random_uuid()::text $$;
create function app.seal(text) returns bytea language sql immutable as $$ select convert_to($1,'UTF8') $$;
create function app.unseal(bytea) returns text language sql immutable as $$ select convert_from($1,'UTF8') $$;
create function public.create_exchange(p_name text,p_budget text,p_exchange_date date,p_message text,p_organizer_name text,p_organizer_email text,p_takes_part boolean,p_occasion text,p_theme text,p_contact_kind text,p_contact text) returns jsonb language plpgsql as $$
declare eid uuid:=gen_random_uuid(); tok text:=app.new_token();
begin
 insert into app.exchanges values(eid,p_name);
 insert into app.participants(id,exchange_id,name,contact_kind,contact,token_hash,token_enc) values(gen_random_uuid(),eid,p_organizer_name,p_contact_kind,p_contact,tok,app.seal(tok));
 return jsonb_build_object('token',tok,'invite_code','mock');
end $$;
\ir account_phone_candidate.sql
\ir organizer_ownership_candidate.sql
insert into auth.users values
 ('00000000-0000-4000-8000-000000000001','owner@example.invalid',now(),'15552014477',now()),
 ('00000000-0000-4000-8000-000000000002','other@example.invalid',now(),'15552014478',null);
insert into app.exchanges values ('00000000-0000-4000-8000-000000000011','Email group'),('00000000-0000-4000-8000-000000000012','Phone group'),('00000000-0000-4000-8000-000000000013','Unverified phone group');
insert into app.participants(id,exchange_id,name,email,contact_kind,contact,token_hash,token_enc) values
 (gen_random_uuid(),'00000000-0000-4000-8000-000000000011','Email organizer','owner@example.invalid','email','owner@example.invalid','email-token',app.seal('email-token')),
 (gen_random_uuid(),'00000000-0000-4000-8000-000000000012','Phone organizer',null,'sms','+15552014477','phone-token',app.seal('phone-token')),
 (gen_random_uuid(),'00000000-0000-4000-8000-000000000013','Unverified organizer',null,'sms','+15552014478','other-token',app.seal('other-token'));
do $$ begin
 if has_function_privilege('anon','public.my_exchanges()','execute') or has_function_privilege('authenticated','app.account_recovery_contacts()','execute') then raise exception 'Unexpected privileges'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"email":"owner@example.invalid"}',true);
do $$ begin
 if jsonb_array_length(public.my_exchanges())<>1 then raise exception 'Phone must never recover a legacy group'; end if;
 if public.set_account_exchange_hidden('phone-token',true) then raise exception 'Phone alone must not authorize hide'; end if;
 if not public.set_account_exchange_hidden('email-token',true) then raise exception 'Email group hide failed'; end if;
 if jsonb_array_length(public.my_exchanges())<>0 then raise exception 'Hidden group returned'; end if;
 if not public.set_account_exchange_hidden('email-token',false) then raise exception 'Restore failed'; end if;
 if public.set_account_exchange_hidden('other-token',true) then raise exception 'Cross-account hide accepted'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 perform set_config('request.jwt.claims','{"email":"other@example.invalid","phone":"15552014477","user_metadata":{"phone":"15552014477"}}',true);
 if public.my_exchanges()<>'[]'::jsonb then raise exception 'Unverified or forged phone admitted'; end if;
 perform set_config('request.jwt.claims','{"email":"owner@example.invalid"}',true);
 begin perform public.my_exchanges(); raise exception 'Stale email admitted'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 perform set_config('request.jwt.claims','{"email":"owner@example.invalid","is_anonymous":true}',true);
 begin perform public.my_exchanges(); raise exception 'Anonymous account admitted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update auth.users set phone_confirmed_at=null where id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"email":"owner@example.invalid"}',true);
do $$ begin
 if jsonb_array_length(public.my_exchanges())<>1 then raise exception 'Revoked phone still recovers membership'; end if;
 raise notice 'PASS: verified email recovery, hidden groups, account isolation; phone never grants membership';
end $$;
reset role;
-- Owner creates with an unrelated delivery contact and no verified phone.
set local role authenticated;
do $$ declare result jsonb; tok text; begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 perform set_config('request.jwt.claims','{"email":"owner@example.invalid"}',true);
 result:=public.create_account_exchange('Account group',null,null,null,'Organizer',null,true,'christmas','giftbox','sms','+15552014478');
 tok:=result->>'token';
 if not exists(select 1 from jsonb_array_elements(public.my_exchanges()) x where x->>'token'=tok) then raise exception 'Account-created exchange missing'; end if;
 if not public.set_account_exchange_hidden(tok,true) or exists(select 1 from jsonb_array_elements(public.my_exchanges()) x where x->>'token'=tok) then raise exception 'Owner hide failed'; end if;
 perform public.set_account_exchange_hidden(tok,false);
 if not public.attach_organizer_exchange('phone-token') then raise exception 'Existing organizer recovery failed'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 perform set_config('request.jwt.claims','{"email":"other@example.invalid"}',true);
 if exists(select 1 from jsonb_array_elements(public.my_exchanges()) x where x->>'token'=tok) then raise exception 'Delivery address obtained ownership'; end if;
 begin perform public.attach_organizer_exchange(tok); raise exception 'Account transfer accepted'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"email":"other@example.invalid","is_anonymous":true}',true);
 begin perform public.create_account_exchange('Invalid',null,null,null,'Organizer',null,true,'christmas','giftbox','sms','+15552014477'); raise exception 'Unverified creator accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update app.participants set contact_kind='email',contact='other@example.invalid' where organizer_account_id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"email":"owner@example.invalid"}',true);
do $$ begin
 if jsonb_array_length(public.my_exchanges())<>3 then raise exception 'Changed delivery contact lost account membership'; end if;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 perform set_config('request.jwt.claims','{"email":"other@example.invalid"}',true);
 if public.my_exchanges()<>'[]'::jsonb then raise exception 'Changed contact obtained ownership'; end if;
 raise notice 'PASS: account-bound organizer creation and recovery independent of delivery contact';
end $$;
rollback;
