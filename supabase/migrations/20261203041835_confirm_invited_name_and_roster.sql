CREATE OR REPLACE FUNCTION public.get_invite(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e app.exchanges;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then return null; end if;
  return jsonb_build_object(
    'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date,
    'message', e.message, 'status', e.status, 'occasion', e.occasion, 'theme', e.theme,
    'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1),
    'people', (select coalesce(jsonb_agg(name order by created_at), '[]'::jsonb)
               from app.participants where exchange_id = e.id and takes_part),
    'roster', (select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'confirmed', p.claim_code is null) order by p.created_at, p.id), '[]'::jsonb)
               from app.participants p where p.exchange_id = e.id and p.takes_part)
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.confirm_invited_name(p_code text, p_name text, p_email text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e app.exchanges;
  p app.participants;
  v_email text := app.normalize_contact('email', p_email);
  v_token text := app.new_token();
begin
  if v_email is null then
    raise exception 'Enter your email to confirm.' using errcode = '22023';
  end if;
  select * into e from app.exchanges where invite_code = lower(btrim(p_code)) for update;
  if not found or e.status <> 'open' then
    raise exception 'This invitation is unavailable or closed. Ask the organizer.' using errcode = 'PT404';
  end if;
  select * into p from app.participants
    where exchange_id = e.id and name = p_name and takes_part and not is_organizer and claim_code is not null
    for update;
  if not found then
    raise exception 'This spot is no longer available. Refresh the list or ask the organizer.' using errcode = 'P0001';
  end if;
  -- Do not override organizer-provided contact details through a general link.
  if (p.contact is not null and (p.contact_kind is distinct from 'email' or lower(p.contact) <> v_email))
     or (p.email is not null and lower(btrim(p.email)) <> v_email) then
    raise exception 'Use the email the organizer saved for you, or ask them for your personal invitation.' using errcode = 'P0001';
  end if;
  update app.participants set token_hash = app.hash_token(v_token), token_enc = app.seal(v_token),
    claim_code = null, contact_kind = 'email', contact = v_email
    where id = p.id and claim_code is not null;
  if not found then raise exception 'This spot has already been confirmed.' using errcode = 'P0001'; end if;
  if not app.enqueue(p.id, 'joined') then raise exception 'Could not prepare your private link. Try again.'; end if;
  return jsonb_build_object('confirmed', true);
end;
$function$
;

revoke all on function public.confirm_invited_name(text,text,text) from public;
grant execute on function public.confirm_invited_name(text,text,text) to anon, authenticated;
