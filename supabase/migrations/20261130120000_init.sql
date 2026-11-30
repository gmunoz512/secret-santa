-- Twine (Secret Santa) schema.
-- Security model: every table lives in the private `app` schema, which is NOT
-- exposed through the Data API. RLS is enabled with no policies as defense in
-- depth. The browser can only call the RPC functions in `public` below; each
-- one resolves the caller from their secret link token and returns only what
-- that person is allowed to see. See CONTRACT.md "Data access rules".

create extension if not exists pgcrypto with schema extensions;

create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

create table app.exchanges (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  budget text check (budget is null or char_length(budget) <= 40),
  exchange_date date,
  message text check (message is null or char_length(message) <= 600),
  invite_code text not null unique,
  status text not null default 'open' check (status in ('open', 'drawn')),
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table app.participants (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  email text check (email is null or (char_length(email) <= 200 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  token_hash text not null unique,
  is_organizer boolean not null default false,
  takes_part boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index participants_unique_name on app.participants (exchange_id, lower(btrim(name)));
create index participants_exchange on app.participants (exchange_id);

create table app.exclusions (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  a_id uuid not null references app.participants(id) on delete cascade,
  b_id uuid not null references app.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a_id <> b_id)
);
create unique index exclusions_unique_pair on app.exclusions (exchange_id, least(a_id, b_id), greatest(a_id, b_id));

create table app.assignments (
  giver_id uuid primary key references app.participants(id) on delete cascade,
  receiver_id uuid not null unique references app.participants(id) on delete cascade,
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  check (giver_id <> receiver_id)
);
create index assignments_exchange on app.assignments (exchange_id);

create table app.wish_items (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references app.participants(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  url text check (url is null or (char_length(url) <= 500 and url ~* '^https?://')),
  price text check (price is null or char_length(price) <= 30),
  notes text check (notes is null or char_length(notes) <= 300),
  created_at timestamptz not null default now()
);
create index wish_items_participant on app.wish_items (participant_id);

-- One anonymous thread per assignment, keyed by the giver.
create table app.messages (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references app.participants(id) on delete cascade,
  sender text not null check (sender in ('giver', 'receiver')),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_giver on app.messages (giver_id, created_at);

alter table app.exchanges enable row level security;
alter table app.participants enable row level security;
alter table app.exclusions enable row level security;
alter table app.assignments enable row level security;
alter table app.wish_items enable row level security;
alter table app.messages enable row level security;
revoke all on all tables in schema app from public, anon, authenticated;

-- ---------- internal helpers (not exposed) ----------

create function app.hash_token(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

create function app.new_token() returns text
language sql volatile set search_path = '' as $$
  select translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
$$;

create function app.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  bytes bytea := extensions.gen_random_bytes(8);
  result text := '';
begin
  for i in 0..7 loop
    result := result || substr(alphabet, (get_byte(bytes, i) % 31) + 1, 1);
  end loop;
  return result;
end;
$$;

create function app.clean(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(btrim(p), '');
$$;

create function app.me(p_token text) returns app.participants
language plpgsql stable set search_path = '' as $$
declare r app.participants;
begin
  select * into r from app.participants where token_hash = app.hash_token(p_token);
  if not found then
    raise exception 'This link doesn''t match anyone. Check you copied the whole link.' using errcode = 'P0002';
  end if;
  return r;
end;
$$;

create function app.organizer(p_token text) returns app.participants
language plpgsql stable set search_path = '' as $$
declare r app.participants := app.me(p_token);
begin
  if not r.is_organizer then
    raise exception 'Only the organizer can do that.' using errcode = '42501';
  end if;
  return r;
end;
$$;

create function app.require_open(p_exchange_id uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if (select status from app.exchanges where id = p_exchange_id) <> 'open' then
    raise exception 'Names have already been drawn. Reset the draw first.' using errcode = 'P0001';
  end if;
end;
$$;

create function app.wishlist(p_participant uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', w.id, 'title', w.title, 'url', w.url, 'price', w.price, 'notes', w.notes
  ) order by w.created_at), '[]'::jsonb)
  from app.wish_items w where w.participant_id = p_participant;
$$;

create function app.thread(p_giver uuid, p_me_as text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'mine', m.sender = p_me_as, 'body', m.body, 'created_at', m.created_at
  ) order by m.created_at), '[]'::jsonb)
  from app.messages m where m.giver_id = p_giver;
$$;

-- ---------- public API (called from the browser) ----------

create function public.create_exchange(
  p_name text, p_budget text, p_exchange_date date, p_message text,
  p_organizer_name text, p_organizer_email text, p_takes_part boolean
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_exchange uuid;
  v_token text := app.new_token();
  v_code text;
begin
  loop
    v_code := app.new_code();
    exit when not exists (select 1 from app.exchanges where invite_code = v_code);
  end loop;
  insert into app.exchanges (name, budget, exchange_date, message, invite_code)
  values (btrim(p_name), app.clean(p_budget), p_exchange_date, app.clean(p_message), v_code)
  returning id into v_exchange;
  insert into app.participants (exchange_id, name, email, token_hash, is_organizer, takes_part)
  values (v_exchange, btrim(p_organizer_name), lower(app.clean(p_organizer_email)), app.hash_token(v_token), true, coalesce(p_takes_part, true));
  return jsonb_build_object('token', v_token, 'invite_code', v_code);
end;
$$;

create function public.get_invite(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    raise exception 'This invite link isn''t valid. Ask the organizer to send it again.' using errcode = 'P0002';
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

create function public.join_exchange(p_code text, p_name text, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  e app.exchanges;
  v_token text := app.new_token();
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    raise exception 'This invite link isn''t valid. Ask the organizer to send it again.' using errcode = 'P0002';
  end if;
  if e.status <> 'open' then
    raise exception 'Names for this exchange have already been drawn, so it''s closed to new people. Ask the organizer to reset the draw.' using errcode = 'P0001';
  end if;
  if (select count(*) from app.participants where exchange_id = e.id) >= 100 then
    raise exception 'This exchange is full (100 people).' using errcode = 'P0001';
  end if;
  if exists (select 1 from app.participants where exchange_id = e.id and lower(btrim(name)) = lower(btrim(p_name))) then
    raise exception 'Someone called % has already joined. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
  end if;
  insert into app.participants (exchange_id, name, email, token_hash)
  values (e.id, btrim(p_name), lower(app.clean(p_email)), app.hash_token(v_token));
  return jsonb_build_object('token', v_token);
end;
$$;

create function public.get_my_view(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  e app.exchanges;
  v_receiver app.participants;
  v_santa uuid;
begin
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

create function public.save_wish_item(p_token text, p_id uuid, p_title text, p_url text, p_price text, p_notes text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_url text := app.clean(p_url);
  v_id uuid;
begin
  if v_url is not null and v_url !~* '^https?://' then
    v_url := 'https://' || v_url;
  end if;
  if p_id is null then
    if (select count(*) from app.wish_items where participant_id = me.id) >= 30 then
      raise exception 'Wishlists can hold up to 30 items.' using errcode = 'P0001';
    end if;
    insert into app.wish_items (participant_id, title, url, price, notes)
    values (me.id, btrim(p_title), v_url, app.clean(p_price), app.clean(p_notes))
    returning id into v_id;
  else
    update app.wish_items set title = btrim(p_title), url = v_url, price = app.clean(p_price), notes = app.clean(p_notes)
    where id = p_id and participant_id = me.id
    returning id into v_id;
    if v_id is null then
      raise exception 'That wishlist item no longer exists.' using errcode = 'P0002';
    end if;
  end if;
  return jsonb_build_object('id', v_id);
end;
$$;

create function public.delete_wish_item(p_token text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.me(p_token);
begin
  delete from app.wish_items where id = p_id and participant_id = me.id;
end;
$$;

create function public.send_message(p_token text, p_to text, p_body text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_giver uuid;
  v_sender text;
begin
  if p_to = 'giftee' then
    select giver_id into v_giver from app.assignments where giver_id = me.id;
    v_sender := 'giver';
  elsif p_to = 'santa' then
    select giver_id into v_giver from app.assignments where receiver_id = me.id;
    v_sender := 'receiver';
  else
    raise exception 'Unknown recipient.' using errcode = '22023';
  end if;
  if v_giver is null then
    raise exception 'Messages open once names are drawn.' using errcode = 'P0001';
  end if;
  if (select count(*) from app.messages where giver_id = v_giver and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Slow down a little, then try again.' using errcode = 'P0001';
  end if;
  insert into app.messages (giver_id, sender, body) values (v_giver, v_sender, btrim(p_body));
end;
$$;

create function public.update_exchange(p_token text, p_name text, p_budget text, p_exchange_date date, p_message text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  update app.exchanges set name = btrim(p_name), budget = app.clean(p_budget), exchange_date = p_exchange_date, message = app.clean(p_message)
  where id = me.exchange_id;
end;
$$;

create function public.add_exclusion(p_token text, p_a uuid, p_b uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  if p_a = p_b then
    raise exception 'Pick two different people.' using errcode = '22023';
  end if;
  if (select count(*) from app.participants where id in (p_a, p_b) and exchange_id = me.exchange_id) <> 2 then
    raise exception 'Both people need to be in this exchange.' using errcode = '22023';
  end if;
  insert into app.exclusions (exchange_id, a_id, b_id) values (me.exchange_id, p_a, p_b)
  on conflict do nothing;
end;
$$;

create function public.remove_exclusion(p_token text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  delete from app.exclusions where id = p_id and exchange_id = me.exchange_id;
end;
$$;

create function public.remove_participant(p_token text, p_participant uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  if p_participant = me.id then
    raise exception 'You can''t remove yourself. You can sit the draw out instead.' using errcode = '22023';
  end if;
  delete from app.participants where id = p_participant and exchange_id = me.exchange_id;
end;
$$;

create function public.set_takes_part(p_token text, p_takes_part boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  update app.participants set takes_part = p_takes_part where id = me.id;
end;
$$;

create function public.reset_draw(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  delete from app.messages m using app.participants p where m.giver_id = p.id and p.exchange_id = me.exchange_id;
  delete from app.assignments where exchange_id = me.exchange_id;
  update app.exchanges set status = 'open', drawn_at = null where id = me.exchange_id;
end;
$$;

-- ---------- draw (service role only; called by the `draw` edge function) ----------

create function public.draw_inputs(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  return jsonb_build_object(
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at), '[]'::jsonb)
               from app.participants where exchange_id = me.exchange_id and takes_part),
    'exclusions', (select coalesce(jsonb_agg(jsonb_build_array(a_id, b_id)), '[]'::jsonb)
                   from app.exclusions where exchange_id = me.exchange_id)
  );
end;
$$;

create function public.save_draw(p_token text, p_pairs jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_people uuid[];
  v_givers uuid[];
  v_receivers uuid[];
begin
  -- lock the exchange row so two draws can't race
  perform 1 from app.exchanges where id = me.exchange_id for update;
  perform app.require_open(me.exchange_id);

  select coalesce(array_agg(id), '{}') into v_people
    from app.participants where exchange_id = me.exchange_id and takes_part;
  select coalesce(array_agg((x->>'giver')::uuid), '{}'), coalesce(array_agg((x->>'receiver')::uuid), '{}')
    into v_givers, v_receivers
    from jsonb_array_elements(p_pairs) x;

  if cardinality(v_people) < 3
     or cardinality(v_givers) <> cardinality(v_people)
     or (select count(distinct g) from unnest(v_givers) g) <> cardinality(v_people)
     or (select count(distinct r) from unnest(v_receivers) r) <> cardinality(v_people)
     or not (v_givers <@ v_people and v_receivers <@ v_people)
     or exists (select 1 from unnest(v_givers, v_receivers) as t(g, r) where g = r)
     or exists (select 1 from unnest(v_givers, v_receivers) as t(g, r)
                join app.exclusions e on e.exchange_id = me.exchange_id
                 and ((e.a_id = t.g and e.b_id = t.r) or (e.b_id = t.g and e.a_id = t.r)))
  then
    raise exception 'The draw result failed validation.' using errcode = 'P0001';
  end if;

  insert into app.assignments (giver_id, receiver_id, exchange_id)
  select g, r, me.exchange_id from unnest(v_givers, v_receivers) as t(g, r);
  update app.exchanges set status = 'drawn', drawn_at = now() where id = me.exchange_id;
end;
$$;

-- ---------- grants ----------
revoke all on all functions in schema app from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.create_exchange(text, text, date, text, text, text, boolean),
  public.get_invite(text),
  public.join_exchange(text, text, text),
  public.get_my_view(text),
  public.save_wish_item(text, uuid, text, text, text, text),
  public.delete_wish_item(text, uuid),
  public.send_message(text, text, text),
  public.update_exchange(text, text, text, date, text),
  public.add_exclusion(text, uuid, uuid),
  public.remove_exclusion(text, uuid),
  public.remove_participant(text, uuid),
  public.set_takes_part(text, boolean),
  public.reset_draw(text)
to anon, authenticated;

grant execute on function public.draw_inputs(text), public.save_draw(text, jsonb) to service_role;
