-- Saved groups: token owned groups anchored to the last exchange in the chain.
-- A group keeps its own bearer token, the same pattern as participants. Only
-- the hash is stored for lookup, and a sealed copy is kept so the group link
-- can be re-sent later, the same pattern as participants token_enc.
-- The organizer token of the last exchange unlocks the group. Starting a new
-- exchange moves last_exchange_id to the new exchange.
-- Fix 7 is included below: set_draw_schedule now rejects a draw on or after
-- the exchange date. No other existing function is changed.

-- ---------- tables ----------
create table app.saved_groups (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  token_enc bytea,
  owner_token_hash text not null,
  owner_email text check (owner_email is null or (char_length(owner_email) <= 200 and owner_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  budget text check (budget is null or char_length(budget) <= 40),
  theme text not null default 'giftbox'
    check (theme in ('giftbox', 'ornaments', 'snow', 'red', 'lights', 'knit')),
  occasion text not null default 'christmas'
    check (occasion in ('christmas', 'hanukkah', 'halloween', 'thanksgiving', 'newyear', 'other')),
  avoid_previous boolean not null default false,
  last_exchange_id uuid references app.exchanges(id) on delete set null,
  created_at timestamptz not null default now(),
  last_started_at timestamptz
);
alter table app.saved_groups enable row level security;
revoke all on app.saved_groups from public, anon, authenticated;
create index saved_groups_last_exchange_idx on app.saved_groups(last_exchange_id);
create index saved_groups_owner_email_idx on app.saved_groups(owner_email);

create table app.saved_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references app.saved_groups(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  contact_kind text check (contact_kind in ('email', 'sms')),
  contact text check (contact is null or char_length(contact) <= 200),
  source_participant_id uuid references app.participants(id) on delete set null,
  takes_part boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check ((contact_kind is null) = (contact is null))
);
alter table app.saved_group_members enable row level security;
revoke all on app.saved_group_members from public, anon, authenticated;
create index saved_group_members_group_idx on app.saved_group_members(group_id, sort_order, created_at);
create index saved_group_members_source_idx on app.saved_group_members(source_participant_id);
create unique index saved_group_members_unique_name on app.saved_group_members(group_id, lower(btrim(name)));

create table app.saved_group_exclusions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references app.saved_groups(id) on delete cascade,
  a_member_id uuid not null references app.saved_group_members(id) on delete cascade,
  b_member_id uuid not null references app.saved_group_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a_member_id <> b_member_id)
);
alter table app.saved_group_exclusions enable row level security;
revoke all on app.saved_group_exclusions from public, anon, authenticated;
create unique index saved_group_exclusions_unique_pair
  on app.saved_group_exclusions(group_id, least(a_member_id, b_member_id), greatest(a_member_id, b_member_id));

-- ---------- internal helper (not exposed) ----------
create function app.saved_group(p_group_token text) returns app.saved_groups
language plpgsql stable set search_path = '' as $$
declare r app.saved_groups;
begin
  select * into r from app.saved_groups where token_hash = app.hash_token(p_group_token);
  if not found then
    raise exception 'This group link doesn''t match a saved group. Check you copied the whole link.' using errcode = 'P0002';
  end if;
  return r;
end;
$$;
revoke all on function app.saved_group(text) from public, anon, authenticated;

-- ---------- create a group from the organizer's exchange ----------
create function public.create_saved_group(p_token text, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  e app.exchanges;
  v_token text := app.new_token();
  v_group uuid;
  v_name text;
  v_avoid boolean := false;
  m app.participants;
  v_order integer := 0;
begin
  select * into e from app.exchanges where id = me.exchange_id;
  v_name := coalesce(nullif(btrim(p_name), ''), e.name);
  if v_name is null or char_length(v_name) > 80 then
    raise exception 'Give your group a name up to 80 characters.' using errcode = '22023';
  end if;
  select avoid_previous into v_avoid from app.repeat_rules where exchange_id = me.exchange_id;
  insert into app.saved_groups(token_hash, token_enc, owner_token_hash, owner_email, name, budget, theme, occasion, avoid_previous, last_exchange_id)
  values (app.hash_token(v_token), app.seal(v_token), app.hash_token(p_token),
          coalesce(me.email, case when me.contact_kind = 'email' then me.contact end),
          v_name, e.budget, e.theme, e.occasion, coalesce(v_avoid, false), me.exchange_id)
  returning id into v_group;
  for m in select * from app.participants where exchange_id = me.exchange_id order by created_at, id loop
    insert into app.saved_group_members(group_id, name, contact_kind, contact, source_participant_id, takes_part, sort_order)
    values (v_group, btrim(m.name), m.contact_kind, m.contact, m.id, m.takes_part, v_order);
    v_order := v_order + 1;
  end loop;
  insert into app.saved_group_exclusions(group_id, a_member_id, b_member_id)
    select v_group, am.id, bm.id
    from app.exclusions x
    join app.saved_group_members am on am.group_id = v_group and am.source_participant_id = x.a_id
    join app.saved_group_members bm on bm.group_id = v_group and bm.source_participant_id = x.b_id;
  return jsonb_build_object('id', v_group, 'token', v_token);
end;
$$;

-- ---------- list the caller's groups ----------
-- The caller is the organizer of an exchange in the group chain. The chain is
-- walked forward through repeat_rules, so an older organizer link still finds
-- a group whose last exchange is newer. The group token is returned because
-- the organizer token of a chained exchange is what unlocks the group.
create function public.my_saved_groups(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_exchange uuid := me.exchange_id;
begin
  return (
    with recursive chain(id) as (
      select v_exchange
      union
      select rr.exchange_id from app.repeat_rules rr join chain c on rr.source_id = c.id
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', g.id, 'token', app.unseal(g.token_enc),
      'name', g.name, 'budget', g.budget, 'theme', g.theme, 'occasion', g.occasion,
      'avoid_previous', g.avoid_previous,
      'last_exchange_id', g.last_exchange_id,
      'last_exchange_name', e.name, 'last_exchange_status', e.status, 'last_exchange_date', e.exchange_date,
      'member_count', (select count(*) from app.saved_group_members m where m.group_id = g.id),
      'takes_part_count', (select count(*) from app.saved_group_members m where m.group_id = g.id and m.takes_part),
      'exclusion_count', (select count(*) from app.saved_group_exclusions x where x.group_id = g.id),
      'last_started_at', g.last_started_at, 'created_at', g.created_at
    ) order by g.created_at desc), '[]'::jsonb)
    from app.saved_groups g
    left join app.exchanges e on e.id = g.last_exchange_id
    where g.last_exchange_id in (select id from chain)
  );
end;
$$;

-- ---------- rename a group, change its budget, or toggle avoid previous ----------
-- A null argument leaves that field unchanged. Pass an empty budget to clear it.
create function public.update_saved_group(p_group_token text, p_name text, p_budget text, p_avoid_previous boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g app.saved_groups := app.saved_group(p_group_token);
begin
  if p_name is not null and char_length(btrim(p_name)) not between 1 and 80 then
    raise exception 'Give your group a name up to 80 characters.' using errcode = '22023';
  end if;
  if p_budget is not null and char_length(p_budget) > 40 then
    raise exception 'Keep the budget under 40 characters.' using errcode = '22023';
  end if;
  update app.saved_groups set
    name = case when p_name is null then name else btrim(p_name) end,
    budget = case when p_budget is null then budget else app.clean(p_budget) end,
    avoid_previous = coalesce(p_avoid_previous, avoid_previous)
  where id = g.id;
  select * into g from app.saved_groups where id = g.id;
  return jsonb_build_object('id', g.id, 'name', g.name, 'budget', g.budget, 'avoid_previous', g.avoid_previous);
end;
$$;

-- ---------- add or edit one roster member ----------
-- Pass p_member_id null to add a fresh member, with no source participant.
-- Pass p_excluded_member_ids null to leave that member's exclusions alone,
-- an empty array to clear them, or a list of other member ids to replace them.
-- Pass both contact arguments null to leave the contact alone on an edit.
create function public.set_saved_group_member(
  p_group_token text, p_member_id uuid, p_name text,
  p_contact_kind text, p_contact text, p_takes_part boolean, p_excluded_member_ids uuid[]
) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  g app.saved_groups := app.saved_group(p_group_token);
  v_id uuid := p_member_id;
  v_contact text;
  v_contact_provided boolean := (p_contact_kind is not null or p_contact is not null);
  v_other uuid;
begin
  if v_id is null then
    if p_name is null or char_length(btrim(p_name)) not between 1 and 60 then
      raise exception 'Give each member a name up to 60 characters.' using errcode = '22023';
    end if;
  elsif p_name is not null and char_length(btrim(p_name)) not between 1 and 60 then
    raise exception 'Give each member a name up to 60 characters.' using errcode = '22023';
  end if;
  if v_contact_provided then
    v_contact := app.normalize_contact(p_contact_kind, p_contact);
  end if;
  if v_id is null then
    if exists(select 1 from app.saved_group_members where group_id = g.id and lower(btrim(name)) = lower(btrim(p_name))) then
      raise exception 'Someone called % is already in this group. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
    end if;
    insert into app.saved_group_members(group_id, name, contact_kind, contact, source_participant_id, takes_part, sort_order)
    values (g.id, btrim(p_name),
            case when v_contact is not null then p_contact_kind end, v_contact, null, coalesce(p_takes_part, true),
            coalesce((select max(sort_order) from app.saved_group_members where group_id = g.id), -1) + 1)
    returning id into v_id;
  else
    if exists(select 1 from app.saved_group_members where group_id = g.id and id <> v_id and p_name is not null and lower(btrim(name)) = lower(btrim(p_name))) then
      raise exception 'Someone called % is already in this group. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
    end if;
    update app.saved_group_members set
      name = case when p_name is null then name else btrim(p_name) end,
      contact_kind = case when not v_contact_provided then contact_kind when v_contact is not null then p_contact_kind end,
      contact = case when not v_contact_provided then contact else v_contact end,
      takes_part = coalesce(p_takes_part, takes_part)
    where id = v_id and group_id = g.id;
    if not found then
      raise exception 'That member is no longer in this group.' using errcode = 'PT404';
    end if;
  end if;
  if p_excluded_member_ids is not null then
    delete from app.saved_group_exclusions
    where group_id = g.id and (a_member_id = v_id or b_member_id = v_id);
    foreach v_other in array p_excluded_member_ids loop
      if v_other = v_id then
        raise exception 'Pick two different people.' using errcode = '22023';
      end if;
      if not exists(select 1 from app.saved_group_members where group_id = g.id and id = v_other) then
        raise exception 'Both people need to be in this group.' using errcode = '22023';
      end if;
      insert into app.saved_group_exclusions(group_id, a_member_id, b_member_id)
      values (g.id, v_id, v_other) on conflict do nothing;
    end loop;
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Someone called % is already in this group. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
end;
$$;

-- ---------- remove one roster member ----------
-- Their group exclusions go with them. The organizer stays in the group.
create function public.remove_saved_group_member(p_group_token text, p_member_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  g app.saved_groups := app.saved_group(p_group_token);
  m app.saved_group_members;
begin
  select * into m from app.saved_group_members where id = p_member_id and group_id = g.id;
  if not found then
    raise exception 'That member is no longer in this group.' using errcode = 'PT404';
  end if;
  if m.source_participant_id is not null
    and exists(select 1 from app.participants where id = m.source_participant_id and is_organizer) then
    raise exception 'The organizer stays in the group. They can sit the draw out instead.' using errcode = '22023';
  end if;
  delete from app.saved_group_members where id = m.id;
end;
$$;

-- ---------- start the next exchange for a group, in one transaction ----------
-- Creates the exchange, the participants with fresh tokens and claim codes,
-- the copied exclusions remapped to the new participant ids, the blocked
-- pairs snapshot from the last exchange, and the repeat_rules row, then moves
-- last_exchange_id to the new exchange. A member who left is dropped from the
-- snapshot and from exclusions because they are not in the new participant map.
-- A fresh member has no source participant, so they have no prior pairing.
-- Only members taking part are created, apart from the organizer, who is
-- always created as the organizer even when sitting the draw out.
-- p_name null falls back to the group name. The year roll is done by the
-- client, the same way reuseExchangeDraft does it. p_budget null falls back
-- to the group budget, p_occasion and p_theme fall back to the group values.
create function public.start_group_exchange(
  p_group_token text, p_name text, p_exchange_date date, p_budget text, p_draw_at timestamptz,
  p_occasion text default 'christmas', p_theme text default 'giftbox', p_message text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  g app.saved_groups := app.saved_group(p_group_token);
  src app.exchanges;
  v_exchange uuid;
  v_token text := app.new_token();
  v_code text := app.unique_code();
  v_name text := coalesce(nullif(btrim(p_name), ''), g.name);
  v_budget text := case when p_budget is null then g.budget else app.clean(p_budget) end;
  v_occasion text := coalesce(app.clean(p_occasion), g.occasion);
  v_theme text := coalesce(app.clean(p_theme), g.theme);
  v_map jsonb := '{}'::jsonb;
  v_member_map jsonb := '{}'::jsonb;
  v_takes integer;
  org_member app.saved_group_members;
  org_part app.participants;
  m app.saved_group_members;
  v_new uuid;
  v_org_id uuid;
  v_count integer := 0;
begin
  if p_exchange_date is null or p_exchange_date <= current_date then
    raise exception 'Pick an exchange date in the future.' using errcode = '22023';
  end if;
  if p_draw_at is not null then
    if p_draw_at < now() + interval '1 minute' then
      raise exception 'Pick a draw time in the future.' using errcode = '22023';
    end if;
    if p_draw_at::date >= p_exchange_date then
      raise exception 'Schedule the draw before the exchange date.' using errcode = '22023';
    end if;
  end if;
  if char_length(v_name) not between 1 and 80 then
    raise exception 'Give your exchange a name up to 80 characters.' using errcode = '22023';
  end if;
  if v_occasion not in ('christmas', 'hanukkah', 'halloween', 'thanksgiving', 'newyear', 'other') then
    raise exception 'Choose a valid occasion.' using errcode = '22023';
  end if;
  if v_theme not in ('giftbox', 'ornaments', 'snow', 'red', 'lights', 'knit') then
    raise exception 'Choose a valid theme.' using errcode = '22023';
  end if;
  select * into g from app.saved_groups where id = g.id for update;
  if not found or g.last_exchange_id is null then
    raise exception 'This group has no previous exchange to start from.' using errcode = 'PT404';
  end if;
  select * into src from app.exchanges where id = g.last_exchange_id for update;
  if not found then
    raise exception 'This group has no previous exchange to start from.' using errcode = 'PT404';
  end if;
  -- An open last exchange means one of two things. If the group already
  -- started an exchange, that exchange is still open, so refuse a second one.
  -- If the group was only just created from an exchange that is still open,
  -- last_started_at is null, and the wait below is the right refusal.
  if src.status = 'open' and g.last_started_at is not null then
    raise exception 'This group already has an open exchange. Start again once it is finished.' using errcode = 'P0001';
  end if;
  if src.status <> 'drawn' or src.exchange_date is null or src.exchange_date >= current_date then
    raise exception 'Start a new exchange once the last exchange date has passed.' using errcode = 'P0001';
  end if;
  select count(*) into v_takes from app.saved_group_members where group_id = g.id and takes_part;
  if v_takes < 3 then
    raise exception 'Keep at least three people taking part, including the organizer.' using errcode = 'P0001';
  end if;
  select om.* into org_member
  from app.saved_group_members om
  join app.participants p on p.id = om.source_participant_id
  where om.group_id = g.id and p.is_organizer and p.exchange_id = g.last_exchange_id;
  if not found then
    raise exception 'The organizer is missing from this group roster.' using errcode = 'PT404';
  end if;
  insert into app.exchanges(name, budget, exchange_date, message, invite_code, occasion, theme, draw_at)
  values (v_name, v_budget, p_exchange_date, app.clean(p_message), v_code, v_occasion, v_theme, p_draw_at)
  returning id into v_exchange;
  select * into org_part from app.participants where id = org_member.source_participant_id;
  insert into app.participants(exchange_id, name, email, token_hash, token_enc, is_organizer, takes_part, contact_kind, contact)
  values (v_exchange, btrim(org_member.name), org_part.email, app.hash_token(v_token), app.seal(v_token),
          true, org_member.takes_part, org_part.contact_kind, org_part.contact)
  returning id into v_org_id;
  v_map := jsonb_build_object(org_member.source_participant_id::text, v_org_id::text);
  v_member_map := jsonb_build_object(org_member.id::text, v_org_id::text);
  for m in select * from app.saved_group_members
    where group_id = g.id and id <> org_member.id and takes_part
    order by sort_order, created_at, id loop
    perform app.check_name_free(v_exchange, m.name);
    insert into app.participants(exchange_id, name, token_hash, claim_code)
    values (v_exchange, btrim(m.name), app.hash_token(app.new_token()), app.unique_code())
    returning id into v_new;
    v_member_map := v_member_map || jsonb_build_object(m.id::text, v_new::text);
    if m.source_participant_id is not null then
      v_map := v_map || jsonb_build_object(m.source_participant_id::text, v_new::text);
    end if;
    v_count := v_count + 1;
  end loop;
  insert into app.exclusions(exchange_id, a_id, b_id)
    select v_exchange, (v_member_map->>x.a_member_id::text)::uuid, (v_member_map->>x.b_member_id::text)::uuid
    from app.saved_group_exclusions x
    where x.group_id = g.id and v_member_map ? x.a_member_id::text and v_member_map ? x.b_member_id::text
    on conflict do nothing;
  insert into app.repeat_rules(exchange_id, source_id, avoid_previous)
  values (v_exchange, g.last_exchange_id, g.avoid_previous);
  insert into app.repeat_blocked_pairs(exchange_id, giver_id, receiver_id)
    select v_exchange, (v_map->>a.giver_id::text)::uuid, (v_map->>a.receiver_id::text)::uuid
    from app.assignments a
    where a.exchange_id = g.last_exchange_id and v_map ? a.giver_id::text and v_map ? a.receiver_id::text;
  update app.saved_groups set last_exchange_id = v_exchange, last_started_at = now() where id = g.id;
  perform app.enqueue(v_org_id, 'created');
  return jsonb_build_object('token', v_token, 'invite_code', v_code, 'exchange_id', v_exchange, 'member_count', v_count + 1);
end;
$$;

-- ---------- Fix 7: a scheduled draw must fall before the exchange date ----------
-- The previous version only checked that the draw was at least 1 minute in
-- the future. A null exchange_date imposes no date check, and clearing the
-- schedule with a null draw time still works.
create or replace function public.set_draw_schedule(p_token text, p_draw_at timestamptz) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_exchange_date date;
begin
  perform app.require_open(me.exchange_id);
  if p_draw_at is not null and p_draw_at < now() + interval '1 minute' then
    raise exception 'Pick a draw time in the future.' using errcode = '22023';
  end if;
  if p_draw_at is not null then
    select exchange_date into v_exchange_date from app.exchanges where id = me.exchange_id;
    if v_exchange_date is not null and p_draw_at::date >= v_exchange_date then
      raise exception 'Schedule the draw before the exchange date.' using errcode = '22023';
    end if;
  end if;
  update app.exchanges set draw_at = p_draw_at, draw_error = null where id = me.exchange_id;
end;
$$;

-- ---------- grants ----------
revoke all on function app.saved_group(text) from public, anon, authenticated;
revoke all on function
  public.create_saved_group(text, text),
  public.my_saved_groups(text),
  public.update_saved_group(text, text, text, boolean),
  public.set_saved_group_member(text, uuid, text, text, text, boolean, uuid[]),
  public.remove_saved_group_member(text, uuid),
  public.start_group_exchange(text, text, date, text, timestamptz, text, text, text),
  public.set_draw_schedule(text, timestamptz)
from public, anon, authenticated;
grant execute on function
  public.create_saved_group(text, text),
  public.my_saved_groups(text),
  public.update_saved_group(text, text, text, boolean),
  public.set_saved_group_member(text, uuid, text, text, text, boolean, uuid[]),
  public.remove_saved_group_member(text, uuid),
  public.start_group_exchange(text, text, date, text, timestamptz, text, text, text)
to anon, authenticated;
grant execute on function public.set_draw_schedule(text, timestamptz) to anon, authenticated;
