-- Account-level removal is reversible and does not delete exchanges or membership.
create table app.account_hidden_exchanges (
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  primary key(user_id, exchange_id)
);
create index account_hidden_exchanges_exchange_idx on app.account_hidden_exchanges(exchange_id);
alter table app.account_hidden_exchanges enable row level security;
revoke all on app.account_hidden_exchanges from public, anon, authenticated;

create or replace function public.set_account_exchange_hidden(p_token text, p_hidden boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := app.account_email();
  v_exchange uuid;
begin
  if v_email is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_token is null or p_hidden is null then return false; end if;
  select p.exchange_id into v_exchange from app.participants p
  where p.token_hash = app.hash_token(p_token)
    and (lower(btrim(p.email)) = v_email or (p.contact_kind = 'email' and lower(btrim(p.contact)) = v_email));
  if not found then return false; end if;
  if p_hidden then
    insert into app.account_hidden_exchanges(user_id, exchange_id) values (auth.uid(), v_exchange) on conflict do nothing;
  else
    delete from app.account_hidden_exchanges where user_id = auth.uid() and exchange_id = v_exchange;
  end if;
  return true;
end;
$$;
revoke all on function public.set_account_exchange_hidden(text, boolean) from public, anon, authenticated;
grant execute on function public.set_account_exchange_hidden(text, boolean) to authenticated;

create or replace function public.my_exchanges() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := app.account_email();
  r record;
  v_token text;
  v_out jsonb := '[]'::jsonb;
begin
  if v_email is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  for r in
    select p.id, p.name, p.claim_code, p.token_enc, e.name as exchange_name
    from app.participants p join app.exchanges e on e.id = p.exchange_id
    where (lower(btrim(p.email)) = v_email
       or (p.contact_kind = 'email' and lower(btrim(p.contact)) = v_email))
      and not exists (select 1 from app.account_hidden_exchanges h where h.user_id = auth.uid() and h.exchange_id = e.id)
    order by p.created_at desc
    limit 50
  loop
    v_token := null;
    if r.claim_code is not null then
      v_token := app.new_token();
      update app.participants
        set token_hash = app.hash_token(v_token), token_enc = app.seal(v_token), claim_code = null
        where id = r.id and claim_code is not null;
      if not found then v_token := null; end if;
    elsif r.token_enc is not null then
      v_token := app.unseal(r.token_enc);
    end if;
    if v_token is not null then
      v_out := v_out || jsonb_build_array(jsonb_build_object('token', v_token, 'name', r.exchange_name, 'me', r.name));
    end if;
  end loop;
  return v_out;
end;
$$;


revoke all on function public.my_exchanges() from public, anon, authenticated;
grant execute on function public.my_exchanges() to authenticated;
