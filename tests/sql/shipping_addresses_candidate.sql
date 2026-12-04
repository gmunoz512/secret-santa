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
