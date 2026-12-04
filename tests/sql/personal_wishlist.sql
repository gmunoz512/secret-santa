\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create schema auth;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
\ir personal_wishlist_candidate.sql
insert into auth.users values ('00000000-0000-4000-8000-000000000001', now()),('00000000-0000-4000-8000-000000000002',now()),('00000000-0000-4000-8000-000000000003',null);
do $$
begin
  if has_function_privilege('anon','public.my_personal_wishlist()','execute')
    or has_function_privilege('anon','public.save_personal_wishlist(uuid,jsonb)','execute')
    or not has_function_privilege('authenticated','public.my_personal_wishlist()','execute')
    or has_table_privilege('authenticated','app.personal_wishlists','select,insert,update,delete')
    then raise exception 'Personal wishlist privilege regression'; end if;
end;
$$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$
declare
  a jsonb;
  b jsonb;
  item jsonb := '[{"id":"00000000-0000-4000-8000-000000000011","title":"Gift","url":"https://example.com/gift","price":"$10","notes":null,"image_url":null}]';
begin
  if public.my_personal_wishlist()->'items' <> '[]'::jsonb then raise exception 'Expected empty list'; end if;
  a := public.save_personal_wishlist(null,item);
  if a->'items' <> item or a->>'revision' is null then raise exception 'Initial save failed'; end if;
  b := public.save_personal_wishlist((a->>'revision')::uuid, '[]');
  if b->>'revision' = a->>'revision' then raise exception 'Revision unchanged'; end if;
  begin
    perform public.save_personal_wishlist((a->>'revision')::uuid,item);
    raise exception 'Stale write accepted';
  exception when raise_exception then
    if sqlerrm not like 'Your wishlist changed%' then raise; end if;
  end;
  perform public.save_personal_wishlist((b->>'revision')::uuid,item);
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
  if public.my_personal_wishlist()->'items' <> '[]'::jsonb then raise exception 'Cross-account disclosure'; end if;
  begin
    perform public.save_personal_wishlist((a->>'revision')::uuid,'[]');
    raise exception 'Cross-account update accepted';
  exception when raise_exception then
    if sqlerrm not like 'Your wishlist changed%' then raise; end if;
  end;
  begin
    perform public.save_personal_wishlist(null,jsonb_build_array(jsonb_build_object('id','00000000-0000-4000-8000-000000000012','title','Bad','url','javascript:alert(1)')));
    raise exception 'Unsafe item accepted';
  exception when raise_exception then
    if sqlerrm <> 'Invalid wishlist item.' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
  begin
    perform public.my_personal_wishlist();
    raise exception 'Unverified user accepted';
  exception when raise_exception then
    if sqlerrm <> 'Sign in with a verified account.' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
  if public.my_personal_wishlist()->'items' <> item then raise exception 'Owner list modified'; end if;
  perform set_config('request.jwt.claims','{"is_anonymous":true}',true);
  begin
    perform public.my_personal_wishlist();
    raise exception 'Anonymous account accepted';
  exception when raise_exception then
    if sqlerrm <> 'Sign in with a verified account.' then raise; end if;
  end;
  raise notice 'PASS: private account lists, stale revisions, input checks, verification and isolation';
end;
$$;
rollback;
