-- Unknown invite codes and private links return null (HTTP 200) instead of an error,
-- so a mistyped link shows the friendly not-found page without console errors.

create or replace function public.get_invite(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    return null; -- unknown invite: the page shows its own not-found state
  end if;
  return jsonb_build_object(
    'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date,
    'message', e.message, 'status', e.status,
    'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1),
    'people', (select coalesce(jsonb_agg(name order by created_at), '[]'::jsonb)
               from app.participants where exchange_id = e.id and takes_part)
  );
end;
$$;

create or replace function public.get_my_view(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants;
  e app.exchanges;
  v_receiver app.participants;
  v_santa uuid;
begin
  select * into me from app.participants where token_hash = app.hash_token(p_token);
  if not found then
    return null; -- unknown link: the page shows its own not-found state
  end if;
  select * into e from app.exchanges where id = me.exchange_id;
  select p.* into v_receiver from app.assignments a join app.participants p on p.id = a.receiver_id where a.giver_id = me.id;
  select giver_id into v_santa from app.assignments where receiver_id = me.id;
  return jsonb_build_object(
    'exchange', jsonb_build_object(
      'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date, 'message', e.message,
      'status', e.status, 'drawn_at', e.drawn_at,
      'invite_code', case when me.is_organizer then e.invite_code end,
      'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1)
    ),
    'me', jsonb_build_object('id', me.id, 'name', me.name, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part),
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'is_organizer', p.is_organizer, 'takes_part', p.takes_part,
        'wish_count', (select count(*) from app.wish_items w where w.participant_id = p.id)
      ) order by p.created_at), '[]'::jsonb) from app.participants p where p.exchange_id = e.id),
    'my_wishlist', app.wishlist(me.id),
    'exclusions', case when me.is_organizer then (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'a_id', x.a_id, 'b_id', x.b_id) order by x.created_at), '[]'::jsonb) from app.exclusions x where x.exchange_id = e.id) end,
    'giftee', case when v_receiver.id is not null then jsonb_build_object(
        'name', v_receiver.name, 'wishlist', app.wishlist(v_receiver.id), 'thread', app.thread(me.id, 'giver')) end,
    'santa', case when v_santa is not null then jsonb_build_object('thread', app.thread(v_santa, 'receiver')) end
  );
end;
$$;
