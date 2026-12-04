-- Candidate for disposable testing before creating a live migration.
create table app.personal_wishlists (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 100)
);
alter table app.personal_wishlists enable row level security;
revoke all on app.personal_wishlists from public, anon, authenticated;

create function public.my_personal_wishlist() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_result jsonb;
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
    or not exists(select 1 from auth.users where id = v_owner and email_confirmed_at is not null)
  then raise exception 'Sign in with a verified account.'; end if;
  select jsonb_build_object('revision',revision,'items',items) into v_result
    from app.personal_wishlists where owner_id = v_owner;
  return coalesce(v_result, jsonb_build_object('revision',null,'items','[]'::jsonb));
end;
$$;

create function public.save_personal_wishlist(p_revision uuid, p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_item jsonb;
  v_result jsonb;
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
    or not exists(select 1 from auth.users where id = v_owner and email_confirmed_at is not null)
  then raise exception 'Sign in with a verified account.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid wishlist.'; end if;
  if jsonb_array_length(p_items) > 100 or pg_column_size(p_items) > 250000 then raise exception 'Your personal list supports up to 100 items.'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) <> 'object' or
      coalesce(v_item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or
      jsonb_typeof(v_item->'title') is distinct from 'string' or length(btrim(coalesce(v_item->>'title',''))) not between 1 and 120 or
      (v_item->>'url' is not null and (jsonb_typeof(v_item->'url') <> 'string' or length(v_item->>'url') > 500 or (v_item->>'url') !~* '^https?://[^[:space:][:cntrl:]]+$')) or
      (v_item->>'price' is not null and (jsonb_typeof(v_item->'price') <> 'string' or length(v_item->>'price') > 30)) or
      (v_item->>'notes' is not null and (jsonb_typeof(v_item->'notes') <> 'string' or length(v_item->>'notes') > 300)) or
      (v_item->>'image_url' is not null and (jsonb_typeof(v_item->'image_url') <> 'string' or length(v_item->>'image_url') > 800 or (v_item->>'image_url') !~ '^https://[^[:space:][:cntrl:]]+$')) or
      (v_item - array['id','title','url','price','notes','image_url']) <> '{}'::jsonb
    then raise exception 'Invalid wishlist item.'; end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(p_items) x group by lower(x->>'id') having count(*) > 1)
    or exists(select 1 from jsonb_array_elements(p_items) x group by case when x->>'url' is null then 'title:'||lower(btrim(x->>'title')) else 'url:'||(x->>'url') end having count(*) > 1)
  then raise exception 'Duplicate wishlist item.'; end if;
  if p_revision is null then
    insert into app.personal_wishlists as w(owner_id,items) values(v_owner,p_items)
      on conflict (owner_id) do nothing
      returning jsonb_build_object('revision',w.revision,'items',w.items) into v_result;
  else
    update app.personal_wishlists w set items = p_items, revision = gen_random_uuid()
      where owner_id = v_owner and revision = p_revision
      returning jsonb_build_object('revision',w.revision,'items',w.items) into v_result;
  end if;
  if v_result is null then raise exception 'Your wishlist changed on another device. Refresh and try again.'; end if;
  return v_result;
end;
$$;
revoke all on function public.my_personal_wishlist(), public.save_personal_wishlist(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.my_personal_wishlist(), public.save_personal_wishlist(uuid,jsonb) to authenticated;
