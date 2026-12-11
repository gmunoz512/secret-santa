-- Wishlist nudge: an email reminder for exchange members who still have no wishlist,
-- built but OFF. It reuses the existing opt-in-free-of-surprises machinery: the same
-- 'wishlist_reminder' delivery kind and message, the same one-per-person unique index,
-- the same participant opt-out, the same eligibility recheck at queue and claim time.
--
-- THE ONE SWITCH (run in the Supabase SQL editor; no redeploy needed):
--   turn on : update app.feature_switches set enabled = true  where name = 'wishlist_nudge';
--   turn off: update app.feature_switches set enabled = false where name = 'wishlist_nudge';
-- Turning it off also cancels any nudge still waiting in the queue ("Reminder no longer
-- needed"), because the claim step rechecks app.reminder_due. Nothing is sent until the
-- switch is on AND the notify function has a Resend key (otherwise it is a dry run).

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

-- Same checks as before, plus one extra way to be due: the nudge. A nudge needs a claimed
-- person with an email, no wishes yet, in an exchange dated within the next 21 days, who
-- joined at least 48 hours ago. The exchange_reminders row becomes optional.
create or replace function app.reminder_due(p_id uuid,p_kind text) returns boolean
language sql stable set search_path = '' as $$
 select exists(
  select 1 from app.participants p join app.exchanges e on e.id=p.exchange_id
  left join app.exchange_reminders r on r.exchange_id=e.id
  where p.id=p_id and p.takes_part and p.contact_kind='email' and p.contact is not null
    and p.created_at <= now()-interval '24 hours'
    and not exists(select 1 from app.reminder_opt_out o where o.participant_id=p.id)
    and (
      (p_kind='rsvp_reminder' and coalesce(r.rsvp,false) and not p.is_organizer and p.claim_code is not null and e.status='open'
        and (e.exchange_date is null or e.exchange_date >= current_date)
        and ((e.draw_at > now() and e.draw_at <= now()+interval '48 hours')
          or (e.draw_at is null and e.exchange_date between current_date and current_date+7)))
      or
      (p_kind='wishlist_reminder' and coalesce(r.wishlist,false) and p.claim_code is null and p.token_enc is not null
        and e.exchange_date between current_date and current_date+7
        and not exists(select 1 from app.wish_items w where w.participant_id=p.id))
      or
      (p_kind='wishlist_reminder' and app.feature_on('wishlist_nudge') and p.claim_code is null and p.token_enc is not null
        and p.created_at <= now()-interval '48 hours'
        and e.exchange_date between current_date and current_date+21
        and not exists(select 1 from app.wish_items w where w.participant_id=p.id))
    )
 );
$$;
revoke all on function app.reminder_due(uuid,text) from public,anon,authenticated;

-- The selection query: who a nudge would go to right now. Empty while the switch is off.
create function app.wishlist_nudge_candidates() returns setof uuid
language sql stable set search_path = '' as $$
  select p.id from app.participants p
  where app.feature_on('wishlist_nudge')
    and p.takes_part and p.contact_kind='email' and p.claim_code is null
    and app.reminder_due(p.id,'wishlist_reminder') and app.send_allowed(p.id)
    and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind='wishlist_reminder')
  order by p.created_at,p.id;
$$;
revoke all on function app.wishlist_nudge_candidates() from public,anon,authenticated;

-- Existing organizer-enabled reminders are queued exactly as before; nudges are added
-- only while the switch is on (at most 25 per run, one per person ever).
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
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind)
    order by p.created_at,p.id,k.kind limit 50
    on conflict do nothing;
  get diagnostics v_count=row_count;
  if app.feature_on('wishlist_nudge') then
    insert into app.deliveries(participant_id,exchange_id,kind,channel,to_contact)
      select p.id,p.exchange_id,'wishlist_reminder',p.contact_kind,p.contact
      from app.participants p
      where p.id in (select c from app.wishlist_nudge_candidates() c limit 25)
      on conflict do nothing;
    get diagnostics v_nudges=row_count;
  end if;
  return v_count+v_nudges;
end;
$$;
revoke all on function public.queue_due_reminders() from public,anon,authenticated;
grant execute on function public.queue_due_reminders() to service_role;

-- Wake the sender hourly when a nudge is due too (still false while the switch is off).
create or replace function app.has_due_reminders() returns boolean
language sql stable set search_path = '' as $$
  select exists(
    select 1 from app.exchange_reminders r
    join app.participants p on p.exchange_id=r.exchange_id
    cross join (values ('rsvp_reminder'),('wishlist_reminder')) k(kind)
    where (r.rsvp or r.wishlist) and app.reminder_due(p.id,k.kind) and app.send_allowed(p.id)
      and not exists(select 1 from app.deliveries d where d.participant_id=p.id and d.kind=k.kind)
  ) or exists(select 1 from app.wishlist_nudge_candidates());
$$;
revoke all on function app.has_due_reminders() from public,anon,authenticated;
