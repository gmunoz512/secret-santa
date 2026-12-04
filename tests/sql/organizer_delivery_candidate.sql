-- Staged: organizer-only delivery summary and bounded retry of current links.
-- "sent" means accepted by the provider, not inbox delivery or a read receipt.
create function app.current_link_delivery(p_id uuid)
returns app.deliveries language sql stable set search_path='' as $$
 select d.* from app.participants p join app.exchanges e on e.id=p.exchange_id
 join app.deliveries d on d.participant_id=p.id and d.exchange_id=e.id
 where p.id=p_id and d.channel=p.contact_kind and d.to_contact=p.contact
 and d.kind=app.current_kind(p.id)
 and (d.kind<>'match' or d.created_at>=e.drawn_at)
 -- An accepted current link stays accepted even if a later manual resend failed.
 order by case d.status when 'sent' then 0 when 'sending' then 1 when 'queued' then 2 else 3 end,d.created_at desc,d.id desc limit 1
$$;
revoke all on function app.current_link_delivery(uuid) from public,anon,authenticated;

create function public.organizer_delivery_summary(p_token text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me app.participants:=app.organizer(p_token);
begin
 return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'channel',p.contact_kind,
 'status',case when p.contact is null then 'no_contact' else coalesce(d.status,'not_sent') end)
 order by p.created_at,p.id),'[]'::jsonb)
 from app.participants p left join lateral app.current_link_delivery(p.id) d on true
 where p.exchange_id=me.exchange_id);
end;
$$;
revoke all on function public.organizer_delivery_summary(text) from public;
grant execute on function public.organizer_delivery_summary(text) to anon,authenticated;

create function public.retry_unsent_links(p_token text,p_channels text[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare me app.participants:=app.organizer(p_token); p app.participants; d app.deliveries;
 n integer:=0; skipped integer:=0; throttled integer:=0;
begin
 if p_channels is null or cardinality(p_channels) not between 1 and 2
 or exists(select 1 from unnest(p_channels) c where c is null or c not in ('email','sms')) then
 raise exception 'Choose an available delivery channel.';
 end if;
 perform 1 from app.exchanges where id=me.exchange_id for update;
 for p in select * from app.participants where exchange_id=me.exchange_id
   and contact is not null and contact_kind=any(p_channels) order by id for update
 loop
  select * into d from app.current_link_delivery(p.id);
  if d.status in ('sent','queued','sending') or exists(
   select 1 from app.deliveries q where q.participant_id=p.id and q.exchange_id=me.exchange_id
   and q.kind=app.current_kind(p.id) and q.channel=p.contact_kind and q.to_contact=p.contact
   and (q.kind<>'match' or q.created_at >= (select drawn_at from app.exchanges where id=me.exchange_id))
   and q.status in ('queued','sending')) then skipped:=skipped+1;
  elsif not app.send_allowed(p.id) then throttled:=throttled+1;
  elsif app.enqueue(p.id,app.current_kind(p.id)) then n:=n+1;
  end if;
 end loop;
 return jsonb_build_object('queued',n,'skipped',skipped,'throttled',throttled);
end;
$$;
revoke all on function public.retry_unsent_links(text,text[]) from public;
grant execute on function public.retry_unsent_links(text,text[]) to anon,authenticated;

-- Match scoped latest-link lookups and reset locks without scanning delivery history.
create index deliveries_exchange_match_lookup on app.deliveries(exchange_id,id) where kind='match';
create index deliveries_current_link_lookup on app.deliveries(participant_id,kind,channel,created_at desc,id desc);

-- Manual resends remain explicit (including already accepted links), but
-- serialize with reset/draw and do not enqueue a duplicate in-flight link.
create or replace function public.resend_links(p_token text,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me app.participants:=app.organizer(p_token); p app.participants;
 v_queued integer:=0; v_no_contact integer:=0; v_throttled integer:=0; v_pending integer:=0; v_kind text; v_drawn_at timestamptz;
begin
 select drawn_at into v_drawn_at from app.exchanges where id=me.exchange_id for update;
 if not found then raise exception 'This exchange no longer exists.' using errcode='PT404'; end if;
 if p_id is not null and not exists(select 1 from app.participants where id=p_id and exchange_id=me.exchange_id) then
   raise exception 'That person isn''t in this exchange any more.' using errcode='PT404';
 end if;
 for p in select * from app.participants where exchange_id=me.exchange_id and (p_id is null or id=p_id) order by id for update loop
   v_kind:=app.current_kind(p.id);
   if p.contact is null then v_no_contact:=v_no_contact+1;
   elsif exists(select 1 from app.deliveries d where d.participant_id=p.id and d.exchange_id=me.exchange_id
     and d.kind=v_kind and d.channel=p.contact_kind and d.to_contact=p.contact
     and (d.kind<>'match' or d.created_at>=v_drawn_at) and d.status in ('queued','sending')) then v_pending:=v_pending+1;
   elsif not app.send_allowed(p.id) then v_throttled:=v_throttled+1;
   elsif app.enqueue(p.id,v_kind) then v_queued:=v_queued+1;
   end if;
 end loop;
 return jsonb_build_object('queued',v_queued,'no_contact',v_no_contact,'throttled',v_throttled,'pending',v_pending);
end;
$$;
revoke all on function public.resend_links(text,uuid) from public;
grant execute on function public.resend_links(text,uuid) to anon,authenticated;

-- Contact edits must take the exchange lock before reading the participant or
-- deriving which link to send, matching draw/reset/resend lock order.
create or replace function public.set_contact(p_token text,p_id uuid,p_kind text,p_contact text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me app.participants:=app.me(p_token); target app.participants;
 v_contact text:=app.normalize_contact(p_kind,p_contact); v_queued boolean:=false; v_kind text;
begin
 perform 1 from app.exchanges where id=me.exchange_id for update;
 if not found then raise exception 'This exchange no longer exists.' using errcode='PT404'; end if;
 select * into target from app.participants where id=coalesce(p_id,me.id) and exchange_id=me.exchange_id for update;
 if not found then raise exception 'That person isn''t in this exchange any more.' using errcode='PT404'; end if;
 if target.id<>me.id then
   if not me.is_organizer then raise exception 'Only the organizer can do that.' using errcode='42501'; end if;
   if target.claim_code is null then raise exception '% has joined, so only they can change how they get their link.',target.name using errcode='42501'; end if;
 end if;
 update app.participants set contact_kind=case when v_contact is not null then p_kind end,contact=v_contact where id=target.id;
 if v_contact is not null and (v_contact is distinct from target.contact or p_kind is distinct from target.contact_kind) and app.send_allowed(target.id) then
   v_kind:=app.current_kind(target.id);
   v_queued:=app.enqueue(target.id,v_kind);
 end if;
 return jsonb_build_object('contact_kind',case when v_contact is not null then p_kind end,'contact',v_contact,'queued',v_queued);
end;
$$;
