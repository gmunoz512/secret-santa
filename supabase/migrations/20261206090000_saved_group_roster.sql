-- Saved groups, roster read: the client needs the group roster, its
-- exclusions, and how many of last year's pairings would stay blocked,
-- plus a way to tell a group-started exchange from a repeated one.
-- my_saved_groups also gains the last exchange organizer token, so the
-- home card can link at the open exchange instead of starting a second one.
-- No existing table changes, and no existing function changes behaviour.

-- ---------- read one group in full ----------
create function public.get_saved_group(p_group_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g app.saved_groups := app.saved_group(p_group_token);
  src app.exchanges;
begin
  select * into src from app.exchanges where id = g.last_exchange_id;
  return jsonb_build_object(
    'id', g.id, 'token', app.unseal(g.token_enc),
    'name', g.name, 'budget', g.budget, 'theme', g.theme, 'occasion', g.occasion,
    'avoid_previous', g.avoid_previous,
    'last_exchange_id', g.last_exchange_id,
    'last_exchange_name', src.name, 'last_exchange_status', src.status, 'last_exchange_date', src.exchange_date,
    'last_exchange_token', (select app.unseal(p.token_enc) from app.participants p where p.exchange_id = g.last_exchange_id and p.is_organizer),
    'last_started_at', g.last_started_at, 'created_at', g.created_at,
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.name, 'contact_kind', m.contact_kind, 'contact', m.contact,
        'source_participant_id', m.source_participant_id, 'takes_part', m.takes_part,
        'is_organizer', exists(select 1 from app.participants p where p.id = m.source_participant_id and p.is_organizer)
      ) order by m.sort_order, m.created_at, m.id), '[]'::jsonb)
      from app.saved_group_members m where m.group_id = g.id),
    'exclusions', (select coalesce(jsonb_agg(jsonb_build_object('a_member_id', x.a_member_id, 'b_member_id', x.b_member_id)), '[]'::jsonb)
      from app.saved_group_exclusions x where x.group_id = g.id),
    -- Last year's pairings that would stay blocked: both endpoints still in
    -- the roster and taking part. The organizer counts even sitting out,
    -- since start_group_exchange always creates them as the organizer.
    'blocked_pair_count', (select count(*) from app.assignments a
      where a.exchange_id = g.last_exchange_id
        and exists(select 1 from app.saved_group_members m1 join app.participants p1 on p1.id = m1.source_participant_id
          where m1.group_id = g.id and m1.source_participant_id = a.giver_id and (m1.takes_part or p1.is_organizer))
        and exists(select 1 from app.saved_group_members m2 join app.participants p2 on p2.id = m2.source_participant_id
          where m2.group_id = g.id and m2.source_participant_id = a.receiver_id and (m2.takes_part or p2.is_organizer)))
  );
end;
$$;

-- ---------- which group, if any, started this exchange ----------
-- Null when the exchange was not started from a saved group. The repeat
-- panel hides for group-started exchanges, since the import already happened.
create function public.exchange_group(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
begin
  return (
    select jsonb_build_object('id', g.id, 'name', g.name, 'token', app.unseal(g.token_enc))
    from app.saved_groups g where g.last_exchange_id = me.exchange_id
  );
end;
$$;

-- ---------- my_saved_groups, plus the last exchange organizer token ----------
create or replace function public.my_saved_groups(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me app.participants := app.organizer(p_token);
  v_exchange uuid := me.exchange_id;
begin
  return (
    with recursive chain(id) as (
      select v_exchange
      union
      select rr.exchange_id from app.repeat_rules rr join chain c on rr.source_id = c.id
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', g.id, 'token', app.unseal(g.token_enc),
      'name', g.name, 'budget', g.budget, 'theme', g.theme, 'occasion', g.occasion,
      'avoid_previous', g.avoid_previous,
      'last_exchange_id', g.last_exchange_id,
      'last_exchange_name', e.name, 'last_exchange_status', e.status, 'last_exchange_date', e.exchange_date,
      'last_exchange_token', (select app.unseal(p.token_enc) from app.participants p where p.exchange_id = g.last_exchange_id and p.is_organizer),
      'member_count', (select count(*) from app.saved_group_members m where m.group_id = g.id),
      'takes_part_count', (select count(*) from app.saved_group_members m where m.group_id = g.id and m.takes_part),
      'exclusion_count', (select count(*) from app.saved_group_exclusions x where x.group_id = g.id),
      'last_started_at', g.last_started_at, 'created_at', g.created_at
    ) order by g.created_at desc), '[]'::jsonb)
    from app.saved_groups g
    left join app.exchanges e on e.id = g.last_exchange_id
    where g.last_exchange_id in (select id from chain)
  );
end;
$$;

-- ---------- grants ----------
revoke all on function
  public.get_saved_group(text),
  public.exchange_group(text),
  public.my_saved_groups(text)
from public, anon, authenticated;
grant execute on function
  public.get_saved_group(text),
  public.exchange_group(text),
  public.my_saved_groups(text)
to anon, authenticated;
