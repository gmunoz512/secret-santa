\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema app;
create table app.exchanges(id uuid primary key,status text not null,drawn_at timestamptz);
create table app.participants(id uuid primary key,exchange_id uuid not null references app.exchanges,token_hash text not null unique,is_organizer boolean not null default false);
create table app.assignments(giver_id uuid primary key references app.participants on delete cascade,receiver_id uuid unique references app.participants on delete cascade,exchange_id uuid not null references app.exchanges);
create table app.wish_items(id uuid primary key,participant_id uuid not null references app.participants on delete cascade,title text not null,url text,price text,notes text);
create function app.me(p_token text) returns app.participants language plpgsql stable set search_path = '' as $$
declare p app.participants; begin select * into p from app.participants where token_hash=p_token; if not found then raise exception 'Invalid link'; end if; return p; end; $$;
\ir gift_purchase_marks_candidate.sql
insert into app.exchanges values
 ('00000000-0000-4000-8000-000000000001','drawn','2026-12-01T12:00:00Z'),
 ('00000000-0000-4000-8000-000000000002','drawn','2026-12-01T12:00:00Z');
insert into app.participants values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','a',false),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','b',false),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','org',true),
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','foreign',true);
insert into app.assignments values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001');
insert into app.wish_items values
 ('00000000-0000-4000-8000-000000000101','00000000-0000-4000-8000-000000000012','Blue mug',null,'$12','Blue only'),
 ('00000000-0000-4000-8000-000000000102','00000000-0000-4000-8000-000000000012','Book',null,null,null),
 ('00000000-0000-4000-8000-000000000103','00000000-0000-4000-8000-000000000011','Scarf',null,null,null),
 ('00000000-0000-4000-8000-000000000104','00000000-0000-4000-8000-000000000021','Other exchange item',null,null,null);
do $$
begin
 if has_table_privilege('anon','app.gift_purchase_marks','select') or has_table_privilege('authenticated','app.gift_purchase_marks','select') then raise exception 'Direct mark access'; end if;
end; $$;
set local role anon;
do $$
declare d timestamptz := '2026-12-01T12:00:00Z'; item uuid := '00000000-0000-4000-8000-000000000101'; result jsonb;
begin
 result:=public.set_my_gift_purchase('a',d,item,true,'Blue mug',null,'$12','Blue only');
 if result<>jsonb_build_array(item) then raise exception 'Purchase mark missing'; end if;
 if public.my_gift_purchase_marks('a',d)<>jsonb_build_array(item) then raise exception 'Read failed'; end if;
 if public.my_gift_purchase_marks('b',d)<>'[]'::jsonb or public.my_gift_purchase_marks('org',d)<>'[]'::jsonb then raise exception 'Purchase leaked'; end if;
 begin perform public.set_my_gift_purchase('b',d,item,true,'Blue mug',null,'$12','Blue only'); raise exception 'Recipient wrote own mark'; exception when raise_exception then if sqlerrm <> 'This item is no longer on your assigned wishlist.' then raise; end if; end;
 begin perform public.set_my_gift_purchase('org',d,item,true,'Blue mug',null,'$12','Blue only'); raise exception 'Organizer wrote another mark'; exception when raise_exception then if sqlerrm <> 'This item is no longer on your assigned wishlist.' then raise; end if; end;
 begin perform public.set_my_gift_purchase('a',d,'00000000-0000-4000-8000-000000000104',true,'Other exchange item',null,null,null); raise exception 'Cross-exchange mark admitted'; exception when raise_exception then if sqlerrm <> 'This item is no longer on your assigned wishlist.' then raise; end if; end;
 begin perform public.set_my_gift_purchase('a',d-interval '1 day',item,true,'Blue mug',null,'$12','Blue only'); raise exception 'Stale draw admitted'; exception when raise_exception then if sqlerrm not like 'Your match has changed%' then raise; end if; end;
 begin perform public.set_my_gift_purchase('a',d,item,true,'Wrong title',null,'$12','Blue only'); raise exception 'Stale item admitted'; exception when raise_exception then if sqlerrm not like 'This wishlist item has changed%' then raise; end if; end;
 perform public.set_my_gift_purchase('a',d,item,true,'Blue mug',null,'$12','Blue only');
 if public.set_my_gift_purchase('a',d,item,false,'Blue mug',null,'$12','Blue only')<>'[]'::jsonb then raise exception 'Undo failed'; end if;
 perform public.set_my_gift_purchase('a',d,item,true,'Blue mug',null,'$12','Blue only');
 perform public.set_my_gift_purchase('a',d,'00000000-0000-4000-8000-000000000102',true,'Book',null,null,null);
end; $$;
reset role;
update app.wish_items set title='Green mug' where id='00000000-0000-4000-8000-000000000101';
do $$
declare d timestamptz := '2026-12-01T12:00:00Z';
begin
 if public.my_gift_purchase_marks('a',d)<>jsonb_build_array('00000000-0000-4000-8000-000000000102'::uuid) then raise exception 'Changed item retains visible purchased status'; end if;
 delete from app.wish_items where id='00000000-0000-4000-8000-000000000102';
 if exists(select 1 from app.gift_purchase_marks where wish_id='00000000-0000-4000-8000-000000000102') then raise exception 'Item delete did not cascade'; end if;
 delete from app.assignments where exchange_id='00000000-0000-4000-8000-000000000001';
 if exists(select 1 from app.gift_purchase_marks) then raise exception 'Assignment reset did not cascade'; end if;
 raise notice 'PASS: purchase mark isolation, duplicate/undo, item and draw checks, deletion and reset';
end; $$;
rollback;
