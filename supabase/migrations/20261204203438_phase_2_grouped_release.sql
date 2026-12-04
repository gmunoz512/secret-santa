-- Santaclo Phase 2: exact reviewed SQL candidates, in dependency order.
-- Source release commit: 02518b0e99fe6995bb83eba76b0f7244b2806c6e

-- Source: tests/sql/preview_budget_candidate.sql
-- Service-only, cross-instance preview admission budget. No client identifiers.
create table app.preview_budget (
  singleton boolean primary key default true check (singleton),
  window_start timestamptz not null,
  used integer not null check (used between 1 and 60)
);
alter table app.preview_budget enable row level security;
revoke all on app.preview_budget from public, anon, authenticated;
grant usage on schema app to service_role;
grant select, insert, update on app.preview_budget to service_role;

create function public.reserve_preview_budget() returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
declare
  v_window timestamptz := pg_catalog.date_trunc('minute', pg_catalog.statement_timestamp());
  v_admitted boolean;
begin
  insert into app.preview_budget as b (singleton, window_start, used)
  values (true, v_window, 1)
  on conflict (singleton) do update
    set window_start = excluded.window_start,
        used = case when b.window_start < excluded.window_start then 1 else b.used + 1 end
    where b.window_start < excluded.window_start
       or (b.window_start = excluded.window_start and b.used < 60)
  returning true into v_admitted;
  return coalesce(v_admitted, false);
end;
$$;
revoke all on function public.reserve_preview_budget() from public, anon, authenticated;
grant execute on function public.reserve_preview_budget() to service_role;

-- Source: tests/sql/personal_wishlist_candidate.sql
-- Candidate for disposable testing before creating a live migration.
create table app.personal_wishlists (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 100)
);
alter table app.personal_wishlists enable row level security;
revoke all on app.personal_wishlists from public, anon, authenticated;

create function public.my_personal_wishlist() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_result jsonb;
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
    or not exists(select 1 from auth.users where id = v_owner and email_confirmed_at is not null)
  then raise exception 'Sign in with a verified account.'; end if;
  select jsonb_build_object('revision',revision,'items',items) into v_result
    from app.personal_wishlists where owner_id = v_owner;
  return coalesce(v_result, jsonb_build_object('revision',null,'items','[]'::jsonb));
end;
$$;

create function public.save_personal_wishlist(p_revision uuid, p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_item jsonb;
  v_result jsonb;
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
    or not exists(select 1 from auth.users where id = v_owner and email_confirmed_at is not null)
  then raise exception 'Sign in with a verified account.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid wishlist.'; end if;
  if jsonb_array_length(p_items) > 100 or pg_column_size(p_items) > 250000 then raise exception 'Your personal list supports up to 100 items.'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) <> 'object' or
      coalesce(v_item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or
      jsonb_typeof(v_item->'title') is distinct from 'string' or length(btrim(coalesce(v_item->>'title',''))) not between 1 and 120 or
      (v_item->>'url' is not null and (jsonb_typeof(v_item->'url') <> 'string' or length(v_item->>'url') > 500 or (v_item->>'url') !~* '^https?://[^[:space:][:cntrl:]]+$')) or
      (v_item->>'price' is not null and (jsonb_typeof(v_item->'price') <> 'string' or length(v_item->>'price') > 30)) or
      (v_item->>'notes' is not null and (jsonb_typeof(v_item->'notes') <> 'string' or length(v_item->>'notes') > 300)) or
      (v_item->>'image_url' is not null and (jsonb_typeof(v_item->'image_url') <> 'string' or length(v_item->>'image_url') > 800 or (v_item->>'image_url') !~ '^https://[^[:space:][:cntrl:]]+$')) or
      (v_item - array['id','title','url','price','notes','image_url']) <> '{}'::jsonb
    then raise exception 'Invalid wishlist item.'; end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(p_items) x group by lower(x->>'id') having count(*) > 1)
    or exists(select 1 from jsonb_array_elements(p_items) x group by case when x->>'url' is null then 'title:'||lower(btrim(x->>'title')) else 'url:'||(x->>'url') end having count(*) > 1)
  then raise exception 'Duplicate wishlist item.'; end if;
  if p_revision is null then
    insert into app.personal_wishlists as w(owner_id,items) values(v_owner,p_items)
      on conflict (owner_id) do nothing
      returning jsonb_build_object('revision',w.revision,'items',w.items) into v_result;
  else
    update app.personal_wishlists w set items = p_items, revision = gen_random_uuid()
      where owner_id = v_owner and revision = p_revision
      returning jsonb_build_object('revision',w.revision,'items',w.items) into v_result;
  end if;
  if v_result is null then raise exception 'Your wishlist changed on another device. Refresh and try again.'; end if;
  return v_result;
end;
$$;
revoke all on function public.my_personal_wishlist(), public.save_personal_wishlist(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.my_personal_wishlist(), public.save_personal_wishlist(uuid,jsonb) to authenticated;

-- Source: tests/sql/repeat_exchange_candidate.sql
-- Candidate: repeat an organizer's completed exchange using fresh invitations.
-- Prior directional assignments are snapshotted privately; no historical match is returned.
create table app.repeat_rules (
  exchange_id uuid primary key references app.exchanges(id) on delete cascade,
  source_id uuid references app.exchanges(id) on delete set null,
  avoid_previous boolean not null default false
);
alter table app.repeat_rules enable row level security;
revoke all on app.repeat_rules from public, anon, authenticated;
create table app.repeat_blocked_pairs (
  exchange_id uuid not null references app.repeat_rules(exchange_id) on delete cascade,
  giver_id uuid not null references app.participants(id) on delete cascade,
  receiver_id uuid not null references app.participants(id) on delete cascade,
  primary key(exchange_id,giver_id,receiver_id),
  check(giver_id <> receiver_id)
);
alter table app.repeat_blocked_pairs enable row level security;
revoke all on app.repeat_blocked_pairs from public, anon, authenticated;

create function public.repeat_exchange_people(p_token text, p_source_token text, p_people uuid[], p_avoid boolean default false)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare
  dest app.participants := app.organizer(p_token);
  src app.participants := app.organizer(p_source_token);
  person app.participants;
  v_new uuid;
  v_map jsonb;
  v_count integer := 0;
begin
  if dest.exchange_id = src.exchange_id then raise exception 'Choose a different exchange.'; end if;
  -- Serialize against draws and other imports. Take locks in consistent order.
  perform 1 from app.exchanges where id in (dest.exchange_id,src.exchange_id) order by id for update;
  perform app.require_open(dest.exchange_id);
  if not exists(select 1 from app.exchanges where id = src.exchange_id and status = 'drawn' and exchange_date < current_date)
    then raise exception 'Choose a completed past exchange.'; end if;
  if exists(select 1 from app.repeat_rules where exchange_id = dest.exchange_id)
    then raise exception 'A previous exchange has already been imported.'; end if;
  if (select count(*) from app.participants where exchange_id = dest.exchange_id) <> 1
    then raise exception 'Import previous participants before inviting new people.'; end if;
  if p_people is null or cardinality(p_people) not between 1 and 99
    or (select count(distinct x) from unnest(p_people) x) <> cardinality(p_people)
    or (select count(*) from app.participants where exchange_id=src.exchange_id and not is_organizer and takes_part and claim_code is null and id=any(p_people)) <> cardinality(p_people)
    then raise exception 'Choose joined participants from the previous exchange.'; end if;
  -- Do not copy contact details, photos, messages, wishes, links or claim codes.
  -- The organizer's membership is already present in the new exchange.
  insert into app.repeat_rules(exchange_id,source_id,avoid_previous)
    values(dest.exchange_id,src.exchange_id,coalesce(p_avoid,false));
  v_map := jsonb_build_object(src.id::text,dest.id::text);
  for person in select * from app.participants where exchange_id=src.exchange_id and id=any(p_people) order by created_at,id loop
    perform app.check_name_free(dest.exchange_id,person.name);
    insert into app.participants(exchange_id,name,token_hash,claim_code)
      values(dest.exchange_id,btrim(person.name),app.hash_token(app.new_token()),app.unique_code()) returning id into v_new;
    v_map := v_map || jsonb_build_object(person.id::text,v_new::text);
    v_count := v_count+1;
  end loop;
  insert into app.repeat_blocked_pairs(exchange_id,giver_id,receiver_id)
    select dest.exchange_id,(v_map->>a.giver_id::text)::uuid,(v_map->>a.receiver_id::text)::uuid
    from app.assignments a where a.exchange_id=src.exchange_id and v_map ? a.giver_id::text and v_map ? a.receiver_id::text;
  return v_count;
end;
$$;

create function public.repeat_exchange_info(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_enabled boolean;
begin
  select avoid_previous into v_enabled from app.repeat_rules where exchange_id=me.exchange_id;
  return jsonb_build_object('imported',found,'avoid_previous',coalesce(v_enabled,false));
end;
$$;

create function public.set_repeat_avoidance(p_token text,p_enabled boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform 1 from app.exchanges where id=me.exchange_id for update;
  perform app.require_open(me.exchange_id);
  update app.repeat_rules set avoid_previous=coalesce(p_enabled,false) where exchange_id=me.exchange_id;
  if not found then raise exception 'Import a previous exchange first.'; end if;
end;
$$;
revoke all on function public.repeat_exchange_people(text,text,uuid[],boolean), public.repeat_exchange_info(text), public.set_repeat_avoidance(text,boolean) from public, anon, authenticated;
grant execute on function public.repeat_exchange_people(text,text,uuid[],boolean), public.repeat_exchange_info(text), public.set_repeat_avoidance(text,boolean) to anon, authenticated;

create or replace function app.draw_inputs_for(p_exchange uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by created_at),'[]'::jsonb)
      from app.participants where exchange_id=p_exchange and takes_part),
    'exclusions', (select coalesce(jsonb_agg(jsonb_build_array(a_id,b_id)),'[]'::jsonb)
      from app.exclusions where exchange_id=p_exchange),
    'prior_matches', (select coalesce(jsonb_agg(jsonb_build_array(b.giver_id,b.receiver_id)),'[]'::jsonb)
      from app.repeat_blocked_pairs b join app.repeat_rules rr on rr.exchange_id=b.exchange_id
      where b.exchange_id=p_exchange and rr.avoid_previous)
  );
$$;
revoke all on function app.draw_inputs_for(uuid) from public, anon, authenticated;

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
  if exists (
    select 1 from unnest(v_givers, v_receivers) as t(g,r)
    join app.repeat_blocked_pairs b on b.exchange_id = p_exchange and b.giver_id = t.g and b.receiver_id = t.r
    join app.repeat_rules rr on rr.exchange_id = b.exchange_id and rr.avoid_previous
  ) then raise exception 'The draw does not satisfy the previous-match rule. Try drawing again or change the rule.'; end if;
  insert into app.assignments (giver_id, receiver_id, exchange_id)
  select g, r, p_exchange from unnest(v_givers, v_receivers) as t(g, r);
  update app.exchanges set status = 'drawn', drawn_at = now(), draw_error = null where id = p_exchange;
  perform app.enqueue(id, 'match') from app.participants where exchange_id = p_exchange and takes_part;
end;
$$;
revoke all on function app.save_pairs(uuid,jsonb) from public, anon, authenticated;

-- Source: tests/sql/exchange_reminders_candidate.sql
-- Candidate, tested on disposable PostgreSQL before production migration.
-- Reminders are disabled by default. Email only; no new SMS costs.
create table app.exchange_reminders (
  exchange_id uuid primary key references app.exchanges(id) on delete cascade,
  rsvp boolean not null default false,
  wishlist boolean not null default false
);
alter table app.exchange_reminders enable row level security;
revoke all on app.exchange_reminders from public, anon, authenticated;

create table app.reminder_opt_out (
  participant_id uuid primary key references app.participants(id) on delete cascade
);
alter table app.reminder_opt_out enable row level security;
revoke all on app.reminder_opt_out from public, anon, authenticated;

alter table app.deliveries drop constraint deliveries_kind_check;
alter table app.deliveries add constraint deliveries_kind_check check (kind in ('created','joined','invite','match','lost_link','rsvp_reminder','wishlist_reminder'));
create unique index delivery_one_reminder_per_kind on app.deliveries(participant_id,kind)
  where kind in ('rsvp_reminder','wishlist_reminder');

create function public.exchange_reminder_settings(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_rsvp boolean; v_wishlist boolean;
begin
  if me.is_organizer then
    select rsvp,wishlist into v_rsvp,v_wishlist from app.exchange_reminders where exchange_id=me.exchange_id;
  end if;
  return jsonb_build_object('rsvp',coalesce(v_rsvp,false),'wishlist',coalesce(v_wishlist,false),
    'opted_out',exists(select 1 from app.reminder_opt_out where participant_id=me.id),
    'email_eligible',coalesce(me.contact_kind='email' and me.contact is not null,false));
end;
$$;

create function public.set_exchange_reminders(p_token text,p_rsvp boolean,p_wishlist boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  insert into app.exchange_reminders(exchange_id,rsvp,wishlist)
    values(me.exchange_id,coalesce(p_rsvp,false),coalesce(p_wishlist,false))
    on conflict(exchange_id) do update set rsvp=excluded.rsvp,wishlist=excluded.wishlist;
end;
$$;

create function public.set_my_reminder_preference(p_token text,p_opt_out boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.me(p_token);
begin
  if coalesce(p_opt_out,true) then
    insert into app.reminder_opt_out(participant_id) values(me.id) on conflict do nothing;
  else
    delete from app.reminder_opt_out where participant_id=me.id;
  end if;
end;
$$;
revoke all on function public.exchange_reminder_settings(text),public.set_exchange_reminders(text,boolean,boolean),public.set_my_reminder_preference(text,boolean) from public,anon,authenticated;
grant execute on function public.exchange_reminder_settings(text),public.set_exchange_reminders(text,boolean,boolean),public.set_my_reminder_preference(text,boolean) to anon,authenticated;

-- Recheck eligibility when queued and when claimed: changed preferences, joins,
-- completed wishlists, dates and contact changes must not trigger stale reminders.
create function app.reminder_due(p_id uuid,p_kind text) returns boolean
language sql stable set search_path = '' as $$
 select exists(
  select 1 from app.participants p join app.exchanges e on e.id=p.exchange_id
  join app.exchange_reminders r on r.exchange_id=e.id
  where p.id=p_id and p.takes_part and p.contact_kind='email' and p.contact is not null
    and p.created_at <= now()-interval '24 hours'
    and not exists(select 1 from app.reminder_opt_out o where o.participant_id=p.id)
    and (
      (p_kind='rsvp_reminder' and r.rsvp and not p.is_organizer and p.claim_code is not null and e.status='open'
        and (e.exchange_date is null or e.exchange_date >= current_date)
        and ((e.draw_at > now() and e.draw_at <= now()+interval '48 hours')
          or (e.draw_at is null and e.exchange_date between current_date and current_date+7)))
      or
      (p_kind='wishlist_reminder' and r.wishlist and p.claim_code is null and p.token_enc is not null
        and e.exchange_date between current_date and current_date+7
        and not exists(select 1 from app.wish_items w where w.participant_id=p.id))
    )
 );
$$;
revoke all on function app.reminder_due(uuid,text) from public,anon,authenticated;

-- Called only by the server-side sender when its email provider is configured.
create function public.queue_due_reminders() returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare v_count integer;
begin
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    select p.id,p.exchange_id,k.kind,p.contact_kind,p.contact
    from app.exchange_reminders r
    join app.participants p on p.exchange_id=r.exchange_id
    cross join (values ('rsvp_reminder'),('wishlist_reminder')) k(kind)
    where (r.rsvp or r.wishlist) and app.reminder_due(p.id,k.kind) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind)
    order by p.created_at,p.id,k.kind limit 50
    on conflict do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end;
$$;
revoke all on function public.queue_due_reminders() from public,anon,authenticated;
grant execute on function public.queue_due_reminders() to service_role;

create or replace function public.claim_deliveries(p_limit integer default 50) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v jsonb;
begin
  update app.deliveries set status = 'failed', error = 'Gave up after 3 tries.', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes' and attempts >= 3;
  update app.deliveries set status = 'queued', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes';
  -- Cancel reminders that have become unnecessary before claiming the batch.
  update app.deliveries d set status='failed', error='Reminder no longer needed.', updated_at=now()
    where d.status='queued' and d.kind in ('rsvp_reminder','wishlist_reminder')
      and not app.reminder_due(d.participant_id,d.kind);
  -- A queued address is only valid while it matches the participant's current
  -- delivery channel and address. Never redirect a queued message automatically.
  update app.deliveries d
  set status = 'failed', error = 'Contact changed before delivery. Send a new link.', updated_at = now()
  from app.participants p
  where d.status = 'queued' and p.id = d.participant_id
    and (p.exchange_id is distinct from d.exchange_id
      or p.contact_kind is distinct from d.channel
      or p.contact is distinct from d.to_contact);

  -- Recheck on claim as well: a contact can change after the cleanup above.
  -- Lock both rows while selecting the matching address and credential version.
  with picked as (
    select d.id, p.token_enc, p.claim_code
    from app.deliveries d
    join app.participants p on p.id = d.participant_id and p.exchange_id = d.exchange_id
    where d.status = 'queued' and p.contact_kind = d.channel and p.contact = d.to_contact
      and (d.kind not in ('rsvp_reminder','wishlist_reminder') or app.reminder_due(p.id,d.kind))
    order by d.created_at, d.id limit least(greatest(coalesce(p_limit, 50), 1), 100)
    for update of d, p skip locked
  ), upd as (
    update app.deliveries d set status = 'sending', attempts = d.attempts + 1, updated_at = now()
    from picked where d.id = picked.id
    returning d.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'channel', u.channel, 'to', u.to_contact, 'kind', u.kind,
    'exchange_name', e.name,
    'organizer_name', (select o.name from app.participants o where o.exchange_id = e.id and o.is_organizer limit 1),
    'token', case when k.claim_code is null then app.unseal(k.token_enc) end,
    'claim_code', k.claim_code
  )), '[]'::jsonb) into v
  from upd u
  join picked k on k.id = u.id
  join app.exchanges e on e.id = u.exchange_id;
  return v;
end;
$$;

revoke all on function public.claim_deliveries(integer) from public, anon, authenticated;
grant execute on function public.claim_deliveries(integer) to service_role;


-- The normal delivery cron only runs when deliveries already exist.
-- Independently wake the sender once an hour if new reminders become due.
-- The sender itself checks whether the email provider is configured.
create function app.has_due_reminders() returns boolean
language sql stable set search_path = '' as $$
  select exists(
    select 1 from app.exchange_reminders r
    join app.participants p on p.exchange_id=r.exchange_id
    cross join (values ('rsvp_reminder'),('wishlist_reminder')) k(kind)
    where (r.rsvp or r.wishlist) and app.reminder_due(p.id,k.kind) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind)
  );
$$;
revoke all on function app.has_due_reminders() from public,anon,authenticated;
select cron.schedule(
  'santaclaude-due-reminders','0 * * * *',
  $cron$
  select net.http_post(
    url := 'https://gqpglwvsmyevtdnsvtwi.supabase.co/functions/v1/notify',
    body := '{}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 20000
  )
  where app.has_due_reminders();
  $cron$
);

-- Source: tests/sql/late_participants_candidate.sql
-- Candidate: late arrivals form a separate draw of at least three confirmed
-- participants. Never change an existing giver, recipient, drawn_at or message.
create table app.late_rounds (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  drawn_at timestamptz
);
alter table app.late_rounds enable row level security;
revoke all on app.late_rounds from public, anon, authenticated;
create unique index late_round_one_pending on app.late_rounds(exchange_id) where drawn_at is null;
create table app.late_round_members (
  round_id uuid not null references app.late_rounds(id) on delete cascade,
  participant_id uuid primary key references app.participants(id) on delete cascade
);
alter table app.late_round_members enable row level security;
revoke all on app.late_round_members from public, anon, authenticated;
create index late_round_members_round_idx on app.late_round_members(round_id);

create function app.lock_late_exchange(p_exchange uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where id=p_exchange for update;
  if not found or e.status <> 'drawn' or (e.exchange_date is not null and e.exchange_date < current_date) then
    raise exception 'Late invitations are available only after a draw and before the exchange ends.';
  end if;
end;
$$;
revoke all on function app.lock_late_exchange(uuid) from public, anon, authenticated;

create function public.late_round_status(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_id uuid;
begin
  select id into v_id from app.late_rounds where exchange_id=me.exchange_id and drawn_at is null;
  if not found then return null; end if;
  return jsonb_build_object('id',v_id,'member_ids',(select coalesce(jsonb_agg(participant_id order by participant_id),'[]'::jsonb) from app.late_round_members where round_id=v_id));
end;
$$;

create function public.add_late_people(p_token text,p_names text[]) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_round uuid; v_name text; v_person uuid; v_min integer;
begin
  perform app.lock_late_exchange(me.exchange_id);
  select id into v_round from app.late_rounds where exchange_id=me.exchange_id and drawn_at is null;
  v_min := case when v_round is null then 3 else 1 end;
  if p_names is null or cardinality(p_names) not between v_min and 20
    or exists(select 1 from unnest(p_names) n where n is null or char_length(btrim(n)) not between 1 and 60)
    or (select count(distinct lower(btrim(n))) from unnest(p_names) n) <> cardinality(p_names)
    then raise exception 'Enter distinct names, three or more for a new late group, up to 20 at a time.'; end if;
  if exists(
    select 1 from app.participants p where p.exchange_id=me.exchange_id and p.takes_part
      and not exists(select 1 from app.late_round_members m where m.participant_id=p.id and m.round_id=v_round)
      and (not exists(select 1 from app.assignments a where a.exchange_id=me.exchange_id and a.giver_id=p.id)
        or not exists(select 1 from app.assignments a where a.exchange_id=me.exchange_id and a.receiver_id=p.id))
  ) then raise exception 'Existing matches are incomplete. No late invitations were created.'; end if;
  if v_round is null then
    insert into app.late_rounds(exchange_id) values(me.exchange_id) returning id into v_round;
  end if;
  foreach v_name in array p_names loop
    perform app.check_name_free(me.exchange_id,v_name);
    insert into app.participants(exchange_id,name,token_hash,claim_code)
      values(me.exchange_id,btrim(v_name),app.hash_token(app.new_token()),app.unique_code()) returning id into v_person;
    insert into app.late_round_members(round_id,participant_id) values(v_round,v_person);
  end loop;
  return cardinality(p_names);
end;
$$;

create function public.remove_late_pending(p_token text,p_round uuid,p_person uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.lock_late_exchange(me.exchange_id);
  if not exists(select 1 from app.late_rounds where id=p_round and exchange_id=me.exchange_id and drawn_at is null)
    or (select count(*) from app.late_round_members where round_id=p_round)<=3
    then raise exception 'Keep at least three people in the late group.'; end if;
  -- A joined participant cannot be removed using this route.
  delete from app.participants p using app.late_round_members m
    where p.id=p_person and p.exchange_id=me.exchange_id and p.claim_code is not null
      and m.participant_id=p.id and m.round_id=p_round
      and not exists(select 1 from app.assignments a where a.giver_id=p.id or a.receiver_id=p.id);
  if not found then raise exception 'Only an unconfirmed late invitation can be removed.'; end if;
end;
$$;

create function public.complete_late_round(p_token text,p_round uuid) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_ids uuid[]; v_n integer;
begin
  perform app.lock_late_exchange(me.exchange_id);
  if not exists(select 1 from app.late_rounds where id=p_round and exchange_id=me.exchange_id and drawn_at is null)
    then raise exception 'This late draw is no longer pending.'; end if;
  perform 1 from app.participants p join app.late_round_members m on m.participant_id=p.id
    where m.round_id=p_round order by p.id for update of p;
  if exists(select 1 from app.late_round_members m join app.participants p on p.id=m.participant_id
    where m.round_id=p_round and (p.exchange_id<>me.exchange_id or not p.takes_part or p.claim_code is not null
      or p.token_enc is null or exists(select 1 from app.assignments a where a.giver_id=p.id or a.receiver_id=p.id)))
    then raise exception 'All late participants must confirm their own invitations first.'; end if;
  select array_agg(participant_id order by gen_random_uuid()) into v_ids from app.late_round_members where round_id=p_round;
  v_n := coalesce(cardinality(v_ids),0);
  if v_n<3 then raise exception 'At least three late participants are required.'; end if;
  -- The random permutation is a single closed cycle; each gives and receives once.
  if exists(select 1 from generate_series(1,v_n) i join app.exclusions e on e.exchange_id=me.exchange_id
    and ((e.a_id=v_ids[i] and e.b_id=v_ids[1+i%v_n]) or (e.b_id=v_ids[i] and e.a_id=v_ids[1+i%v_n])))
    then raise exception 'A restriction prevents this late draw. No existing matches changed.'; end if;
  insert into app.assignments(giver_id,receiver_id,exchange_id)
    select v_ids[i],v_ids[1+i%v_n],me.exchange_id from generate_series(1,v_n) i;
  update app.late_rounds set drawn_at=now() where id=p_round;
  perform app.enqueue(v_id,'match') from unnest(v_ids) v_id;
  return v_n;
end;
$$;
revoke all on function public.late_round_status(text),public.add_late_people(text,text[]),public.remove_late_pending(text,uuid,uuid),public.complete_late_round(text,uuid) from public,anon,authenticated;
grant execute on function public.late_round_status(text),public.add_late_people(text,text[]),public.remove_late_pending(text,uuid,uuid),public.complete_late_round(text,uuid) to anon,authenticated;

-- Existing explicit reset action includes every participant, including late arrivals.
-- Serialize resets with late draws before deleting assignments/messages.
create or replace function public.reset_draw(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform 1 from app.exchanges where id=me.exchange_id for update;
  delete from app.messages m using app.participants p where m.giver_id = p.id and p.exchange_id = me.exchange_id;
  delete from app.assignments where exchange_id = me.exchange_id;
  delete from app.late_rounds where exchange_id=me.exchange_id;
  update app.exchanges set status = 'open', drawn_at = null, draw_at = null, draw_error = null where id = me.exchange_id;
end;
$$;
revoke all on function public.reset_draw(text) from public,anon,authenticated;
grant execute on function public.reset_draw(text) to anon,authenticated;

-- Source: tests/sql/gift_purchase_marks_candidate.sql
-- Candidate: personal purchase marks for the assigned giver only.
-- Deleting an item or assignment (including full reset) cascades its marks.
create table app.gift_purchase_marks (
  giver_id uuid not null references app.assignments(giver_id) on delete cascade,
  wish_id uuid not null references app.wish_items(id) on delete cascade,
  item_version text not null,
  primary key(giver_id,wish_id)
);
alter table app.gift_purchase_marks enable row level security;
revoke all on app.gift_purchase_marks from public,anon,authenticated;
create index gift_purchase_wish_idx on app.gift_purchase_marks(wish_id);

create function app.purchase_item_version(w app.wish_items) returns text
language sql immutable set search_path = '' as $$
  select md5(jsonb_build_array(w.title,w.url,w.price,w.notes)::text);
$$;
revoke all on function app.purchase_item_version(app.wish_items) from public,anon,authenticated;

create function public.my_gift_purchase_marks(p_token text,p_drawn_at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_receiver uuid;
begin
  select a.receiver_id into v_receiver from app.assignments a join app.exchanges e on e.id=a.exchange_id
    where a.giver_id=me.id and a.exchange_id=me.exchange_id and e.status='drawn' and e.drawn_at=p_drawn_at;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  return (select coalesce(jsonb_agg(m.wish_id order by m.wish_id),'[]'::jsonb)
    from app.gift_purchase_marks m join app.wish_items w on w.id=m.wish_id
    where m.giver_id=me.id and w.participant_id=v_receiver and m.item_version=app.purchase_item_version(w));
end;
$$;

create function public.set_my_gift_purchase(p_token text,p_drawn_at timestamptz,p_wish_id uuid,p_purchased boolean,p_title text,p_url text,p_price text,p_notes text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_receiver uuid; w app.wish_items;
begin
  perform 1 from app.exchanges where id=me.exchange_id and status='drawn' and drawn_at=p_drawn_at for share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  select receiver_id into v_receiver from app.assignments where giver_id=me.id and exchange_id=me.exchange_id for key share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  select * into w from app.wish_items where id=p_wish_id and participant_id=v_receiver for share;
  if not found then raise exception 'This item is no longer on your assigned wishlist.'; end if;
  if w.title is distinct from p_title or w.url is distinct from p_url or w.price is distinct from p_price or w.notes is distinct from p_notes
    then raise exception 'This wishlist item has changed. Refresh before marking it.'; end if;
  if p_purchased is true then
    insert into app.gift_purchase_marks(giver_id,wish_id,item_version) values(me.id,w.id,app.purchase_item_version(w))
      on conflict(giver_id,wish_id) do update set item_version=excluded.item_version;
  else
    delete from app.gift_purchase_marks where giver_id=me.id and wish_id=w.id;
  end if;
  return public.my_gift_purchase_marks(p_token,p_drawn_at);
end;
$$;
revoke all on function public.my_gift_purchase_marks(text,timestamptz),public.set_my_gift_purchase(text,timestamptz,uuid,boolean,text,text,text,text) from public,anon,authenticated;
grant execute on function public.my_gift_purchase_marks(text,timestamptz),public.set_my_gift_purchase(text,timestamptz,uuid,boolean,text,text,text,text) to anon,authenticated;

-- Source: tests/sql/shipping_addresses_candidate.sql
-- Candidate: optional shipping sharing with the current assigned giver only.
-- Address data is sealed with the existing Vault-backed encryption helper.
create table app.shipping_addresses (
  recipient_id uuid primary key references app.assignments(receiver_id) on delete cascade,
  address_enc bytea not null,
  expires_at timestamptz not null
);
alter table app.shipping_addresses enable row level security;
revoke all on app.shipping_addresses from public,anon,authenticated;
create index shipping_addresses_expiration_idx on app.shipping_addresses(expires_at);

create function app.shipping_address_for(p_recipient uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('address',substring(app.unseal(address_enc) from 13),'expires_at',expires_at)
  from app.shipping_addresses where recipient_id=p_recipient and expires_at>now();
$$;
revoke all on function app.shipping_address_for(uuid) from public,anon,authenticated;

create function public.my_shipping_address(p_token text,p_drawn_at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.me(p_token);
begin
  if not exists(select 1 from app.assignments a join app.exchanges e on e.id=a.exchange_id
    where a.receiver_id=me.id and a.exchange_id=me.exchange_id and e.status='drawn' and e.drawn_at=p_drawn_at)
    then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  return app.shipping_address_for(me.id);
end;
$$;

create function public.set_my_shipping_address(p_token text,p_drawn_at timestamptz,p_address text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_address text;
begin
  perform 1 from app.exchanges where id=me.exchange_id and status='drawn' and drawn_at=p_drawn_at for share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  perform 1 from app.assignments where receiver_id=me.id and exchange_id=me.exchange_id for key share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  if p_address is null then
    delete from app.shipping_addresses where recipient_id=me.id;
    return null;
  end if;
  v_address := btrim(replace(p_address,chr(13),''),' '||chr(10)||chr(9));
  if char_length(v_address) not between 5 and 500
    or regexp_replace(v_address,chr(10),'','g') ~ '[[:cntrl:]]'
    then raise exception 'Enter a mailing address of 5 to 500 characters, using line breaks if needed.'; end if;
  insert into app.shipping_addresses(recipient_id,address_enc,expires_at)
    values(me.id,app.seal('shipping:v1:'||v_address),now()+interval '30 days')
    on conflict(recipient_id) do update set address_enc=excluded.address_enc,expires_at=excluded.expires_at;
  return app.shipping_address_for(me.id);
end;
$$;

create function public.my_recipient_shipping_address(p_token text,p_drawn_at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_recipient uuid;
begin
  select a.receiver_id into v_recipient from app.assignments a join app.exchanges e on e.id=a.exchange_id
    where a.giver_id=me.id and a.exchange_id=me.exchange_id and e.status='drawn' and e.drawn_at=p_drawn_at;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  return app.shipping_address_for(v_recipient);
end;
$$;
revoke all on function public.my_shipping_address(text,timestamptz),public.set_my_shipping_address(text,timestamptz,text),public.my_recipient_shipping_address(text,timestamptz) from public,anon,authenticated;
grant execute on function public.my_shipping_address(text,timestamptz),public.set_my_shipping_address(text,timestamptz,text),public.my_recipient_shipping_address(text,timestamptz) to anon,authenticated;

-- Read endpoints refuse expired addresses immediately. Daily cleanup removes
-- their ciphertext from active storage even when the app has no traffic.
select cron.schedule('santaclaude-purge-shipping','17 3 * * *',
  $cron$ delete from app.shipping_addresses where expires_at <= now(); $cron$);

-- Source: tests/sql/family_profiles_candidate.sql
-- Candidate: verified-account private household wishlists. A household profile
-- is a planner record, never an exchange membership or another user's account.
create table app.family_profiles (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check(char_length(btrim(name)) between 1 and 60),
  revision uuid not null default gen_random_uuid(),
  items jsonb not null default '[]'::jsonb check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=30)
);
alter table app.family_profiles enable row level security;
revoke all on app.family_profiles from public,anon,authenticated;
create unique index family_profiles_owner_name on app.family_profiles(owner_id,lower(btrim(name)));

create function app.family_owner() returns uuid
language plpgsql stable set search_path = '' as $$
declare v_owner uuid := auth.uid();
begin
  if v_owner is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
    or not exists(select 1 from auth.users where id=v_owner and email_confirmed_at is not null)
    then raise exception 'Sign in with a verified account.'; end if;
  return v_owner;
end;
$$;
revoke all on function app.family_owner() from public,anon,authenticated;

create function app.family_validate_items(p_items jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare v_item jsonb;
begin
  if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invalid family wishlist.'; end if;
  if jsonb_array_length(p_items)>30 or pg_column_size(p_items)>75000 then raise exception 'Each family wishlist supports up to 30 items.'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item)<>'object' then raise exception 'Invalid family wishlist item.'; end if;
    if coalesce(v_item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_item->'title') is distinct from 'string' or char_length(btrim(coalesce(v_item->>'title',''))) not between 1 and 120
      or (v_item->>'url' is not null and (jsonb_typeof(v_item->'url')<>'string' or char_length(v_item->>'url')>500 or (v_item->>'url') !~* '^https?://[^[:space:][:cntrl:]]+$'))
      or (v_item->>'price' is not null and (jsonb_typeof(v_item->'price')<>'string' or char_length(v_item->>'price')>30))
      or (v_item->>'notes' is not null and (jsonb_typeof(v_item->'notes')<>'string' or char_length(v_item->>'notes')>300))
      or (v_item->>'image_url' is not null and (jsonb_typeof(v_item->'image_url')<>'string' or char_length(v_item->>'image_url')>800 or (v_item->>'image_url') !~ '^https://[^[:space:][:cntrl:]]+$'))
      or (v_item - array['id','title','url','price','notes','image_url']) <> '{}'::jsonb
      then raise exception 'Invalid family wishlist item.'; end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(p_items) x group by lower(x->>'id') having count(*)>1)
    or exists(select 1 from jsonb_array_elements(p_items) x group by case when x->>'url' is null then 'title:'||lower(btrim(x->>'title')) else 'url:'||(x->>'url') end having count(*)>1)
    then raise exception 'Duplicate family wishlist item.'; end if;
end;
$$;
revoke all on function app.family_validate_items(jsonb) from public,anon,authenticated;

create function public.my_family_profiles() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'revision',revision,'items',items) order by lower(name),id),'[]'::jsonb)
    from app.family_profiles where owner_id=v_owner);
end;
$$;

create function public.save_family_profile(p_id uuid,p_revision uuid,p_name text,p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner(); v_result jsonb;
begin
  if p_id is null or p_name is null or char_length(btrim(p_name)) not between 1 and 60 or p_name ~ '[[:cntrl:]]'
    then raise exception 'Enter a family profile name up to 60 characters.'; end if;
  perform app.family_validate_items(p_items);
  -- Serialize per-account creation to enforce the count even across devices.
  perform 1 from auth.users where id=v_owner for update;
  if p_revision is null then
    if (select count(*) from app.family_profiles where owner_id=v_owner)>=12 then raise exception 'You can create up to 12 family profiles.'; end if;
    insert into app.family_profiles as f(id,owner_id,name,items)
      values(p_id,v_owner,btrim(p_name),p_items)
      on conflict do nothing returning jsonb_build_object('id',f.id,'name',f.name,'revision',f.revision,'items',f.items) into v_result;
  else
    update app.family_profiles f set name=btrim(p_name),items=p_items,revision=gen_random_uuid()
      where f.id=p_id and f.owner_id=v_owner and f.revision=p_revision
      returning jsonb_build_object('id',f.id,'name',f.name,'revision',f.revision,'items',f.items) into v_result;
  end if;
  if v_result is null then raise exception 'Profile changed or could not be saved. Refresh your family profiles.'; end if;
  return v_result;
exception when unique_violation then
  raise exception 'A profile with that name already exists.';
end;
$$;

create function public.delete_family_profile(p_id uuid,p_revision uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare v_owner uuid := app.family_owner();
begin
  delete from app.family_profiles where id=p_id and owner_id=v_owner and revision=p_revision;
  if not found then raise exception 'Profile changed or could not be removed. Refresh your family profiles.'; end if;
end;
$$;

revoke all on function public.my_family_profiles(),public.save_family_profile(uuid,uuid,text,jsonb),public.delete_family_profile(uuid,uuid) from public,anon,authenticated;
grant execute on function public.my_family_profiles(),public.save_family_profile(uuid,uuid,text,jsonb),public.delete_family_profile(uuid,uuid) to authenticated;
