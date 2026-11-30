-- Santaclaude flow v2: occasions & themes, scheduled draws, organizer-added
-- people (one-time claim links), wishlist images, and optional accounts.
-- Same security model as init: private `app` tables, RLS on with no policies,
-- browser access only through the token-checked functions below.

-- ---------- columns ----------
alter table app.exchanges
  add column occasion text not null default 'christmas'
    check (occasion in ('christmas', 'hanukkah', 'halloween', 'thanksgiving', 'newyear', 'other')),
  add column theme text not null default 'giftbox'
    check (theme in ('giftbox', 'ornaments', 'snow', 'red', 'lights', 'knit')),
  add column draw_at timestamptz,
  add column draw_error text check (draw_error is null or char_length(draw_error) <= 300);
create index exchanges_due on app.exchanges (draw_at) where status = 'open' and draw_at is not null;

-- People the organizer adds by name get a one-time claim code instead of a
-- link token. Claiming rotates in a fresh private token and clears the code.
alter table app.participants add column claim_code text unique;

alter table app.wish_items
  add column image_url text check (image_url is null or (char_length(image_url) <= 800 and image_url ~* '^https://'));

-- Optional accounts: remembers which private links belong to a signed-in user
-- so they follow them to any device. Raw tokens are only ever returned to the
-- same auth.uid() through public.account_links().
create table app.account_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  participant_id uuid not null references app.participants(id) on delete cascade,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, participant_id)
);
alter table app.account_links enable row level security;
revoke all on app.account_links from public, anon, authenticated;

-- ---------- helpers ----------
create or replace function app.wishlist(p_participant uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', w.id, 'title', w.title, 'url', w.url, 'price', w.price, 'notes', w.notes, 'image_url', w.image_url
  ) order by w.created_at), '[]'::jsonb)
  from app.wish_items w where w.participant_id = p_participant;
$$;

create function app.unique_code() returns text
language plpgsql volatile set search_path = '' as $$
declare v text;
begin
  loop
    v := app.new_code();
    exit when not exists (select 1 from app.exchanges where invite_code = v)
          and not exists (select 1 from app.participants where claim_code = v);
  end loop;
  return v;
end;
$$;

create function app.check_name_free(p_exchange uuid, p_name text) returns void
language plpgsql stable set search_path = '' as $$
begin
  if exists (select 1 from app.participants where exchange_id = p_exchange and lower(btrim(name)) = lower(btrim(p_name))) then
    raise exception 'Someone called % is already in. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
  end if;
  if (select count(*) from app.participants where exchange_id = p_exchange) >= 100 then
    raise exception 'This exchange is full (100 people).' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------- exchange create / edit ----------
drop function public.create_exchange(text, text, date, text, text, text, boolean);
create function public.create_exchange(
  p_name text, p_budget text, p_exchange_date date, p_message text,
  p_organizer_name text, p_organizer_email text, p_takes_part boolean,
  p_occasion text default 'christmas', p_theme text default 'giftbox'
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_exchange uuid;
  v_token text := app.new_token();
  v_code text := app.unique_code();
begin
  insert into app.exchanges (name, budget, exchange_date, message, invite_code, occasion, theme)
  values (btrim(p_name), app.clean(p_budget), p_exchange_date, app.clean(p_message), v_code,
          coalesce(app.clean(p_occasion), 'christmas'), coalesce(app.clean(p_theme), 'giftbox'))
  returning id into v_exchange;
  insert into app.participants (exchange_id, name, email, token_hash, is_organizer, takes_part)
  values (v_exchange, btrim(p_organizer_name), lower(app.clean(p_organizer_email)), app.hash_token(v_token), true, coalesce(p_takes_part, true));
  return jsonb_build_object('token', v_token, 'invite_code', v_code);
end;
$$;

drop function public.update_exchange(text, text, text, date, text);
create function public.update_exchange(
  p_token text, p_name text, p_budget text, p_exchange_date date, p_message text,
  p_occasion text, p_theme text
) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  update app.exchanges set
    name = btrim(p_name), budget = app.clean(p_budget), exchange_date = p_exchange_date,
    message = app.clean(p_message),
    occasion = coalesce(app.clean(p_occasion), occasion), theme = coalesce(app.clean(p_theme), theme)
  where id = me.exchange_id;
end;
$$;

-- null clears the schedule ("draw manually").
create function public.set_draw_schedule(p_token text, p_draw_at timestamptz) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  if p_draw_at is not null and p_draw_at < now() + interval '1 minute' then
    raise exception 'Pick a draw time in the future.' using errcode = '22023';
  end if;
  update app.exchanges set draw_at = p_draw_at, draw_error = null where id = me.exchange_id;
end;
$$;

-- ---------- organizer-added people & claim links ----------
create function public.add_person(p_token text, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_code text := app.unique_code();
  v_id uuid;
begin
  perform app.require_open(me.exchange_id);
  perform app.check_name_free(me.exchange_id, p_name);
  -- token_hash is a hash of a token nobody ever sees; the person gets in via the claim code.
  insert into app.participants (exchange_id, name, token_hash, claim_code)
  values (me.exchange_id, btrim(p_name), app.hash_token(app.new_token()), v_code)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'claim_code', v_code);
end;
$$;

create function public.get_claim(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p app.participants;
  e app.exchanges;
begin
  select * into p from app.participants where claim_code = lower(btrim(p_code));
  if not found then
    return null;
  end if;
  select * into e from app.exchanges where id = p.exchange_id;
  return jsonb_build_object(
    'person_name', p.name,
    'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date, 'message', e.message,
    'status', e.status, 'occasion', e.occasion, 'theme', e.theme,
    'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1)
  );
end;
$$;

create function public.claim_spot(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_token text := app.new_token();
  v_id uuid;
begin
  update app.participants set token_hash = app.hash_token(v_token), claim_code = null
  where claim_code = lower(btrim(p_code))
  returning id into v_id;
  if v_id is null then
    raise exception 'This personal invite was already used. If that wasn''t you, ask the organizer.' using errcode = 'PT404';
  end if;
  return jsonb_build_object('token', v_token);
end;
$$;

-- ---------- reads ----------
create or replace function public.get_invite(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date,
    'message', e.message, 'status', e.status, 'occasion', e.occasion, 'theme', e.theme,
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
    return null;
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
    'me', jsonb_build_object('id', me.id, 'name', me.name, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part),
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'is_organizer', p.is_organizer, 'takes_part', p.takes_part,
        'wish_count', (select count(*) from app.wish_items w where w.participant_id = p.id),
        'pending', p.claim_code is not null,
        'claim_code', case when me.is_organizer then p.claim_code end
      ) order by p.created_at), '[]'::jsonb) from app.participants p where p.exchange_id = e.id),
    'my_wishlist', app.wishlist(me.id),
    'exclusions', case when me.is_organizer then (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'a_id', x.a_id, 'b_id', x.b_id) order by x.created_at), '[]'::jsonb) from app.exclusions x where x.exchange_id = e.id) end,
    'giftee', case when v_receiver.id is not null then jsonb_build_object(
        'name', v_receiver.name, 'wishlist', app.wishlist(v_receiver.id), 'thread', app.thread(me.id, 'giver')) end,
    'santa', case when v_santa is not null then jsonb_build_object('thread', app.thread(v_santa, 'receiver')) end
  );
end;
$$;

-- ---------- wishlist with image ----------
drop function public.save_wish_item(text, uuid, text, text, text, text);
create function public.save_wish_item(
  p_token text, p_id uuid, p_title text, p_url text, p_price text, p_notes text, p_image_url text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_url text := app.clean(p_url);
  v_img text := app.clean(p_image_url);
  v_id uuid;
begin
  if v_url is not null and v_url !~* '^https?://' then
    v_url := 'https://' || v_url;
  end if;
  if v_img is not null and v_img !~* '^https://' then
    v_img := null;
  end if;
  if p_id is null then
    if (select count(*) from app.wish_items where participant_id = me.id) >= 30 then
      raise exception 'Wishlists can hold up to 30 items.' using errcode = 'P0001';
    end if;
    insert into app.wish_items (participant_id, title, url, price, notes, image_url)
    values (me.id, btrim(p_title), v_url, app.clean(p_price), app.clean(p_notes), v_img)
    returning id into v_id;
  else
    update app.wish_items set title = btrim(p_title), url = v_url, price = app.clean(p_price),
      notes = app.clean(p_notes), image_url = v_img
    where id = p_id and participant_id = me.id
    returning id into v_id;
    if v_id is null then
      raise exception 'That wishlist item no longer exists.' using errcode = 'PT404';
    end if;
  end if;
  return jsonb_build_object('id', v_id);
end;
$$;

-- ---------- draw: shared internals + scheduled (cron) entry points ----------
create function app.draw_inputs_for(p_exchange uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at), '[]'::jsonb)
               from app.participants where exchange_id = p_exchange and takes_part),
    'exclusions', (select coalesce(jsonb_agg(jsonb_build_array(a_id, b_id)), '[]'::jsonb)
                   from app.exclusions where exchange_id = p_exchange)
  );
$$;

create function app.save_pairs(p_exchange uuid, p_pairs jsonb) returns void
language plpgsql volatile set search_path = '' as $$
declare
  v_people uuid[];
  v_givers uuid[];
  v_receivers uuid[];
begin
  perform 1 from app.exchanges where id = p_exchange for update;
  perform app.require_open(p_exchange);
  select coalesce(array_agg(id), '{}') into v_people
    from app.participants where exchange_id = p_exchange and takes_part;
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
                join app.exclusions e on e.exchange_id = p_exchange
                 and ((e.a_id = t.g and e.b_id = t.r) or (e.b_id = t.g and e.a_id = t.r)))
  then
    raise exception 'The draw result failed validation.' using errcode = 'P0001';
  end if;
  insert into app.assignments (giver_id, receiver_id, exchange_id)
  select g, r, p_exchange from unnest(v_givers, v_receivers) as t(g, r);
  update app.exchanges set status = 'drawn', drawn_at = now(), draw_error = null where id = p_exchange;
end;
$$;

create or replace function public.draw_inputs(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.require_open(me.exchange_id);
  return app.draw_inputs_for(me.exchange_id);
end;
$$;

create or replace function public.save_draw(p_token text, p_pairs jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.save_pairs(me.exchange_id, p_pairs);
end;
$$;

create function public.due_draws() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from app.exchanges where status = 'open' and draw_at is not null and draw_at <= now()
  order by draw_at limit 50;
$$;

create function public.draw_inputs_by_id(p_exchange uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_open(p_exchange);
  return app.draw_inputs_for(p_exchange);
end;
$$;

create function public.save_draw_by_id(p_exchange uuid, p_pairs jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.save_pairs(p_exchange, p_pairs);
end;
$$;

-- A due draw that can't run (too few people, impossible exclusions) keeps its
-- schedule and retries every minute; the organizer sees this message.
create function public.set_draw_error(p_exchange uuid, p_message text) returns void
language sql volatile security definer set search_path = '' as $$
  update app.exchanges set draw_error = left(p_message, 300) where id = p_exchange and status = 'open';
$$;

create or replace function public.reset_draw(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  delete from app.messages m using app.participants p where m.giver_id = p.id and p.exchange_id = me.exchange_id;
  delete from app.assignments where exchange_id = me.exchange_id;
  update app.exchanges set status = 'open', drawn_at = null, draw_at = null, draw_error = null where id = me.exchange_id;
end;
$$;

-- ---------- accounts ----------
create function public.link_account(p_tokens text[]) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  t text;
  p app.participants;
  n integer := 0;
begin
  if v_uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  foreach t in array coalesce(p_tokens, '{}') loop
    exit when n >= 100;
    select * into p from app.participants where token_hash = app.hash_token(t);
    if found then
      insert into app.account_links (user_id, participant_id, token) values (v_uid, p.id, t)
      on conflict (user_id, participant_id) do update set token = excluded.token;
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

-- Returns only links that still work (a removed person or rotated token drops out).
create function public.account_links() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('token', l.token) order by l.created_at), '[]'::jsonb)
  from app.account_links l
  join app.participants p on p.id = l.participant_id and p.token_hash = app.hash_token(l.token)
  where auth.uid() is not null and l.user_id = auth.uid();
$$;

-- ---------- grants ----------
revoke all on all functions in schema app from public, anon, authenticated;
revoke all on function
  public.create_exchange(text, text, date, text, text, text, boolean, text, text),
  public.update_exchange(text, text, text, date, text, text, text),
  public.set_draw_schedule(text, timestamptz),
  public.add_person(text, text),
  public.get_claim(text),
  public.claim_spot(text),
  public.save_wish_item(text, uuid, text, text, text, text, text),
  public.due_draws(),
  public.draw_inputs_by_id(uuid),
  public.save_draw_by_id(uuid, jsonb),
  public.set_draw_error(uuid, text),
  public.link_account(text[]),
  public.account_links()
from public, anon, authenticated;

grant execute on function
  public.create_exchange(text, text, date, text, text, text, boolean, text, text),
  public.update_exchange(text, text, text, date, text, text, text),
  public.set_draw_schedule(text, timestamptz),
  public.add_person(text, text),
  public.get_claim(text),
  public.claim_spot(text),
  public.save_wish_item(text, uuid, text, text, text, text, text)
to anon, authenticated;
grant execute on function public.link_account(text[]), public.account_links() to authenticated;
grant execute on function
  public.due_draws(), public.draw_inputs_by_id(uuid), public.save_draw_by_id(uuid, jsonb), public.set_draw_error(uuid, text)
to service_role;
