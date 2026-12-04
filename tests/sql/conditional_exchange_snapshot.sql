\set ON_ERROR_STOP on
-- Disposable PostgreSQL database only; no production tokens or user data.
begin;
create role anon;
create role authenticated;
create schema app;
create table app.test_views (token text primary key, view jsonb not null);
-- Stub the established authorization RPC, not the new snapshot wrapper.
create function public.get_my_view(p_token text) returns jsonb
language sql security definer set search_path = '' as $$
  select v.view from app.test_views v where v.token = p_token;
$$;
revoke all on function public.get_my_view(text) from public;
grant execute on function public.get_my_view(text) to anon, authenticated;
\ir ../../supabase/migrations/20261204043944_conditional_exchange_snapshot.sql
insert into app.test_views
select token, jsonb_build_object(
  'exchange', jsonb_build_object('name','Synthetic exchange'),
  'me', jsonb_build_object('id','member'),
  'participants', (select jsonb_agg(jsonb_build_object('id',n,'photo',repeat('x',24576))) from generate_series(1,14) n),
  'my_wishlist', '[]'::jsonb, 'giftee', jsonb_build_object('thread','[]'::jsonb))
from (values ('synthetic-a'),('synthetic-b')) t(token);
do $$
declare
  first jsonb;
  second jsonb;
  changed jsonb;
  original_revision text;
  full_bytes integer;
  unchanged_bytes integer;
begin
  first := public.get_my_view_snapshot('synthetic-a',null);
  if first->>'kind' <> 'full' or first->'view' <> public.get_my_view('synthetic-a') then
    raise exception 'First snapshot does not match legacy RPC';
  end if;
  original_revision := first->>'revision';
  second := public.get_my_view_snapshot('synthetic-a',original_revision);
  if second->>'kind' <> 'unchanged' or second ? 'view' then
    raise exception 'Unchanged snapshot contains full data';
  end if;
  full_bytes := octet_length(first::text);
  unchanged_bytes := octet_length(second::text);
  if unchanged_bytes >= 128 or full_bytes <= 300000 then
    raise exception 'Unexpected synthetic payload sizes';
  end if;
  raise notice 'Synthetic uncompressed JSON bytes: full %, unchanged %', full_bytes, unchanged_bytes;
  if public.get_my_view_snapshot('synthetic-b',original_revision)->>'kind' <> 'full' then
    raise exception 'Validator not scoped to token';
  end if;
  if public.get_my_view_snapshot('invalid-token',original_revision)->>'kind' <> 'missing' then
    raise exception 'Invalid token accepted';
  end if;
  update app.test_views set view=jsonb_set(view,'{participants,0,photo}','"new-photo"') where token='synthetic-a';
  changed := public.get_my_view_snapshot('synthetic-a',original_revision);
  if changed->>'kind' <> 'full' or changed->>'revision'=original_revision then raise exception 'Photo change not detected'; end if;
  original_revision := changed->>'revision';
  update app.test_views set view=jsonb_set(view,'{my_wishlist}','[{"title":"new wish"}]') where token='synthetic-a';
  changed := public.get_my_view_snapshot('synthetic-a',original_revision);
  if changed->>'kind' <> 'full' then raise exception 'Wishlist change not detected'; end if;
  original_revision := changed->>'revision';
  update app.test_views set view=jsonb_set(view,'{giftee,thread}','[{"body":"new message"}]') where token='synthetic-a';
  changed := public.get_my_view_snapshot('synthetic-a',original_revision);
  if changed->>'kind' <> 'full' then raise exception 'Message change not detected'; end if;
  delete from app.test_views where token='synthetic-a';
  if public.get_my_view_snapshot('synthetic-a',changed->>'revision')->>'kind' <> 'missing' then raise exception 'Revocation ignored'; end if;
end;
$$;
set local role anon;
do $$
begin
  if public.get_my_view_snapshot('synthetic-b',null)->>'kind' <> 'full' then raise exception 'Guest read broken'; end if;
  if public.get_my_view_snapshot('synthetic-a',null)->>'kind' <> 'missing' then raise exception 'Revoked guest read accepted'; end if;
  if has_schema_privilege(current_user,'app','usage') then raise exception 'Private table exposed'; end if;
end;
$$;
reset role;
set local role authenticated;
do $$
begin
  if public.get_my_view_snapshot('synthetic-b',null)->>'kind' <> 'full' then raise exception 'Account read broken'; end if;
end;
$$;
reset role;
rollback;
