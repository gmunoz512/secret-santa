-- Increase only secret reveal pictures to 256 KiB of JPEG bytes.
-- Existing smaller photos and bearer-token authorization remain unchanged.
alter table app.participants drop constraint participant_reveal_photo_format;
alter table app.participants add constraint participant_reveal_photo_format check (
  reveal_photo is null or (length(reveal_photo) <= 349551 and reveal_photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$')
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
    if length(p_photo) > 349551 or p_photo !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$' then
      raise exception 'Choose a smaller JPEG reveal_photo.' using errcode = '22023';
    end if;
    image_bytes := decode(substring(p_photo from 24), 'base64');
    if length(image_bytes) > 262144 or length(image_bytes) < 4 or substring(image_bytes from 1 for 3) <> decode('ffd8ff','hex') or substring(image_bytes from length(image_bytes)-1) <> decode('ffd9','hex') then
      raise exception 'Invalid JPEG reveal_photo.' using errcode = '22023';
    end if;
  end if;
  update app.participants set reveal_photo = p_photo where id = target.id and exchange_id = me.exchange_id;
end;
$$;
revoke all on function public.set_participant_reveal_photo(text, uuid, text) from public, anon, authenticated;
grant execute on function public.set_participant_reveal_photo(text, uuid, text) to anon, authenticated;

