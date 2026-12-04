-- Staged only: recover memberships using current, verified contact identifiers.
-- Existing accounts retain their email/password sign-in; a verified phone is
-- linked to that same account, not a separate identity.
create or replace function app.account_recovery_contacts()
returns table(email text, phone text)
language sql stable set search_path = '' as $$
  select case when u.email_confirmed_at is not null then nullif(lower(btrim(u.email)), '') end,
    case when u.phone_confirmed_at is not null and u.phone ~ '^\+?[1-9][0-9]{7,14}$'
      then '+' || ltrim(u.phone, '+') end
  from auth.users u
  where u.id = auth.uid()
    and coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
    and u.email_confirmed_at is not null
    and lower(btrim(u.email)) = lower(btrim(auth.jwt()->>'email'));
$$;
revoke all on function app.account_recovery_contacts() from public,anon,authenticated;

alter table app.participants add column organizer_account_id uuid references auth.users(id) on delete set null;
alter table app.participants add column account_bound boolean not null default false;
create index participants_organizer_account_idx on app.participants(organizer_account_id) where organizer_account_id is not null;

create or replace function public.my_exchanges() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_email text; v_phone text; r record; v_token text; v_out jsonb := '[]'::jsonb;
begin
  select email,phone into v_email,v_phone from app.account_recovery_contacts();
  if v_email is null then raise exception 'Sign in with a verified email first.' using errcode='42501'; end if;
  for r in
    select p.id,p.name,p.claim_code,p.token_enc,e.name as exchange_name
    from app.participants p join app.exchanges e on e.id=p.exchange_id
    where (p.organizer_account_id=auth.uid() or (not p.account_bound and (lower(btrim(p.email))=v_email or (p.contact_kind='email' and lower(btrim(p.contact))=v_email)
       or (v_phone is not null and p.contact_kind='sms' and p.contact=v_phone))))
      and not exists(select 1 from app.account_hidden_exchanges h where h.user_id=auth.uid() and h.exchange_id=e.id)
    order by p.created_at desc
  loop
    v_token:=null;
    if r.claim_code is not null then
      v_token:=app.new_token();
      update app.participants set token_hash=app.hash_token(v_token),token_enc=app.seal(v_token),claim_code=null
       where id=r.id and claim_code is not null
       and not account_bound and (lower(btrim(email))=v_email or (contact_kind='email' and lower(btrim(contact))=v_email)
          or (v_phone is not null and contact_kind='sms' and contact=v_phone));
      if not found then v_token:=null; end if;
    elsif r.token_enc is not null then
      v_token:=app.unseal(r.token_enc);
    end if;
    if v_token is not null then
      v_out:=v_out||jsonb_build_array(jsonb_build_object('token',v_token,'name',r.exchange_name,'me',r.name));
    end if;
  end loop;
  return v_out;
end;
$$;
revoke all on function public.my_exchanges() from public,anon;
grant execute on function public.my_exchanges() to authenticated;

create or replace function public.set_account_exchange_hidden(p_token text,p_hidden boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_email text; v_phone text; v_exchange uuid;
begin
  select email,phone into v_email,v_phone from app.account_recovery_contacts();
  if v_email is null then raise exception 'Sign in first.' using errcode='42501'; end if;
  if p_token is null or p_hidden is null then return false; end if;
  select p.exchange_id into v_exchange from app.participants p
   where p.token_hash=app.hash_token(p_token)
     and (p.organizer_account_id=auth.uid() or (not p.account_bound and (lower(btrim(p.email))=v_email or (p.contact_kind='email' and lower(btrim(p.contact))=v_email)
       or (v_phone is not null and p.contact_kind='sms' and p.contact=v_phone))));
  if not found then return false; end if;
  if p_hidden then
    insert into app.account_hidden_exchanges(user_id,exchange_id) values(auth.uid(),v_exchange) on conflict do nothing;
  else
    delete from app.account_hidden_exchanges where user_id=auth.uid() and exchange_id=v_exchange;
  end if;
  return true;
end;
$$;
revoke all on function public.set_account_exchange_hidden(text,boolean) from public,anon;
grant execute on function public.set_account_exchange_hidden(text,boolean) to authenticated;

-- Match the exact legacy lookup expressions; account ownership has its own index.
create index participants_legacy_email_lookup on app.participants(lower(btrim(email))) where not account_bound;
create index participants_legacy_contact_email_lookup on app.participants(lower(btrim(contact))) where not account_bound and contact_kind='email';
