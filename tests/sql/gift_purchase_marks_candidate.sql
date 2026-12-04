-- Candidate: personal purchase marks for the assigned giver only.
-- Deleting an item or assignment (including full reset) cascades its marks.
create table app.gift_purchase_marks (
  giver_id uuid not null references app.assignments(giver_id) on delete cascade,
  wish_id uuid not null references app.wish_items(id) on delete cascade,
  item_version text not null,
  primary key(giver_id,wish_id)
);
alter table app.gift_purchase_marks enable row level security;
revoke all on app.gift_purchase_marks from public,anon,authenticated;
create index gift_purchase_wish_idx on app.gift_purchase_marks(wish_id);

create function app.purchase_item_version(w app.wish_items) returns text
language sql immutable set search_path = '' as $$
  select md5(jsonb_build_array(w.title,w.url,w.price,w.notes)::text);
$$;
revoke all on function app.purchase_item_version(app.wish_items) from public,anon,authenticated;

create function public.my_gift_purchase_marks(p_token text,p_drawn_at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_receiver uuid;
begin
  select a.receiver_id into v_receiver from app.assignments a join app.exchanges e on e.id=a.exchange_id
    where a.giver_id=me.id and a.exchange_id=me.exchange_id and e.status='drawn' and e.drawn_at=p_drawn_at;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  return (select coalesce(jsonb_agg(m.wish_id order by m.wish_id),'[]'::jsonb)
    from app.gift_purchase_marks m join app.wish_items w on w.id=m.wish_id
    where m.giver_id=me.id and w.participant_id=v_receiver and m.item_version=app.purchase_item_version(w));
end;
$$;

create function public.set_my_gift_purchase(p_token text,p_drawn_at timestamptz,p_wish_id uuid,p_purchased boolean,p_title text,p_url text,p_price text,p_notes text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me app.participants := app.me(p_token); v_receiver uuid; w app.wish_items;
begin
  perform 1 from app.exchanges where id=me.exchange_id and status='drawn' and drawn_at=p_drawn_at for share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  select receiver_id into v_receiver from app.assignments where giver_id=me.id and exchange_id=me.exchange_id for key share;
  if not found then raise exception 'Your match has changed or is not ready. Refresh your exchange.'; end if;
  select * into w from app.wish_items where id=p_wish_id and participant_id=v_receiver for share;
  if not found then raise exception 'This item is no longer on your assigned wishlist.'; end if;
  if w.title is distinct from p_title or w.url is distinct from p_url or w.price is distinct from p_price or w.notes is distinct from p_notes
    then raise exception 'This wishlist item has changed. Refresh before marking it.'; end if;
  if p_purchased is true then
    insert into app.gift_purchase_marks(giver_id,wish_id,item_version) values(me.id,w.id,app.purchase_item_version(w))
      on conflict(giver_id,wish_id) do update set item_version=excluded.item_version;
  else
    delete from app.gift_purchase_marks where giver_id=me.id and wish_id=w.id;
  end if;
  return public.my_gift_purchase_marks(p_token,p_drawn_at);
end;
$$;
revoke all on function public.my_gift_purchase_marks(text,timestamptz),public.set_my_gift_purchase(text,timestamptz,uuid,boolean,text,text,text,text) from public,anon,authenticated;
grant execute on function public.my_gift_purchase_marks(text,timestamptz),public.set_my_gift_purchase(text,timestamptz,uuid,boolean,text,text,text,text) to anon,authenticated;
