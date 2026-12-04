-- Candidate: repeat an organizer's completed exchange using fresh invitations.
-- Prior directional assignments are snapshotted privately; no historical match is returned.
create table app.repeat_rules (
  exchange_id uuid primary key references app.exchanges(id) on delete cascade,
  source_id uuid references app.exchanges(id) on delete set null,
  avoid_previous boolean not null default false
);
alter table app.repeat_rules enable row level security;
revoke all on app.repeat_rules from public, anon, authenticated;
create table app.repeat_blocked_pairs (
  exchange_id uuid not null references app.repeat_rules(exchange_id) on delete cascade,
  giver_id uuid not null references app.participants(id) on delete cascade,
  receiver_id uuid not null references app.participants(id) on delete cascade,
  primary key(exchange_id,giver_id,receiver_id),
  check(giver_id <> receiver_id)
);
alter table app.repeat_blocked_pairs enable row level security;
revoke all on app.repeat_blocked_pairs from public, anon, authenticated;

create function public.repeat_exchange_people(p_token text, p_source_token text, p_people uuid[], p_avoid boolean default false)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare
  dest app.participants := app.organizer(p_token);
  src app.participants := app.organizer(p_source_token);
  person app.participants;
  v_new uuid;
  v_map jsonb;
  v_count integer := 0;
begin
  if dest.exchange_id = src.exchange_id then raise exception 'Choose a different exchange.'; end if;
  -- Serialize against draws and other imports. Take locks in consistent order.
  perform 1 from app.exchanges where id in (dest.exchange_id,src.exchange_id) order by id for update;
  perform app.require_open(dest.exchange_id);
  if not exists(select 1 from app.exchanges where id = src.exchange_id and status = 'drawn' and exchange_date < current_date)
    then raise exception 'Choose a completed past exchange.'; end if;
  if exists(select 1 from app.repeat_rules where exchange_id = dest.exchange_id)
    then raise exception 'A previous exchange has already been imported.'; end if;
  if (select count(*) from app.participants where exchange_id = dest.exchange_id) <> 1
    then raise exception 'Import previous participants before inviting new people.'; end if;
  if p_people is null or cardinality(p_people) not between 1 and 99
    or (select count(distinct x) from unnest(p_people) x) <> cardinality(p_people)
    or (select count(*) from app.participants where exchange_id=src.exchange_id and not is_organizer and takes_part and claim_code is null and id=any(p_people)) <> cardinality(p_people)
    then raise exception 'Choose joined participants from the previous exchange.'; end if;
  -- Do not copy contact details, photos, messages, wishes, links or claim codes.
  -- The organizer's membership is already present in the new exchange.
  insert into app.repeat_rules(exchange_id,source_id,avoid_previous)
    values(dest.exchange_id,src.exchange_id,coalesce(p_avoid,false));
  v_map := jsonb_build_object(src.id::text,dest.id::text);
  for person in select * from app.participants where exchange_id=src.exchange_id and id=any(p_people) order by created_at,id loop
    perform app.check_name_free(dest.exchange_id,person.name);
    insert into app.participants(exchange_id,name,token_hash,claim_code)
      values(dest.exchange_id,btrim(person.name),app.hash_token(app.new_token()),app.unique_code()) returning id into v_new;
    v_map := v_map || jsonb_build_object(person.id::text,v_new::text);
    v_count := v_count+1;
  end loop;
  insert into app.repeat_blocked_pairs(exchange_id,giver_id,receiver_id)
    select dest.exchange_id,(v_map->>a.giver_id::text)::uuid,(v_map->>a.receiver_id::text)::uuid
    from app.assignments a where a.exchange_id=src.exchange_id and v_map ? a.giver_id::text and v_map ? a.receiver_id::text;
  return v_count;
end;
$$;

create function public.repeat_exchange_info(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token); v_enabled boolean;
begin
  select avoid_previous into v_enabled from app.repeat_rules where exchange_id=me.exchange_id;
  return jsonb_build_object('imported',found,'avoid_previous',coalesce(v_enabled,false));
end;
$$;

create function public.set_repeat_avoidance(p_token text,p_enabled boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.organizer(p_token);
begin
  perform 1 from app.exchanges where id=me.exchange_id for update;
  perform app.require_open(me.exchange_id);
  update app.repeat_rules set avoid_previous=coalesce(p_enabled,false) where exchange_id=me.exchange_id;
  if not found then raise exception 'Import a previous exchange first.'; end if;
end;
$$;
revoke all on function public.repeat_exchange_people(text,text,uuid[],boolean), public.repeat_exchange_info(text), public.set_repeat_avoidance(text,boolean) from public, anon, authenticated;
grant execute on function public.repeat_exchange_people(text,text,uuid[],boolean), public.repeat_exchange_info(text), public.set_repeat_avoidance(text,boolean) to anon, authenticated;

create or replace function app.draw_inputs_for(p_exchange uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) order by created_at),'[]'::jsonb)
      from app.participants where exchange_id=p_exchange and takes_part),
    'exclusions', (select coalesce(jsonb_agg(jsonb_build_array(a_id,b_id)),'[]'::jsonb)
      from app.exclusions where exchange_id=p_exchange),
    'prior_matches', (select coalesce(jsonb_agg(jsonb_build_array(b.giver_id,b.receiver_id)),'[]'::jsonb)
      from app.repeat_blocked_pairs b join app.repeat_rules rr on rr.exchange_id=b.exchange_id
      where b.exchange_id=p_exchange and rr.avoid_previous)
  );
$$;
revoke all on function app.draw_inputs_for(uuid) from public, anon, authenticated;

create or replace function app.save_pairs(p_exchange uuid, p_pairs jsonb) returns void
language plpgsql volatile set search_path = '' as $$
declare
  v_people uuid[];
  v_givers uuid[];
  v_receivers uuid[];
begin
  perform 1 from app.exchanges where id = p_exchange for update;
  perform app.require_open(p_exchange);
  select coalesce(array_agg(id), '{}') into v_people
    from app.participants where exchange_id = p_exchange and takes_part;
  select coalesce(array_agg((x->>'giver')::uuid), '{}'), coalesce(array_agg((x->>'receiver')::uuid), '{}')
    into v_givers, v_receivers
    from jsonb_array_elements(p_pairs) x;
  if cardinality(v_people) < 3
     or cardinality(v_givers) <> cardinality(v_people)
     or (select count(distinct g) from unnest(v_givers) g) <> cardinality(v_people)
     or (select count(distinct r) from unnest(v_receivers) r) <> cardinality(v_people)
     or not (v_givers <@ v_people and v_receivers <@ v_people)
     or exists (select 1 from unnest(v_givers, v_receivers) as t(g, r) where g = r)
     or exists (select 1 from unnest(v_givers, v_receivers) as t(g, r)
                join app.exclusions e on e.exchange_id = p_exchange
                 and ((e.a_id = t.g and e.b_id = t.r) or (e.b_id = t.g and e.a_id = t.r)))
  then
    raise exception 'The draw result failed validation.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(v_givers, v_receivers) as t(g,r)
    join app.repeat_blocked_pairs b on b.exchange_id = p_exchange and b.giver_id = t.g and b.receiver_id = t.r
    join app.repeat_rules rr on rr.exchange_id = b.exchange_id and rr.avoid_previous
  ) then raise exception 'The draw does not satisfy the previous-match rule. Try drawing again or change the rule.'; end if;
  insert into app.assignments (giver_id, receiver_id, exchange_id)
  select g, r, p_exchange from unnest(v_givers, v_receivers) as t(g, r);
  update app.exchanges set status = 'drawn', drawn_at = now(), draw_error = null where id = p_exchange;
  perform app.enqueue(id, 'match') from app.participants where exchange_id = p_exchange and takes_part;
end;
$$;
revoke all on function app.save_pairs(uuid,jsonb) from public, anon, authenticated;
