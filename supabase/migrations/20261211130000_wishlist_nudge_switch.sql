-- Wishlist nudge: email reminders for exchange members whose wishlist is still empty,
-- 9 days, 7 days and 5 days before the exchange date (at most three per member, one per mark).
-- Built OFF. Each nudge is sent only if the list is still empty at send time, stops once a wish
-- is added, respects the participant opt-out, and is deduplicated per person per mark.
-- Nudges are separate from the organizer's optional wishlist reminder, but nobody gets two
-- wishlist emails on the same day: whichever is queued second that day is skipped.
--
-- THE ONE SWITCH (run in the Supabase SQL editor; no redeploy needed):
--   turn on : update app.feature_switches set enabled = true  where name = 'wishlist_nudge';
--   turn off: update app.feature_switches set enabled = false where name = 'wishlist_nudge';
-- Turning it off also cancels any nudge still waiting in the queue ("Reminder no longer needed").
-- Nothing is sent until the switch is on AND the notify function has a Resend key.

create table app.feature_switches (
  name text primary key,
  enabled boolean not null default false
);
alter table app.feature_switches enable row level security;
revoke all on app.feature_switches from public, anon, authenticated;
insert into app.feature_switches(name, enabled) values ('wishlist_nudge', false);

create function app.feature_on(p_name text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select s.enabled from app.feature_switches s where s.name = p_name), false);
$$;
revoke all on function app.feature_on(text) from public, anon, authenticated;

-- Exchanges allowed to receive nudges while the switch is off, for a single owner-approved test.
-- Empty by default; only the database owner can add a row.
create table app.wishlist_nudge_test_exchanges (
  exchange_id uuid primary key references app.exchanges(id) on delete cascade
);
alter table app.wishlist_nudge_test_exchanges enable row level security;
revoke all on app.wishlist_nudge_test_exchanges from public, anon, authenticated;

-- Which mark a queued nudge is for (9, 7 or 5 days before). Null for every other delivery,
-- including the organizer's wishlist reminder.
alter table app.deliveries add column reminder_mark smallint
  check (reminder_mark is null or reminder_mark in (5, 7, 9));

-- Organizer reminders and RSVP reminders stay one per person; nudges are one per person per mark.
drop index app.delivery_one_reminder_per_kind;
create unique index delivery_one_reminder_per_kind on app.deliveries(participant_id, kind)
  where kind in ('rsvp_reminder', 'wishlist_reminder') and reminder_mark is null;
create unique index delivery_one_nudge_per_mark on app.deliveries(participant_id, reminder_mark)
  where reminder_mark is not null;

-- Is this participant due for the nudge of this mark right now?
create function app.wishlist_nudge_due(p_id uuid, p_mark smallint) returns boolean
language sql stable set search_path = '' as $$
  select p_mark in (5, 7, 9) and exists(
    select 1 from app.participants p join app.exchanges e on e.id = p.exchange_id
    where p.id = p_id and p.takes_part
      and p.contact_kind = 'email' and p.contact is not null
      and p.claim_code is null and p.token_enc is not null
      and (app.feature_on('wishlist_nudge')
           or exists(select 1 from app.wishlist_nudge_test_exchanges t where t.exchange_id = e.id))
      and not exists(select 1 from app.reminder_opt_out o where o.participant_id = p.id)
      and e.exchange_date = current_date + p_mark
      and not exists(select 1 from app.wish_items w where w.participant_id = p.id)
  );
$$;
revoke all on function app.wishlist_nudge_due(uuid, smallint) from public, anon, authenticated;

-- Did this person already get (or is about to get) a wishlist email today? Used both ways so the
-- organizer reminder and a nudge never both go out on the same day.
create function app.wishlist_email_today(p_id uuid, p_nudges boolean) returns boolean
language sql stable set search_path = '' as $$
  select exists(
    select 1 from app.deliveries d
    where d.participant_id = p_id and d.kind = 'wishlist_reminder'
      and (d.reminder_mark is not null) = p_nudges
      and d.status <> 'failed'
      and (d.status in ('queued','sending')
        or (d.created_at at time zone 'UTC')::date = current_date
        or (d.updated_at at time zone 'UTC')::date = current_date)
  );
$$;
revoke all on function app.wishlist_email_today(uuid, boolean) from public, anon, authenticated;

-- Existing organizer-enabled reminders are queued as before, except that the organizer's
-- wishlist reminder is skipped if a nudge already went to that person today.
create or replace function public.queue_due_reminders() returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare v_count integer; v_nudges integer := 0;
begin
  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
    select p.id,p.exchange_id,k.kind,p.contact_kind,p.contact
    from app.exchange_reminders r
    join app.participants p on p.exchange_id=r.exchange_id
    cross join (values ('rsvp_reminder'),('wishlist_reminder')) k(kind)
    where (r.rsvp or r.wishlist) and app.reminder_due(p.id,k.kind) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind and d.reminder_mark is null)
      and not (k.kind = 'wishlist_reminder' and app.wishlist_email_today(p.id, true))
    order by p.created_at,p.id,k.kind limit 50
    on conflict do nothing;
  get diagnostics v_count=row_count;

  insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact,reminder_mark)
    select p.id,p.exchange_id,'wishlist_reminder',p.contact_kind,p.contact,m.mark
    from app.participants p
    join app.exchanges e on e.id=p.exchange_id
    cross join (values (9::smallint),(7::smallint),(5::smallint)) m(mark)
    where e.exchange_date = current_date + m.mark
      and app.wishlist_nudge_due(p.id, m.mark) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.reminder_mark = m.mark)
      and not app.wishlist_email_today(p.id, false)
    order by p.created_at,p.id limit 50
    on conflict do nothing;
  get diagnostics v_nudges=row_count;
  return v_count+v_nudges;
end;
$$;
revoke all on function public.queue_due_reminders() from public,anon,authenticated;
grant execute on function public.queue_due_reminders() to service_role;

-- Recheck at claim time: a nudge is cancelled if the switch went off, a wish was added,
-- the person opted out, the mark day has passed, or the organizer's reminder already went today.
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
    where d.status='queued' and d.kind in ('rsvp_reminder','wishlist_reminder') and d.reminder_mark is null
      and not app.reminder_due(d.participant_id,d.kind);
  update app.deliveries d set status='failed', error='Reminder no longer needed.', updated_at=now()
    where d.status='queued' and d.reminder_mark is not null
      and (not app.wishlist_nudge_due(d.participant_id, d.reminder_mark) or app.wishlist_email_today(d.participant_id, false));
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
      and (d.kind not in ('rsvp_reminder','wishlist_reminder') or d.reminder_mark is not null or app.reminder_due(p.id,d.kind))
      and (d.reminder_mark is null or (app.wishlist_nudge_due(p.id, d.reminder_mark) and not app.wishlist_email_today(p.id, false)))
    order by d.created_at, d.id limit least(greatest(coalesce(p_limit, 50), 1), 100)
    for update of d, p skip locked
  ), upd as (
    update app.deliveries d set status = 'sending', attempts = d.attempts + 1, updated_at = now()
    from picked where d.id = picked.id
    returning d.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'channel', u.channel, 'to', u.to_contact, 'kind', u.kind,
    'reminder_mark', u.reminder_mark,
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

-- The selection query: who would get a nudge of this mark right now (read-only, for checks).
create function app.wishlist_nudge_candidates(p_mark smallint) returns setof uuid
language sql stable set search_path = '' as $$
  select p.id from app.participants p
  join app.exchanges e on e.id = p.exchange_id
  where e.exchange_date = current_date + p_mark
    and app.wishlist_nudge_due(p.id, p_mark) and app.send_allowed(p.id)
    and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.reminder_mark = p_mark)
    and not app.wishlist_email_today(p.id, false)
  order by p.created_at, p.id;
$$;
revoke all on function app.wishlist_nudge_candidates(smallint) from public, anon, authenticated;

-- Wake the sender hourly when a nudge is due too.
create or replace function app.has_due_reminders() returns boolean
language sql stable set search_path = '' as $$
  select exists(
    select 1 from app.exchange_reminders r
    join app.participants p on p.exchange_id=r.exchange_id
    cross join (values ('rsvp_reminder'),('wishlist_reminder')) k(kind)
    where (r.rsvp or r.wishlist) and app.reminder_due(p.id,k.kind) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind and d.reminder_mark is null)
  ) or exists(
    select 1 from app.participants p join app.exchanges e on e.id=p.exchange_id
    cross join (values (9::smallint),(7::smallint),(5::smallint)) m(mark)
    where e.exchange_date = current_date + m.mark and app.wishlist_nudge_due(p.id, m.mark)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.reminder_mark = m.mark)
  );
$$;
revoke all on function app.has_due_reminders() from public,anon,authenticated;
