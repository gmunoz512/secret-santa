-- Every member (not just the organizer) gets the exchange's public invite_code so any share/invite
-- button can share /join/<code> instead of anyone's private /p/<token> link.
-- Only this one field changes; organizer-only data (claim codes, contacts, deliveries, exclusions,
-- draw errors) stays gated on me.is_organizer. CREATE OR REPLACE keeps the existing grants.
CREATE OR REPLACE FUNCTION public.get_my_view(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me app.participants;
  e app.exchanges;
  v_receiver app.participants;
  v_santa uuid;
begin
  select * into me from app.participants where token_hash = app.hash_token(p_token);
  if not found then
    return null;
  end if;
  -- People who joined before links could be re-sent: keep an encrypted copy now.
  if me.token_enc is null and me.claim_code is null then
    update app.participants set token_enc = app.seal(p_token) where id = me.id;
  end if;
  select * into e from app.exchanges where id = me.exchange_id;
  select p.* into v_receiver from app.assignments a join app.participants p on p.id = a.receiver_id where a.giver_id = me.id;
  select giver_id into v_santa from app.assignments where receiver_id = me.id;
  return jsonb_build_object(
    'exchange', jsonb_build_object(
      'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date, 'message', e.message,
      'status', e.status, 'drawn_at', e.drawn_at, 'occasion', e.occasion, 'theme', e.theme,
      'draw_at', e.draw_at,
      'draw_error', case when me.is_organizer then e.draw_error end,
      -- The group invite (/join/<code>) is meant to be shared, so every member gets it. It is not a private link.
      'invite_code', e.invite_code,
      'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1)
    ),
    'me', jsonb_build_object('id', me.id, 'name', me.name, 'photo', me.photo, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part,
                             'contact_kind', me.contact_kind, 'contact', me.contact),
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'photo', p.photo, 'is_organizer', p.is_organizer, 'takes_part', p.takes_part,
        'wish_count', (select count(*) from app.wish_items w where w.participant_id = p.id),
        'pending', p.claim_code is not null,
        'claim_code', case when me.is_organizer then p.claim_code end,
        'contact_kind', case when me.is_organizer or p.id = me.id then p.contact_kind end,
        'contact', case when me.is_organizer or p.id = me.id then p.contact end,
        'delivery', case when me.is_organizer then (
          select jsonb_build_object('kind', d.kind, 'channel', d.channel, 'status', d.status, 'error', d.error, 'at', d.updated_at)
          from app.deliveries d where d.participant_id = p.id order by d.created_at desc limit 1) end
      ) order by p.created_at), '[]'::jsonb) from app.participants p where p.exchange_id = e.id),
    'my_wishlist', app.wishlist(me.id),
    'exclusions', case when me.is_organizer then (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'a_id', x.a_id, 'b_id', x.b_id) order by x.created_at), '[]'::jsonb) from app.exclusions x where x.exchange_id = e.id) end,
    'giftee', case when v_receiver.id is not null then jsonb_build_object(
        'name', v_receiver.name, 'photo', v_receiver.photo, 'wishlist', app.wishlist(v_receiver.id), 'thread', app.thread(me.id, 'giver')) end,
    'santa', case when v_santa is not null then jsonb_build_object('thread', app.thread(v_santa, 'receiver')) end
  );
end;
$function$;
