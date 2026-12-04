\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create schema auth;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
\ir family_profiles_candidate.sql
insert into auth.users values
 ('00000000-0000-4000-8000-000000000001',now()),('00000000-0000-4000-8000-000000000002',now()),('00000000-0000-4000-8000-000000000003',null);
do $$
begin
 if has_table_privilege('authenticated','app.family_profiles','select,insert,update,delete')
 or has_function_privilege('anon','public.my_family_profiles()','execute')
 or has_function_privilege('anon','public.save_family_profile(uuid,uuid,text,jsonb)','execute')
 or not has_function_privilege('authenticated','public.delete_family_profile(uuid,uuid)','execute') then raise exception 'Family privilege regression'; end if;
end; $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$
declare id_a uuid := '00000000-0000-4000-8000-000000000011'; id_b uuid := '00000000-0000-4000-8000-000000000012'; a jsonb; b jsonb; next_a jsonb;
 item jsonb := '[{"id":"00000000-0000-4000-8000-000000000111","title":"Gift idea","url":"https://example.invalid/item","price":"$10","notes":null,"image_url":null}]';
begin
 if public.my_family_profiles()<>'[]'::jsonb then raise exception 'Nonempty new account'; end if;
 a:=public.save_family_profile(id_a,null,'  Alex  ',item);
 b:=public.save_family_profile(id_b,null,'Jamie','[]');
 if a->>'name'<>'Alex' or a->'items'<>item or jsonb_array_length(public.my_family_profiles())<>2 then raise exception 'Create failed'; end if;
 next_a:=public.save_family_profile(id_a,(a->>'revision')::uuid,'Alex updated',item);
 if next_a->>'revision'=a->>'revision' then raise exception 'Revision not rotated'; end if;
 begin perform public.save_family_profile(id_a,(a->>'revision')::uuid,'Stale','[]'); raise exception 'Stale write accepted'; exception when raise_exception then if sqlerrm not like 'Profile changed%' then raise; end if; end;
 begin perform public.delete_family_profile(id_a,(a->>'revision')::uuid); raise exception 'Stale delete accepted'; exception when raise_exception then if sqlerrm not like 'Profile changed%' then raise; end if; end;
 begin perform public.save_family_profile(gen_random_uuid(),null,'jamie','[]'); raise exception 'Duplicate name accepted'; exception when raise_exception then if sqlerrm not like 'Profile changed%' then raise; end if; end;
 begin perform public.save_family_profile(id_b,(b->>'revision')::uuid,'Jamie','[{"title":"Unsafe","id":"00000000-0000-4000-8000-000000000112","url":"javascript:alert(1)"}]'); raise exception 'Unsafe link accepted'; exception when raise_exception then if sqlerrm <> 'Invalid family wishlist item.' then raise; end if; end;
 begin perform public.save_family_profile(id_b,(b->>'revision')::uuid,'Jamie',jsonb_build_array(1)); raise exception 'Scalar accepted'; exception when raise_exception then if sqlerrm <> 'Invalid family wishlist item.' then raise; end if; end;
 begin perform public.save_family_profile(id_b,(b->>'revision')::uuid,'Jamie',jsonb_build_array(item->0,item->0)); raise exception 'Duplicate item accepted'; exception when raise_exception then if sqlerrm <> 'Duplicate family wishlist item.' then raise; end if; end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 if public.my_family_profiles()<>'[]'::jsonb then raise exception 'Cross-account read'; end if;
 begin perform public.save_family_profile(id_a,(next_a->>'revision')::uuid,'Stolen','[]'); raise exception 'Cross-account write'; exception when raise_exception then if sqlerrm not like 'Profile changed%' then raise; end if; end;
 begin perform public.delete_family_profile(id_a,(next_a->>'revision')::uuid); raise exception 'Cross-account delete'; exception when raise_exception then if sqlerrm not like 'Profile changed%' then raise; end if; end;
 perform public.save_family_profile(gen_random_uuid(),null,'Jamie','[]');
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
 begin perform public.my_family_profiles(); raise exception 'Unverified account admitted'; exception when raise_exception then if sqlerrm <> 'Sign in with a verified account.' then raise; end if; end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 perform set_config('request.jwt.claims','{"is_anonymous":true}',true);
 begin perform public.my_family_profiles(); raise exception 'Anonymous account admitted'; exception when raise_exception then if sqlerrm <> 'Sign in with a verified account.' then raise; end if; end;
 perform set_config('request.jwt.claims','{}',true);
 if (public.my_family_profiles()->0->'items')<>item then raise exception 'Original private list changed'; end if;
 perform public.delete_family_profile(id_b,(b->>'revision')::uuid);
 for i in 1..11 loop perform public.save_family_profile(gen_random_uuid(),null,'Profile '||i,'[]'); end loop;
 if jsonb_array_length(public.my_family_profiles())<>12 then raise exception 'Profile cap setup failed'; end if;
 begin perform public.save_family_profile(gen_random_uuid(),null,'Overflow','[]'); raise exception 'Profile cap exceeded'; exception when raise_exception then if sqlerrm <> 'You can create up to 12 family profiles.' then raise; end if; end;
end; $$;
reset role;
delete from auth.users where id='00000000-0000-4000-8000-000000000001';
do $$
begin
 if (select count(*) from app.family_profiles)<>1 then raise exception 'Owner deletion failed'; end if;
 raise notice 'PASS: verified family profiles, private ownership, safe items, revisions, count cap, owner deletion';
end; $$;
rollback;
