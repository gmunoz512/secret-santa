-- Compact JPEG portraits stay inside the private participant table.
alter table app.participants add column reveal_photo text;
alter table app.participants add constraint participant_reveal_photo_format check (
  reveal_photo is null or (length(reveal_photo) <= 24576 and reveal_photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$')
);
create or replace function public.set_participant_reveal_photo(p_token text, p_id uuid, p_photo text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  target app.participants;
  image_bytes bytea;
begin
  select * into target from app.participants where id = p_id and exchange_id = me.exchange_id;
  if not found then raise exception 'That person is not in this exchange.' using errcode = 'PT404'; end if;
  if not me.is_organizer then
    raise exception 'Only the organizer can change a secret reveal picture.' using errcode = '42501';
  end if;
  if p_photo is not null then
    if length(p_photo) > 24576 or p_photo !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$' then
      raise exception 'Choose a smaller JPEG reveal_photo.' using errcode = '22023';
    end if;
    image_bytes := decode(substring(p_photo from 24), 'base64');
    if length(image_bytes) < 4 or substring(image_bytes from 1 for 3) <> decode('ffd8ff','hex') or substring(image_bytes from length(image_bytes)-1) <> decode('ffd9','hex') then
      raise exception 'Invalid JPEG reveal_photo.' using errcode = '22023';
    end if;
  end if;
  update app.participants set reveal_photo = p_photo where id = target.id and exchange_id = me.exchange_id;
end;
$$;
revoke all on function public.set_participant_reveal_photo(text, uuid, text) from public, anon, authenticated;
grant execute on function public.set_participant_reveal_photo(text, uuid, text) to anon, authenticated;


-- With a target ID: organizer preview within the same exchange.
-- Without a target ID: only the caller's own assigned receiver after the draw.
create or replace function public.get_participant_reveal_photo(p_token text, p_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  result text;
begin
  if p_id is not null then
    if not me.is_organizer then
      raise exception 'Only the organizer can preview secret pictures.' using errcode = '42501';
    end if;
    select p.reveal_photo into result from app.participants p
      where p.id = p_id and p.exchange_id = me.exchange_id;
    if not found then raise exception 'That person is not in this exchange.' using errcode = 'PT404'; end if;
  else
    select p.reveal_photo into result from app.assignments a
      join app.participants p on p.id = a.receiver_id and p.exchange_id = me.exchange_id
      join app.exchanges e on e.id = p.exchange_id and e.status = 'drawn'
      where a.giver_id = me.id;
  end if;
  return result;
end;
$$;
revoke all on function public.get_participant_reveal_photo(text, uuid) from public, anon, authenticated;
grant execute on function public.get_participant_reveal_photo(text, uuid) to anon, authenticated;
