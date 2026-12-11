-- One share option for everyone: the group invite plus the sharer's own short referral id,
-- /join/<invite_code>?r=<ref>. The ref is NOT the private token, is not secret and grants no access:
-- opening it just shows the normal join page. Opens and joins are logged per sharer so the
-- organizer (and admin) can see who sent the invite.

alter table app.participants
  add column if not exists ref_code text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
create unique index if not exists participants_ref_code_key on app.participants (ref_code);

create table if not exists app.invite_events (
  id bigint generated always as identity primary key,
  exchange_id uuid not null references app.exchanges (id) on delete cascade,
  sharer_id uuid not null references app.participants (id) on delete cascade,
  kind text not null check (kind in ('open', 'join')),
  visitor text not null check (visitor ~ '^[a-z0-9]{8,40}$'),
  joined_participant_id uuid references app.participants (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (sharer_id, kind, visitor)
);
create unique index if not exists invite_events_one_join_per_person on app.invite_events (joined_participant_id) where joined_participant_id is not null;
create index if not exists invite_events_exchange_idx on app.invite_events (exchange_id, sharer_id);
alter table app.invite_events enable row level security;
revoke all on app.invite_events from public, anon, authenticated;

-- Called by the public join page. Never errors for a bad code/ref (it just records nothing).
create or replace function public.record_invite_event(p_code text, p_ref text, p_kind text, p_visitor text, p_token text default null)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  e app.exchanges;
  s app.participants;
  j app.participants;
  v text := lower(btrim(coalesce(p_visitor, '')));
begin
  if p_kind not in ('open', 'join') or v !~ '^[a-z0-9]{8,40}$' then return false; end if;
  select * into e from app.exchanges where invite_code = lower(btrim(coalesce(p_code, '')));
  if not found then return false; end if;
  select * into s from app.participants where exchange_id = e.id and ref_code = lower(btrim(coalesce(p_ref, '')));
  if not found then return false; end if;
  -- cap flooding per sharer
  if (select count(*) from app.invite_events where sharer_id = s.id) >= 2000 then return false; end if;
  if p_kind = 'open' then
    insert into app.invite_events (exchange_id, sharer_id, kind, visitor) values (e.id, s.id, 'open', v) on conflict do nothing;
    return true;
  end if;
  -- a join must come with the new member's own token, created in the last 15 minutes in this exchange
  select * into j from app.participants
   where token_hash = app.hash_token(coalesce(p_token, '')) and exchange_id = e.id and id <> s.id and created_at > now() - interval '15 minutes';
  if not found then return false; end if;
  insert into app.invite_events (exchange_id, sharer_id, kind, visitor, joined_participant_id) values (e.id, s.id, 'join', v, j.id) on conflict do nothing;
  return true;
end $$;
revoke all on function public.record_invite_event(text, text, text, text, text) from public;
grant execute on function public.record_invite_event(text, text, text, text, text) to anon, authenticated;

-- Organizer only: who sent how many invites.
create or replace function public.invite_stats(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'opens', x.opens, 'joins', x.joins) order by x.joins desc, x.opens desc, p.name), '[]'::jsonb)
    from (select sharer_id, count(*) filter (where kind = 'open') opens, count(*) filter (where kind = 'join') joins
            from app.invite_events where exchange_id = me.exchange_id group by sharer_id) x
    join app.participants p on p.id = x.sharer_id);
end $$;
revoke all on function public.invite_stats(text) from public;
grant execute on function public.invite_stats(text) to anon, authenticated;

-- Admin only: every sharer across exchanges.
create or replace function public.admin_invite_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'Not allowed.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('exchange', e.name, 'sharer', p.name, 'opens', x.opens, 'joins', x.joins, 'last_at', x.last_at) order by x.last_at desc), '[]'::jsonb)
    from (select sharer_id, exchange_id, count(*) filter (where kind = 'open') opens, count(*) filter (where kind = 'join') joins, max(created_at) last_at
            from app.invite_events group by sharer_id, exchange_id) x
    join app.participants p on p.id = x.sharer_id join app.exchanges e on e.id = x.exchange_id);
end $$;
revoke all on function public.admin_invite_stats() from public, anon, authenticated;
grant execute on function public.admin_invite_stats() to authenticated;

-- Each member's own view now carries their own referral id (me.ref); the invite code is already visible to every member.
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
    'me', jsonb_build_object('id', me.id, 'ref', me.ref_code, 'name', me.name, 'photo', me.photo, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part,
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
