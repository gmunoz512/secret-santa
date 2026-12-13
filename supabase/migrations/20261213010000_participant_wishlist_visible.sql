-- Everyone in an exchange can view every participant's exchange wishlist.
-- Token-checked: the caller must be a participant of the same exchange as the
-- target. Personal (private) wishlists are never read here, and no assignment
-- or purchase-mark data is returned.
create function public.get_participant_wishlist(p_token text, p_participant_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me app.participants := app.me(p_token);
  target app.participants;
begin
  select * into target
  from app.participants
  where id = p_participant_id and exchange_id = me.exchange_id;
  if not found then
    raise exception 'That person is not in your exchange.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'id', target.id,
    'name', target.name,
    'photo', target.photo,
    'wishlist', app.wishlist(target.id)
  );
end;
$$;

revoke all on function public.get_participant_wishlist(text, uuid) from public;
grant execute on function public.get_participant_wishlist(text, uuid) to anon, authenticated;
