-- Candidate: late arrivals form a separate draw of at least three confirmed
-- participants. Never change an existing giver, recipient, drawn_at or message.
create table app.late_rounds (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references app.exchanges(id) on delete cascade,
  drawn_at timestamptz
);
alter table app.late_rounds enable row level security;
revoke all on app.late_rounds from public, anon, authenticated;
create unique index late_round_one_pending on app.late_rounds(exchange_id) where drawn_at is null;
create table app.late_round_members (
  round_id uuid not null references app.late_rounds(id) on delete cascade,
  participant_id uuid primary key references app.participants(id) on delete cascade
);
alter table app.late_round_members enable row level security;
revoke all on app.late_round_members from public, anon, authenticated;
create index late_round_members_round_idx on app.late_round_members(round_id);

create function app.lock_late_exchange(p_exchange uuid) returns void
language plpgsql volatile set search_path = '' as $$
declare e app.exchanges;
begin
  select * into e from app.exchanges where id=p_exchange for update;
  if not found or e.status <> 'drawn' or (e.exchange_date is not null and e.exchange_date < current_date) then
    raise exception 'Late invitations are available only after a draw and before the exchange ends.';
  end if;
end;
$$;
revoke all on function app.lock_late_exchange(uuid) from public, anon, authenticated;

create function public.late_round_status(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_id uuid;
begin
  select id into v_id from app.late_rounds where exchange_id=me.exchange_id and drawn_at is null;
  if not found then return null; end if;
  return jsonb_build_object('id',v_id,'member_ids',(select coalesce(jsonb_agg(participant_id order by participant_id),'[]'::jsonb) from app.late_round_members where round_id=v_id));
end;
$$;

create function public.add_late_people(p_token text,p_names text[]) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_round uuid; v_name text; v_person uuid; v_min integer;
begin
  perform app.lock_late_exchange(me.exchange_id);
  select id into v_round from app.late_rounds where exchange_id=me.exchange_id and drawn_at is null;
  v_min := case when v_round is null then 3 else 1 end;
  if p_names is null or cardinality(p_names) not between v_min and 20
    or exists(select 1 from unnest(p_names) n where n is null or char_length(btrim(n)) not between 1 and 60)
    or (select count(distinct lower(btrim(n))) from unnest(p_names) n) <> cardinality(p_names)
    then raise exception 'Enter distinct names, three or more for a new late group, up to 20 at a time.'; end if;
  if exists(
    select 1 from app.participants p where p.exchange_id=me.exchange_id and p.takes_part
      and not exists(select 1 from app.late_round_members m where m.participant_id=p.id and m.round_id=v_round)
      and (not exists(select 1 from app.assignments a where a.exchange_id=me.exchange_id and a.giver_id=p.id)
        or not exists(select 1 from app.assignments a where a.exchange_id=me.exchange_id and a.receiver_id=p.id))
  ) then raise exception 'Existing matches are incomplete. No late invitations were created.'; end if;
  if v_round is null then
    insert into app.late_rounds(exchange_id) values(me.exchange_id) returning id into v_round;
  end if;
  foreach v_name in array p_names loop
    perform app.check_name_free(me.exchange_id,v_name);
    insert into app.participants(exchange_id,name,token_hash,claim_code)
      values(me.exchange_id,btrim(v_name),app.hash_token(app.new_token()),app.unique_code()) returning id into v_person;
    insert into app.late_round_members(round_id,participant_id) values(v_round,v_person);
  end loop;
  return cardinality(p_names);
end;
$$;

create function public.remove_late_pending(p_token text,p_round uuid,p_person uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform app.lock_late_exchange(me.exchange_id);
  if not exists(select 1 from app.late_rounds where id=p_round and exchange_id=me.exchange_id and drawn_at is null)
    or (select count(*) from app.late_round_members where round_id=p_round)<=3
    then raise exception 'Keep at least three people in the late group.'; end if;
  -- A joined participant cannot be removed using this route.
  delete from app.participants p using app.late_round_members m
    where p.id=p_person and p.exchange_id=me.exchange_id and p.claim_code is not null
      and m.participant_id=p.id and m.round_id=p_round
      and not exists(select 1 from app.assignments a where a.giver_id=p.id or a.receiver_id=p.id);
  if not found then raise exception 'Only an unconfirmed late invitation can be removed.'; end if;
end;
$$;

create function public.complete_late_round(p_token text,p_round uuid) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_ids uuid[]; v_n integer;
begin
  perform app.lock_late_exchange(me.exchange_id);
  if not exists(select 1 from app.late_rounds where id=p_round and exchange_id=me.exchange_id and drawn_at is null)
    then raise exception 'This late draw is no longer pending.'; end if;
  perform 1 from app.participants p join app.late_round_members m on m.participant_id=p.id
    where m.round_id=p_round order by p.id for update of p;
  if exists(select 1 from app.late_round_members m join app.participants p on p.id=m.participant_id
    where m.round_id=p_round and (p.exchange_id<>me.exchange_id or not p.takes_part or p.claim_code is not null
      or p.token_enc is null or exists(select 1 from app.assignments a where a.giver_id=p.id or a.receiver_id=p.id)))
    then raise exception 'All late participants must confirm their own invitations first.'; end if;
  select array_agg(participant_id order by gen_random_uuid()) into v_ids from app.late_round_members where round_id=p_round;
  v_n := coalesce(cardinality(v_ids),0);
  if v_n<3 then raise exception 'At least three late participants are required.'; end if;
  -- The random permutation is a single closed cycle; each gives and receives once.
  if exists(select 1 from generate_series(1,v_n) i join app.exclusions e on e.exchange_id=me.exchange_id
    and ((e.a_id=v_ids[i] and e.b_id=v_ids[1+i%v_n]) or (e.b_id=v_ids[i] and e.a_id=v_ids[1+i%v_n])))
    then raise exception 'A restriction prevents this late draw. No existing matches changed.'; end if;
  insert into app.assignments(giver_id,receiver_id,exchange_id)
    select v_ids[i],v_ids[1+i%v_n],me.exchange_id from generate_series(1,v_n) i;
  update app.late_rounds set drawn_at=now() where id=p_round;
  perform app.enqueue(v_id,'match') from unnest(v_ids) v_id;
  return v_n;
end;
$$;
revoke all on function public.late_round_status(text),public.add_late_people(text,text[]),public.remove_late_pending(text,uuid,uuid),public.complete_late_round(text,uuid) from public,anon,authenticated;
grant execute on function public.late_round_status(text),public.add_late_people(text,text[]),public.remove_late_pending(text,uuid,uuid),public.complete_late_round(text,uuid) to anon,authenticated;

-- Existing explicit reset action includes every participant, including late arrivals.
-- Serialize resets with late draws before deleting assignments/messages.
create or replace function public.reset_draw(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform 1 from app.exchanges where id=me.exchange_id for update;
  delete from app.messages m using app.participants p where m.giver_id = p.id and p.exchange_id = me.exchange_id;
  delete from app.assignments where exchange_id = me.exchange_id;
  delete from app.late_rounds where exchange_id=me.exchange_id;
  update app.exchanges set status = 'open', drawn_at = null, draw_at = null, draw_error = null where id = me.exchange_id;
end;
$$;
revoke all on function public.reset_draw(text) from public,anon,authenticated;
grant execute on function public.reset_draw(text) to anon,authenticated;
