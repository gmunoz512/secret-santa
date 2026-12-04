-- Candidate: verified-account private household wishlists. A household profile
-- is a planner record, never an exchange membership or another user's account.
create table app.family_profiles (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check(char_length(btrim(name)) between 1 and 60),
  revision uuid not null default gen_random_uuid(),
  items jsonb not null default '[]'::jsonb check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=30)
);
alter table app.family_profiles enable row level security;
revoke all on app.family_profiles from public,anon,authenticated;
create unique index family_profiles_owner_name on app.family_profiles(owner_id,lower(btrim(name)));

create function app.family_owner() returns uuid
language plpgsql stable set search_path = '' as $$
declare v_owner uuid := auth.uid();
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
    or not exists(select 1 from auth.users where id=v_owner and email_confirmed_at is not null)
    then raise exception 'Sign in with a verified account.'; end if;
  return v_owner;
end;
$$;
revoke all on function app.family_owner() from public,anon,authenticated;

create function app.family_validate_items(p_items jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare v_item jsonb;
begin
  if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invalid family wishlist.'; end if;
  if jsonb_array_length(p_items)>30 or pg_column_size(p_items)>75000 then raise exception 'Each family wishlist supports up to 30 items.'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item)<>'object' then raise exception 'Invalid family wishlist item.'; end if;
    if coalesce(v_item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_item->'title') is distinct from 'string' or char_length(btrim(coalesce(v_item->>'title',''))) not between 1 and 120
      or (v_item->>'url' is not null and (jsonb_typeof(v_item->'url')<>'string' or char_length(v_item->>'url')>500 or (v_item->>'url') !~* '^https?://[^[:space:][:cntrl:]]+$'))
      or (v_item->>'price' is not null and (jsonb_typeof(v_item->'price')<>'string' or char_length(v_item->>'price')>30))
      or (v_item->>'notes' is not null and (jsonb_typeof(v_item->'notes')<>'string' or char_length(v_item->>'notes')>300))
      or (v_item->>'image_url' is not null and (jsonb_typeof(v_item->'image_url')<>'string' or char_length(v_item->>'image_url')>800 or (v_item->>'image_url') !~ '^https://[^[:space:][:cntrl:]]+$'))
      or (v_item - array['id','title','url','price','notes','image_url']) <> '{}'::jsonb
      then raise exception 'Invalid family wishlist item.'; end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(p_items) x group by lower(x->>'id') having count(*)>1)
    or exists(select 1 from jsonb_array_elements(p_items) x group by case when x->>'url' is null then 'title:'||lower(btrim(x->>'title')) else 'url:'||(x->>'url') end having count(*)>1)
    then raise exception 'Duplicate family wishlist item.'; end if;
end;
$$;
revoke all on function app.family_validate_items(jsonb) from public,anon,authenticated;

create function public.my_family_profiles() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'revision',revision,'items',items) order by lower(name),id),'[]'::jsonb)
    from app.family_profiles where owner_id=v_owner);
end;
$$;

create function public.save_family_profile(p_id uuid,p_revision uuid,p_name text,p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner(); v_result jsonb;
begin
  if p_id is null or p_name is null or char_length(btrim(p_name)) not between 1 and 60 or p_name ~ '[[:cntrl:]]'
    then raise exception 'Enter a family profile name up to 60 characters.'; end if;
  perform app.family_validate_items(p_items);
  -- Serialize per-account creation to enforce the count even across devices.
  perform 1 from auth.users where id=v_owner for update;
  if p_revision is null then
    if (select count(*) from app.family_profiles where owner_id=v_owner)>=12 then raise exception 'You can create up to 12 family profiles.'; end if;
    insert into app.family_profiles as f(id,owner_id,name,items)
      values(p_id,v_owner,btrim(p_name),p_items)
      on conflict do nothing returning jsonb_build_object('id',f.id,'name',f.name,'revision',f.revision,'items',f.items) into v_result;
  else
    update app.family_profiles f set name=btrim(p_name),items=p_items,revision=gen_random_uuid()
      where f.id=p_id and f.owner_id=v_owner and f.revision=p_revision
      returning jsonb_build_object('id',f.id,'name',f.name,'revision',f.revision,'items',f.items) into v_result;
  end if;
  if v_result is null then raise exception 'Profile changed or could not be saved. Refresh your family profiles.'; end if;
  return v_result;
exception when unique_violation then
  raise exception 'A profile with that name already exists.';
end;
$$;

create function public.delete_family_profile(p_id uuid,p_revision uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner();
begin
  delete from app.family_profiles where id=p_id and owner_id=v_owner and revision=p_revision;
  if not found then raise exception 'Profile changed or could not be removed. Refresh your family profiles.'; end if;
end;
$$;

revoke all on function public.my_family_profiles(),public.save_family_profile(uuid,uuid,text,jsonb),public.delete_family_profile(uuid,uuid) from public,anon,authenticated;
grant execute on function public.my_family_profiles(),public.save_family_profile(uuid,uuid,text,jsonb),public.delete_family_profile(uuid,uuid) to authenticated;
