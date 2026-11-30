-- Not-found errors return HTTP 404 instead of 500 (PostgREST 'PTxxx' codes).

create or replace function app.me(p_token text) returns app.participants
language plpgsql stable set search_path = '' as $$
declare r app.participants;
begin
  select * into r from app.participants where token_hash = app.hash_token(p_token);
  if not found then
    raise exception 'This link doesn''t match anyone. Check you copied the whole link.' using errcode = 'PT404';
  end if;
  return r;
end;
$$;

create or replace function public.get_invite(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    raise exception 'This invite link isn''t valid. Ask the organizer to send it again.' using errcode = 'PT404';
  end if;
  return jsonb_build_object(
    'name', e.name, 'budget', e.budget, 'exchange_date', e.exchange_date,
    'message', e.message, 'status', e.status,
    'organizer_name', (select name from app.participants where exchange_id = e.id and is_organizer limit 1),
    'people', (select coalesce(jsonb_agg(name order by created_at), '[]'::jsonb)
               from app.participants where exchange_id = e.id and takes_part)
  );
end;
$$;

create or replace function public.join_exchange(p_code text, p_name text, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  e app.exchanges;
  v_token text := app.new_token();
begin
  select * into e from app.exchanges where invite_code = lower(btrim(p_code));
  if not found then
    raise exception 'This invite link isn''t valid. Ask the organizer to send it again.' using errcode = 'PT404';
  end if;
  if e.status <> 'open' then
    raise exception 'Names for this exchange have already been drawn, so it''s closed to new people. Ask the organizer to reset the draw.' using errcode = 'P0001';
  end if;
  if (select count(*) from app.participants where exchange_id = e.id) >= 100 then
    raise exception 'This exchange is full (100 people).' using errcode = 'P0001';
  end if;
  if exists (select 1 from app.participants where exchange_id = e.id and lower(btrim(name)) = lower(btrim(p_name))) then
    raise exception 'Someone called % has already joined. Add a last initial so people can tell you apart.', btrim(p_name) using errcode = '23505';
  end if;
  insert into app.participants (exchange_id, name, email, token_hash)
  values (e.id, btrim(p_name), lower(app.clean(p_email)), app.hash_token(v_token));
  return jsonb_build_object('token', v_token);
end;
$$;

create or replace function public.save_wish_item(p_token text, p_id uuid, p_title text, p_url text, p_price text, p_notes text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_url text := app.clean(p_url);
  v_id uuid;
begin
  if v_url is not null and v_url !~* '^https?://' then
    v_url := 'https://' || v_url;
  end if;
  if p_id is null then
    if (select count(*) from app.wish_items where participant_id = me.id) >= 30 then
      raise exception 'Wishlists can hold up to 30 items.' using errcode = 'P0001';
    end if;
    insert into app.wish_items (participant_id, title, url, price, notes)
    values (me.id, btrim(p_title), v_url, app.clean(p_price), app.clean(p_notes))
    returning id into v_id;
  else
    update app.wish_items set title = btrim(p_title), url = v_url, price = app.clean(p_price), notes = app.clean(p_notes)
    where id = p_id and participant_id = me.id
    returning id into v_id;
    if v_id is null then
      raise exception 'That wishlist item no longer exists.' using errcode = 'PT404';
    end if;
  end if;
  return jsonb_build_object('id', v_id);
end;
$$;
