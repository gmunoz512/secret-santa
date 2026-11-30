-- Private links by email or text (no accounts).
-- Everyone can leave one contact: an email address or a mobile number in E.164.
-- After the draw (and when someone joins, is added, or asks for a lost link) the
-- database QUEUES a message in app.deliveries; the `notify` edge function sends
-- it (or dry-runs it when no provider keys are set) and records the outcome.
--
-- Privacy:
-- * Contacts are readable only by the organizer and the person themselves,
--   through get_my_view. All tables stay private (RLS on, no policies, not exposed).
-- * A delivery never references the giftee; the match message only says
--   "you've been matched" and carries the person's own private link.
-- * Private link tokens are still stored hashed for lookups. To re-send a link
--   we also keep the token encrypted (pgp_sym_encrypt) with a key held in
--   Supabase Vault; only the service-role function claim_deliveries decrypts it.

-- ---------- contact columns ----------
alter table app.participants
  add column contact_kind text check (contact_kind in ('email', 'sms')),
  add column contact text check (contact is null or char_length(contact) <= 200),
  add column token_enc bytea,
  add constraint participants_contact_pair check ((contact_kind is null) = (contact is null)),
  add constraint participants_contact_format check (
    contact is null
    or (contact_kind = 'email' and contact ~ '^[^@[:space:]]+@[^@[:space:].]+(\.[^@[:space:].]+)+$')
    or (contact_kind = 'sms' and contact ~ '^\+[1-9][0-9]{7,14}$')
  );
create index participants_contact on app.participants (contact) where contact is not null;

update app.participants set contact_kind = 'email', contact = email
where email is not null and contact is null and email ~ '^[^@[:space:]]+@[^@[:space:].]+(\.[^@[:space:].]+)+$';

-- ---------- link token encryption (key lives in Vault, generated here, never in the repo) ----------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'santaclaude_link_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'santaclaude_link_key',
      'Encrypts private link tokens so they can be re-sent by email or text');
  end if;
end;
$$;

create function app.link_key() returns text
language sql stable set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'santaclaude_link_key';
$$;

create function app.seal(p_token text) returns bytea
language sql volatile set search_path = '' as $$
  select extensions.pgp_sym_encrypt(p_token, app.link_key());
$$;

create function app.unseal(p_enc bytea) returns text
language sql stable set search_path = '' as $$
  select case when p_enc is null then null else extensions.pgp_sym_decrypt(p_enc, app.link_key()) end;
$$;

-- ---------- validation ----------
-- Same rules as supabase/functions/_shared/contact.ts (the browser normalises first).
create function app.normalize_contact(p_kind text, p_value text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := btrim(coalesce(p_value, ''));
begin
  if p_kind is null or v = '' then
    return null;
  end if;
  if p_kind = 'email' then
    v := lower(v);
    if char_length(v) > 200 or v !~ '^[^@[:space:]]+@[^@[:space:].]+(\.[^@[:space:].]+)+$' then
      raise exception 'That email doesn''t look right. Check for typos.' using errcode = '22023';
    end if;
  elsif p_kind = 'sms' then
    if v !~ '^\+[1-9][0-9]{7,14}$' then
      raise exception 'That phone number doesn''t look right. Pick the country and try again.' using errcode = '22023';
    end if;
  else
    raise exception 'Choose email or text.' using errcode = '22023';
  end if;
  return v;
end;
$$;

create function app.mask_contact(p_kind text, p_value text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_value is null then null
    when p_kind = 'sms' then '•••• ' || right(p_value, 4)
    else left(p_value, 1) || '•••@' || split_part(p_value, '@', 2)
  end;
$$;

-- ---------- delivery queue ----------
create table app.deliveries (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references app.participants(id) on delete cascade,
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  kind text not null check (kind in ('created', 'joined', 'invite', 'match', 'lost_link')),
  channel text not null check (channel in ('email', 'sms')),
  to_contact text not null,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'dry_run')),
  error text check (error is null or char_length(error) <= 300),
  provider_id text,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index deliveries_queue on app.deliveries (created_at) where status in ('queued', 'sending');
create index deliveries_participant on app.deliveries (participant_id, created_at desc);
alter table app.deliveries enable row level security;
revoke all on app.deliveries from public, anon, authenticated;

-- "Lost your link?" attempts, for rate limiting. Only salted hashes are stored.
create table app.lost_link_requests (
  id bigint generated always as identity primary key,
  contact_hash text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index lost_link_requests_contact on app.lost_link_requests (contact_hash, created_at);
create index lost_link_requests_ip on app.lost_link_requests (ip_hash, created_at);
alter table app.lost_link_requests enable row level security;
revoke all on app.lost_link_requests from public, anon, authenticated;

create function app.enqueue(p_participant uuid, p_kind text) returns boolean
language plpgsql volatile set search_path = '' as $$
declare p app.participants;
begin
  select * into p from app.participants where id = p_participant;
  if not found or p.contact is null then
    return false;
  end if;
  insert into app.deliveries (participant_id, exchange_id, kind, channel, to_contact)
  values (p.id, p.exchange_id, p_kind, p.contact_kind, p.contact);
  return true;
end;
$$;

-- What a re-send should say right now for this person.
create function app.current_kind(p_participant uuid) returns text
language sql stable set search_path = '' as $$
  select case
    when exists (select 1 from app.assignments a where a.giver_id = p.id) then 'match'
    when p.claim_code is not null then 'invite'
    when p.is_organizer then 'created'
    else 'joined'
  end
  from app.participants p where p.id = p_participant;
$$;

-- At most 5 manual sends (re-sends, contact changes) per person per hour.
create function app.send_allowed(p_participant uuid) returns boolean
language sql stable set search_path = '' as $$
  select count(*) < 5 from app.deliveries
  where participant_id = p_participant and created_at > now() - interval '1 hour';
$$;

-- ---------- create / join / add / claim, now with a contact ----------
drop function public.create_exchange(text, text, date, text, text, text, boolean, text, text);
create function public.create_exchange(
  p_name text, p_budget text, p_exchange_date date, p_message text,
  p_organizer_name text, p_organizer_email text, p_takes_part boolean,
  p_occasion text default 'christmas', p_theme text default 'giftbox',
  p_contact_kind text default null, p_contact text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_exchange uuid;
  v_token text := app.new_token();
  v_code text := app.unique_code();
  v_kind text := coalesce(p_contact_kind, case when app.clean(p_organizer_email) is not null then 'email' end);
  v_contact text := app.normalize_contact(v_kind, coalesce(p_contact, p_organizer_email));
  v_id uuid;
begin
  insert into app.exchanges (name, budget, exchange_date, message, invite_code, occasion, theme)
  values (btrim(p_name), app.clean(p_budget), p_exchange_date, app.clean(p_message), v_code,
          coalesce(app.clean(p_occasion), 'christmas'), coalesce(app.clean(p_theme), 'giftbox'))
  returning id into v_exchange;
  insert into app.participants (exchange_id, name, token_hash, token_enc, is_organizer, takes_part, contact_kind, contact)
  values (v_exchange, btrim(p_organizer_name), app.hash_token(v_token), app.seal(v_token), true, coalesce(p_takes_part, true),
          case when v_contact is not null then v_kind end, v_contact)
  returning id into v_id;
  perform app.enqueue(v_id, 'created');
  return jsonb_build_object('token', v_token, 'invite_code', v_code);
end;
$$;

drop function public.join_exchange(text, text, text);
create function public.join_exchange(
  p_code text, p_name text, p_email text default null,
  p_contact_kind text default null, p_contact text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  e app.exchanges;
  v_token text := app.new_token();
  v_kind text := coalesce(p_contact_kind, case when app.clean(p_email) is not null then 'email' end);
  v_contact text := app.normalize_contact(v_kind, coalesce(p_contact, p_email));
  v_id uuid;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    raise exception 'This invite link isn''t valid. Ask the organizer to send it again.' using errcode = 'PT404';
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
  insert into app.participants (exchange_id, name, token_hash, token_enc, contact_kind, contact)
  values (e.id, btrim(p_name), app.hash_token(v_token), app.seal(v_token), case when v_contact is not null then v_kind end, v_contact)
  returning id into v_id;
  perform app.enqueue(v_id, 'joined');
  return jsonb_build_object('token', v_token);
end;
$$;

drop function public.add_person(text, text);
create function public.add_person(p_token text, p_name text, p_contact_kind text default null, p_contact text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_code text := app.unique_code();
  v_contact text := app.normalize_contact(p_contact_kind, p_contact);
  v_id uuid;
begin
  perform app.require_open(me.exchange_id);
  perform app.check_name_free(me.exchange_id, p_name);
  -- token_hash is a hash of a token nobody ever sees; the person gets in via the claim code.
  insert into app.participants (exchange_id, name, token_hash, claim_code, contact_kind, contact)
  values (me.exchange_id, btrim(p_name), app.hash_token(app.new_token()), v_code,
          case when v_contact is not null then p_contact_kind end, v_contact)
  returning id into v_id;
  perform app.enqueue(v_id, 'invite');
  return jsonb_build_object('id', v_id, 'claim_code', v_code);
end;
$$;

create or replace function public.get_claim(p_code text) returns jsonb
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
    'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1),
    'contact_kind', p.contact_kind,
    'contact_hint', app.mask_contact(p.contact_kind, p.contact)
  );
end;
$$;

drop function public.claim_spot(text);
create function public.claim_spot(p_code text, p_contact_kind text default null, p_contact text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_token text := app.new_token();
  v_contact text := app.normalize_contact(p_contact_kind, p_contact);
  v_id uuid;
begin
  update app.participants set
    token_hash = app.hash_token(v_token), token_enc = app.seal(v_token), claim_code = null,
    contact_kind = case when v_contact is not null then p_contact_kind else contact_kind end,
    contact = coalesce(v_contact, contact)
  where claim_code = lower(btrim(p_code))
  returning id into v_id;
  if v_id is null then
    raise exception 'This personal invite was already used. If that wasn''t you, ask the organizer.' using errcode = 'PT404';
  end if;
  perform app.enqueue(v_id, app.current_kind(v_id));
  return jsonb_build_object('token', v_token);
end;
$$;

-- ---------- edit a contact ----------
-- You can always change your own. The organizer can set or change the contact
-- of someone they added by name until that person opens their invite; after
-- that it's theirs (otherwise an organizer could redirect someone's match).
create function public.set_contact(p_token text, p_id uuid, p_kind text, p_contact text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  target app.participants;
  v_contact text := app.normalize_contact(p_kind, p_contact);
  v_queued boolean := false;
begin
  select * into target from app.participants where id = coalesce(p_id, me.id);
  if not found or target.exchange_id <> me.exchange_id then
    raise exception 'That person isn''t in this exchange any more.' using errcode = 'PT404';
  end if;
  if target.id <> me.id then
    if not me.is_organizer then
      raise exception 'Only the organizer can do that.' using errcode = '42501';
    end if;
    if target.claim_code is null then
      raise exception '% has joined, so only they can change how they get their link.', target.name using errcode = '42501';
    end if;
  end if;
  update app.participants set contact_kind = case when v_contact is not null then p_kind end, contact = v_contact
  where id = target.id;
  if v_contact is not null and v_contact is distinct from target.contact and app.send_allowed(target.id) then
    v_queued := app.enqueue(target.id, app.current_kind(target.id));
  end if;
  return jsonb_build_object('contact_kind', case when v_contact is not null then p_kind end, 'contact', v_contact, 'queued', v_queued);
end;
$$;

-- ---------- organizer re-sends (never shows the match) ----------
create function public.resend_links(p_token text, p_id uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  p app.participants;
  v_queued integer := 0;
  v_no_contact integer := 0;
  v_throttled integer := 0;
begin
  if p_id is not null and not exists (select 1 from app.participants where id = p_id and exchange_id = me.exchange_id) then
    raise exception 'That person isn''t in this exchange any more.' using errcode = 'PT404';
  end if;
  for p in select * from app.participants where exchange_id = me.exchange_id and (p_id is null or id = p_id) loop
    if p.contact is null then
      v_no_contact := v_no_contact + 1;
    elsif not app.send_allowed(p.id) then
      v_throttled := v_throttled + 1;
    else
      perform app.enqueue(p.id, app.current_kind(p.id));
      v_queued := v_queued + 1;
    end if;
  end loop;
  return jsonb_build_object('queued', v_queued, 'no_contact', v_no_contact, 'throttled', v_throttled);
end;
$$;

-- ---------- lost link ----------
-- Always answers the same way whether or not the contact exists. Limits:
-- 3 requests per contact and 10 per IP address per hour (checked before the
-- lookup, so the limit itself reveals nothing).
create function public.request_lost_links(p_kind text, p_contact text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_contact text := app.normalize_contact(p_kind, p_contact);
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text := btrim(split_part(coalesce(v_headers ->> 'cf-connecting-ip', v_headers ->> 'x-forwarded-for', ''), ',', 1));
  v_contact_hash text;
  v_ip_hash text;
  r record;
begin
  if v_contact is null then
    raise exception 'Enter the email or phone number you used.' using errcode = '22023';
  end if;
  v_contact_hash := app.hash_token(app.link_key() || ':contact:' || v_contact);
  v_ip_hash := case when v_ip <> '' then app.hash_token(app.link_key() || ':ip:' || v_ip) end;
  if (select count(*) from app.lost_link_requests where contact_hash = v_contact_hash and created_at > now() - interval '1 hour') >= 3
     or (v_ip_hash is not null and (select count(*) from app.lost_link_requests where ip_hash = v_ip_hash and created_at > now() - interval '1 hour') >= 10)
  then
    raise exception 'Too many tries. Please wait an hour and try again.' using errcode = 'P0001';
  end if;
  insert into app.lost_link_requests (contact_hash, ip_hash) values (v_contact_hash, v_ip_hash);
  delete from app.lost_link_requests where created_at < now() - interval '1 day';
  for r in select id from app.participants where contact = v_contact and contact_kind = p_kind order by created_at desc limit 10 loop
    perform app.enqueue(r.id, 'lost_link');
  end loop;
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------- the draw queues "you've been matched" for everyone in it ----------
create or replace function app.save_pairs(p_exchange uuid, p_pairs jsonb) returns void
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
  perform app.enqueue(id, 'match') from app.participants where exchange_id = p_exchange and takes_part;
end;
$$;

-- ---------- service-role queue API (used only by the notify/draw functions) ----------
create function public.claim_deliveries(p_limit integer default 50) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v jsonb;
begin
  update app.deliveries set status = 'failed', error = 'Gave up after 3 tries.', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes' and attempts >= 3;
  update app.deliveries set status = 'queued', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes';
  with picked as (
    select id from app.deliveries where status = 'queued'
    order by created_at limit least(greatest(coalesce(p_limit, 50), 1), 100)
    for update skip locked
  ), upd as (
    update app.deliveries d set status = 'sending', attempts = d.attempts + 1, updated_at = now()
    from picked where d.id = picked.id
    returning d.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'channel', u.channel, 'to', u.to_contact, 'kind', u.kind,
    'exchange_name', e.name,
    'organizer_name', (select o.name from app.participants o where o.exchange_id = e.id and o.is_organizer limit 1),
    'token', case when p.claim_code is null then app.unseal(p.token_enc) end,
    'claim_code', p.claim_code
  )), '[]'::jsonb) into v
  from upd u
  join app.participants p on p.id = u.participant_id
  join app.exchanges e on e.id = u.exchange_id;
  return v;
end;
$$;

create function public.finish_delivery(p_id uuid, p_status text, p_error text, p_provider_id text) returns void
language sql volatile security definer set search_path = '' as $$
  update app.deliveries set status = p_status, error = left(p_error, 300), provider_id = left(p_provider_id, 100), updated_at = now()
  where id = p_id and status = 'sending' and p_status in ('sent', 'failed', 'dry_run');
$$;

-- ---------- reads: contacts for the organizer and yourself, delivery status for the organizer ----------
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
    'me', jsonb_build_object('id', me.id, 'name', me.name, 'email', me.email, 'is_organizer', me.is_organizer, 'takes_part', me.takes_part,
                             'contact_kind', me.contact_kind, 'contact', me.contact),
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'is_organizer', p.is_organizer, 'takes_part', p.takes_part,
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
        'name', v_receiver.name, 'wishlist', app.wishlist(v_receiver.id), 'thread', app.thread(me.id, 'giver')) end,
    'santa', case when v_santa is not null then jsonb_build_object('thread', app.thread(v_santa, 'receiver')) end
  );
end;
$$;

-- ---------- send queued messages every minute (safety net; the app pokes notify right away) ----------
select cron.schedule(
  'santaclaude-send-queued',
  '* * * * *',
  $cron$
  select net.http_post(
    url := 'https://gqpglwvsmyevtdnsvtwi.supabase.co/functions/v1/notify',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 20000
  )
  where exists (select 1 from app.deliveries where status = 'queued'
                  or (status = 'sending' and updated_at < now() - interval '5 minutes'));
  $cron$
);

-- ---------- grants ----------
revoke all on all functions in schema app from public, anon, authenticated;
revoke all on function
  public.create_exchange(text, text, date, text, text, text, boolean, text, text, text, text),
  public.join_exchange(text, text, text, text, text),
  public.add_person(text, text, text, text),
  public.get_claim(text),
  public.claim_spot(text, text, text),
  public.set_contact(text, uuid, text, text),
  public.resend_links(text, uuid),
  public.request_lost_links(text, text),
  public.get_my_view(text),
  public.claim_deliveries(integer),
  public.finish_delivery(uuid, text, text, text)
from public, anon, authenticated;
grant execute on function
  public.create_exchange(text, text, date, text, text, text, boolean, text, text, text, text),
  public.join_exchange(text, text, text, text, text),
  public.add_person(text, text, text, text),
  public.get_claim(text),
  public.claim_spot(text, text, text),
  public.set_contact(text, uuid, text, text),
  public.resend_links(text, uuid),
  public.request_lost_links(text, text),
  public.get_my_view(text)
to anon, authenticated;
grant execute on function public.claim_deliveries(integer), public.finish_delivery(uuid, text, text, text) to service_role;
