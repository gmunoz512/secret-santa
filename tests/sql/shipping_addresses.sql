\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create schema cron;
create schema extensions;
create extension pgcrypto with schema extensions;
create table cron.jobs(name text primary key,schedule text,command text);
create function cron.schedule(text,text,text) returns bigint language sql as $$ insert into cron.jobs values($1,$2,$3) returning 1::bigint $$;
create table app.exchanges(id uuid primary key,status text not null,drawn_at timestamptz);
create table app.participants(id uuid primary key,exchange_id uuid not null references app.exchanges,token_hash text not null unique,is_organizer boolean not null default false);
create table app.assignments(giver_id uuid primary key references app.participants on delete cascade,receiver_id uuid unique references app.participants on delete cascade,exchange_id uuid not null references app.exchanges);
create function app.me(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants; begin select * into p from app.participants where token_hash=p_token; if not found then raise exception 'Invalid link'; end if; return p; end; $$;
-- Test actual pgcrypto roundtrip with disposable, synthetic key; no live Vault access.
create function app.seal(text) returns bytea language sql volatile set search_path = '' as $$ select extensions.pgp_sym_encrypt($1,'synthetic-test-encryption-key') $$;
create function app.unseal(bytea) returns text language sql stable set search_path = '' as $$ select extensions.pgp_sym_decrypt($1,'synthetic-test-encryption-key') $$;
\ir shipping_addresses_candidate.sql
insert into app.exchanges values
 ('00000000-0000-4000-8000-000000000001','drawn','2026-12-01T12:00:00Z'),
 ('00000000-0000-4000-8000-000000000002','open',null);
insert into app.participants values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','a',false),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','b',false),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','org',true),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','other',true);
insert into app.assignments values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001');
do $$
begin
 if has_table_privilege('anon','app.shipping_addresses','select') or has_table_privilege('authenticated','app.shipping_addresses','select')
 or has_function_privilege('anon','app.shipping_address_for(uuid)','execute') or has_function_privilege('authenticated','app.shipping_address_for(uuid)','execute')
 then raise exception 'Private address access regression'; end if;
end; $$;
set local role anon;
do $$
declare d timestamptz := '2026-12-01T12:00:00Z'; address text := 'Synthetic Recipient'||chr(10)||'PO Box 123'||chr(10)||'Test City, ZZ 00000'; result jsonb;
begin
 if public.my_recipient_shipping_address('a',d) is not null then raise exception 'Default opt-out violated'; end if;
 result:=public.set_my_shipping_address('b',d,address);
 if result->>'address' is distinct from address then raise exception 'Address roundtrip failed'; end if;
 if public.my_shipping_address('b',d)->>'address' is distinct from address then raise exception 'Recipient cannot read own data'; end if;
 if public.my_recipient_shipping_address('a',d)->>'address' is distinct from address then raise exception 'Assigned Santa cannot read'; end if;
 if public.my_recipient_shipping_address('org',d) is not null or public.my_recipient_shipping_address('b',d) is not null then raise exception 'Unauthorized address disclosure'; end if;
 begin perform public.my_recipient_shipping_address('other',d); raise exception 'Unassigned person read address'; exception when raise_exception then if sqlerrm not like 'Your match has changed%' then raise; end if; end;
 begin perform public.set_my_shipping_address('b',d-interval '1 day',address); raise exception 'Stale draw address accepted'; exception when raise_exception then if sqlerrm not like 'Your match has changed%' then raise; end if; end;
 begin perform public.set_my_shipping_address('b',d,repeat(chr(10),10)); raise exception 'Blank address accepted'; exception when raise_exception then if sqlerrm not like 'Enter a mailing address%' then raise; end if; end;
 begin perform public.set_my_shipping_address('b',d,repeat('x',501)); raise exception 'Overlength address accepted'; exception when raise_exception then if sqlerrm not like 'Enter a mailing address%' then raise; end if; end;
 perform public.set_my_shipping_address('b',d,null);
 if public.my_recipient_shipping_address('a',d) is not null then raise exception 'Revocation failed'; end if;
 perform public.set_my_shipping_address('b',d,address);
end; $$;
reset role;
do $$
declare d timestamptz := '2026-12-01T12:00:00Z';
begin
 if exists(select 1 from app.shipping_addresses where position(convert_to('Synthetic Recipient','UTF8') in address_enc)>0) then raise exception 'Plaintext address at rest'; end if;
 if (select expires_at from app.shipping_addresses)<>now()+interval '30 days' then raise exception 'Wrong expiration'; end if;
 update app.shipping_addresses set expires_at=now()-interval '1 second';
 if public.my_recipient_shipping_address('a',d) is not null or public.my_shipping_address('b',d) is not null then raise exception 'Expired address exposed'; end if;
 if not exists(select 1 from cron.jobs where name='santaclaude-purge-shipping' and schedule='17 3 * * *') then raise exception 'Missing cleanup schedule'; end if;
 execute (select command from cron.jobs where name='santaclaude-purge-shipping');
 if exists(select 1 from app.shipping_addresses) then raise exception 'Expired ciphertext retained after cleanup'; end if;
 perform public.set_my_shipping_address('b',d,'Synthetic PO Box 123');
 delete from app.assignments where exchange_id='00000000-0000-4000-8000-000000000001';
 if exists(select 1 from app.shipping_addresses) then raise exception 'Reset did not revoke stored address'; end if;
 raise notice 'PASS: opt-in, encrypted address roundtrip, assignment isolation, stale draw, validation, revocation, expiry, scheduled cleanup and cascade';
end; $$;
rollback;
