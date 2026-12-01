-- Signed-in accounts see the Secret Santas they are part of.
-- public.my_exchanges() returns ONLY the caller's own participant rows: those whose email
-- (the legacy email column, or the email contact set at join/claim) equals the verified
-- email of the signed-in Supabase Auth user. For each it returns the caller's own personal
-- link token (decrypted from token_enc, exactly what a personal link holds) so the app can
-- open their view the normal way. Nothing about other participants, assignments, or other
-- emails is returned; a non-matching or signed-out caller gets an empty list or an error.
-- A spot the organizer added by name with this email and that is still unclaimed is claimed
-- for the caller (same effect as opening the personal invite, without sending anything).

create or replace function app.account_email() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then null
    else nullif(lower(btrim(auth.jwt() ->> 'email')), '')
  end;
$$;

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
    where lower(btrim(p.email)) = v_email
       or (p.contact_kind = 'email' and lower(btrim(p.contact)) = v_email)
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

revoke all on function app.account_email() from public, anon, authenticated;
revoke all on function public.my_exchanges() from public, anon, authenticated;
grant execute on function public.my_exchanges() to authenticated;
