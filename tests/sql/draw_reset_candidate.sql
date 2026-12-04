-- Staged release: a reset is atomic, scoped to the organizer's current draw,
-- and never leaves an old queued match notification active.
create function public.reset_draw_checked(p_token text,p_drawn_at timestamptz,p_keep_schedule boolean)
returns void language plpgsql security definer set search_path='' as $$
declare me app.participants:=app.organizer(p_token); e app.exchanges%rowtype;
begin
 select * into strict e from app.exchanges where id=me.exchange_id for update;
 if e.status<>'drawn' or e.drawn_at is null or e.drawn_at is distinct from p_drawn_at then
   raise exception 'This draw changed. Refresh before resetting.';
 end if;
 -- Lock existing notification rows before checking. Claimers skip locked rows.
 perform 1 from app.deliveries where exchange_id=e.id and kind='match' order by id for update;
 if exists(select 1 from app.deliveries where exchange_id=e.id and kind='match' and status='sending') then
   raise exception 'Match messages are being sent. Try resetting after delivery finishes.';
 end if;
 update app.deliveries set status='failed',error='Cancelled because the draw was reset.',updated_at=now()
   where exchange_id=e.id and kind='match' and status='queued';
 delete from app.messages m using app.participants p where m.giver_id=p.id and p.exchange_id=e.id;
 delete from app.assignments where exchange_id=e.id;
 delete from app.late_rounds where exchange_id=e.id;
 update app.exchanges set status='open',drawn_at=null,draw_error=null,
   draw_at=case when p_keep_schedule is true and e.draw_at>now() then e.draw_at else null end where id=e.id;
end;
$$;
revoke all on function public.reset_draw_checked(text,timestamptz,boolean) from public;
grant execute on function public.reset_draw_checked(text,timestamptz,boolean) to anon,authenticated;
-- Existing clients retain their old manual-reset behavior, with the same protections.
create or replace function public.reset_draw(p_token text)
returns void language plpgsql security definer set search_path='' as $$
declare me app.participants:=app.organizer(p_token); v_drawn_at timestamptz;
begin
 select drawn_at into v_drawn_at from app.exchanges where id=me.exchange_id;
 perform public.reset_draw_checked(p_token,v_drawn_at,false);
end;
$$;
