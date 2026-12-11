-- Rotate a participant's private link (incident Dec 11: an organizer link was in use on another device).
-- NOT APPLIED. Apply only with the owner's go-ahead.
--
-- public.rotate_my_link(p_token): the holder of a link swaps it for a fresh one. The old link stops
--   working everywhere at once (its hash no longer matches). Returns the new token once.
--   For an organizer whose email matches a verified account, the caller must also be signed in to
--   that account, so a leaked organizer link can't be used to lock the real organizer out.
-- app.rotate_participant_link(p_participant): service-role only (run from SQL by the operator).
--   It rotates the link and queues a 'lost_link' email with the new link to the participant's
--   current contact. Nothing is sent until the notify job runs. Use queue := false to skip the email.
-- Not touched: assignments, wishlists, messages, deliveries history. Device-saved links using the old token
-- open "This link doesn't match anyone" until the person uses the new link.

create or replace function app.rotate_participant_link(p_participant uuid, p_queue boolean default true)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text := app.new_token(); p app.participants;
begin
  select * into strict p from app.participants where id = p_participant for update;
  if p.claim_code is not null then raise exception 'This person has not claimed their spot yet.'; end if;
  update app.participants set token_hash = app.hash_token(v_token), token_enc = app.seal(v_token) where id = p.id;
  if p_queue and p.contact is not null and p.contact_kind is not null then
    insert into app.deliveries(participant_id, exchange_id, kind, channel, to_contact)
      values (p.id, p.exchange_id, 'lost_link', p.contact_kind, p.contact);
  end if;
  return v_token;
end; $$;
revoke all on function app.rotate_participant_link(uuid, boolean) from public, anon, authenticated;

create or replace function public.rotate_my_link(p_token text)
returns text language plpgsql security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_email text;
begin
  if me.is_organizer then
    select u.email into v_email from auth.users u
      where lower(u.email) in (lower(btrim(me.email)), lower(btrim(me.contact))) and u.email_confirmed_at is not null limit 1;
    if v_email is not null and (auth.uid() is null or auth.uid() <> (select id from auth.users where email = v_email)) then
      raise exception 'Sign in to the organizer account to get a new organizer link.' using errcode = '42501';
    end if;
  end if;
  return app.rotate_participant_link(me.id, false);
end; $$;
revoke all on function public.rotate_my_link(text) from public;
grant execute on function public.rotate_my_link(text) to anon, authenticated;
