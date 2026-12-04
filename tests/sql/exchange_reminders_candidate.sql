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
