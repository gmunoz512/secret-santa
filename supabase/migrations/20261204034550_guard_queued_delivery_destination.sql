-- Applied migration: guard queued private-link destinations.
-- Preserves the existing queue API and service-only grants.
-- This protects queued/reclaimed deliveries; it cannot recall a send already in flight.

create or replace function public.claim_deliveries(p_limit integer default 50) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v jsonb;
begin
  update app.deliveries set status = 'failed', error = 'Gave up after 3 tries.', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes' and attempts >= 3;
  update app.deliveries set status = 'queued', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '5 minutes';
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
