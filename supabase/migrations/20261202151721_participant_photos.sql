-- Compact JPEG portraits stay inside the private participant table.
alter table app.participants add column photo text;
alter table app.participants add constraint participant_photo_format check (
  photo is null or (length(photo) <= 24576 and photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$')
);
create or replace function public.set_participant_photo(p_token text, p_id uuid, p_photo text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  target app.participants;
  image_bytes bytea;
begin
  select * into target from app.participants where id = p_id and exchange_id = me.exchange_id;
  if not found then raise exception 'That person is not in this exchange.' using errcode = 'PT404'; end if;
  if target.id <> me.id and not me.is_organizer then
    raise exception 'Only the organizer can change another person''s photo.' using errcode = '42501';
  end if;
  if p_photo is not null then
    if length(p_photo) > 24576 or p_photo !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$' then
      raise exception 'Choose a smaller JPEG photo.' using errcode = '22023';
    end if;
    image_bytes := decode(substring(p_photo from 24), 'base64');
    if length(image_bytes) < 4 or substring(image_bytes from 1 for 3) <> decode('ffd8ff','hex') or substring(image_bytes from length(image_bytes)-1) <> decode('ffd9','hex') then
      raise exception 'Invalid JPEG photo.' using errcode = '22023';
    end if;
  end if;
  update app.participants set photo = p_photo where id = target.id and exchange_id = me.exchange_id;
end;
$$;
revoke all on function public.set_participant_photo(text, uuid, text) from public, anon, authenticated;
grant execute on function public.set_participant_photo(text, uuid, text) to anon, authenticated;

create or replace function public.get_my_view(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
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
      'invite_code', case when me.is_organizer then e.invite_code end,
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
$$;
