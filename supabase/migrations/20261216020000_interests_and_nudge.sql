-- Help Your Santa: interests visible to everyone in the exchange, plus an
-- organizer nudge for people with no wishlist and no interests.
alter table app.participants
  add column interests text[] not null default '{}',
  add column into_lately text,
  add column please_avoid text,
  add column shirt_size text,
  add column shoe_size text;

alter table app.deliveries drop constraint deliveries_kind_check;
alter table app.deliveries add constraint deliveries_kind_check
  check (kind in ('created','joined','invite','match','lost_link','rsvp_reminder','wishlist_reminder','message','nudge'));

create function app.interests_json(p app.participants) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'interests', coalesce(to_jsonb(p.interests), '[]'::jsonb),
    'into_lately', p.into_lately,
    'please_avoid', p.please_avoid,
    'shirt_size', p.shirt_size,
    'shoe_size', p.shoe_size
  );
$$;
revoke all on function app.interests_json(app.participants) from public, anon, authenticated;

create function public.set_my_interests(
  p_token text, p_interests text[], p_into_lately text,
  p_please_avoid text, p_shirt_size text, p_shoe_size text
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_interests text[];
begin
  select coalesce(array_agg(distinct left(btrim(x), 40)), '{}')
    into v_interests
    from unnest(coalesce(p_interests, '{}')) x
   where btrim(x) <> '';
  if coalesce(array_length(v_interests, 1), 0) > 16 then
    raise exception 'Pick up to 16 interests.' using errcode = '22023';
  end if;
  update app.participants set
    interests = v_interests,
    into_lately = nullif(left(btrim(coalesce(p_into_lately, '')), 280), ''),
    please_avoid = nullif(left(btrim(coalesce(p_please_avoid, '')), 200), ''),
    shirt_size = nullif(left(btrim(coalesce(p_shirt_size, '')), 12), ''),
    shoe_size = nullif(left(btrim(coalesce(p_shoe_size, '')), 12), '')
  where id = me.id
  returning * into me;
  return app.interests_json(me);
end;
$$;
revoke all on function public.set_my_interests(text, text[], text, text, text, text) from public;
grant execute on function public.set_my_interests(text, text[], text, text, text, text) to anon, authenticated;

-- Organizer nudge: email people with no wishlist and no interests.
-- p_participant_id null nudges everyone empty. Max one per person per day.
create function public.organizer_nudge(p_token text, p_participant_id uuid default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_queued int;
begin
  insert into app.deliveries (participant_id, exchange_id, kind, channel, to_contact)
  select p.id, p.exchange_id, 'nudge', 'email', p.contact
    from app.participants p
   where p.exchange_id = me.exchange_id
     and p.id <> me.id
     and p.takes_part
     and (p_participant_id is null or p.id = p_participant_id)
     and p.contact_kind = 'email'
     and p.contact is not null
     and p.claim_code is null
     and p.contact !~* '@(example\.(com|org|net)|[^@]+\.(test|invalid))$'
     and coalesce(array_length(p.interests, 1), 0) = 0
     and coalesce(btrim(p.into_lately), '') = ''
     and not exists (select 1 from app.wish_items w where w.participant_id = p.id)
     and app.send_allowed(p.id)
     and not exists (
       select 1 from app.deliveries d
        where d.participant_id = p.id and d.kind = 'nudge'
          and d.created_at > now() - interval '1 day'
     );
  get diagnostics v_queued = row_count;
  return jsonb_build_object('queued', v_queued);
end;
$$;
revoke all on function public.organizer_nudge(text, uuid) from public;
grant execute on function public.organizer_nudge(text, uuid) to anon, authenticated;

create or replace function public.get_participant_wishlist(p_token text, p_participant_id uuid)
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
  ) || app.interests_json(target);
end;
$$;

-- get_my_view: same as 20261211180000, plus interests everywhere and
-- organizer-only last-nudged time per participant.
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
      'invite_code', e.invite_code,
      'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1)
    ),
    'me', jsonb_build_object('id', me.id, 'ref', me.ref_code, 'name', me.name, 'photo', me.photo, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part,
                             'contact_kind', me.contact_kind, 'contact', me.contact) || app.interests_json(me),
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'photo', p.photo, 'is_organizer', p.is_organizer, 'takes_part', p.takes_part,
        'wish_count', (select count(*) from app.wish_items w where w.participant_id = p.id),
        'pending', p.claim_code is not null,
        'claim_code', case when me.is_organizer then p.claim_code end,
        'contact_kind', case when me.is_organizer or p.id = me.id then p.contact_kind end,
        'contact', case when me.is_organizer or p.id = me.id then p.contact end,
        'nudged_at', case when me.is_organizer then (
          select max(d.created_at) from app.deliveries d
           where d.participant_id = p.id and d.kind = 'nudge') end,
        'delivery', case when me.is_organizer then (
          select jsonb_build_object('kind', d.kind, 'channel', d.channel, 'status', d.status, 'error', d.error, 'at', d.updated_at)
          from app.deliveries d where d.participant_id = p.id order by d.created_at desc limit 1) end
      ) || app.interests_json(p) order by p.created_at), '[]'::jsonb) from app.participants p where p.exchange_id = e.id),
    'my_wishlist', app.wishlist(me.id),
    'exclusions', case when me.is_organizer then (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'a_id', x.a_id, 'b_id', x.b_id) order by x.created_at), '[]'::jsonb) from app.exclusions x where x.exchange_id = e.id) end,
    'giftee', case when v_receiver.id is not null then jsonb_build_object(
        'name', v_receiver.name, 'photo', v_receiver.photo, 'wishlist', app.wishlist(v_receiver.id), 'thread', app.thread(me.id, 'giver')) || app.interests_json(v_receiver) end,
    'santa', case when v_santa is not null then jsonb_build_object('thread', app.thread(v_santa, 'receiver')) end
  );
end;
$function$;
