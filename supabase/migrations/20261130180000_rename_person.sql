-- Rename a participant. The organizer can rename anyone in their exchange;
-- everyone else can rename only themselves. Allowed before and after the draw:
-- personal links, restrictions, assignments and messages all point at the
-- participant's id, so only the display name changes.
create function public.rename_person(p_token text, p_id uuid, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  target app.participants;
  v_name text := btrim(coalesce(p_name, ''));
begin
  select * into target from app.participants where id = coalesce(p_id, me.id);
  if not found or target.exchange_id <> me.exchange_id then
    raise exception 'That person isn''t in this exchange any more.' using errcode = 'PT404';
  end if;
  if target.id <> me.id and not me.is_organizer then
    raise exception 'Only the organizer can do that.' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 60 then
    raise exception 'Names need 1 to 60 characters.' using errcode = '22023';
  end if;
  if exists (
    select 1 from app.participants
    where exchange_id = me.exchange_id and id <> target.id and lower(btrim(name)) = lower(v_name)
  ) then
    raise exception 'Someone called % is already in. Add a last initial so people can tell you apart.', v_name using errcode = '23505';
  end if;
  update app.participants set name = v_name where id = target.id;
  return jsonb_build_object('id', target.id, 'name', v_name);
end;
$$;

revoke all on function public.rename_person(text, uuid, text) from public, anon, authenticated;
grant execute on function public.rename_person(text, uuid, text) to anon, authenticated;
