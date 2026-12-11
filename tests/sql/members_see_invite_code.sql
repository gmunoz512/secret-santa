\set ON_ERROR_STOP on
-- Disposable PostgreSQL database only; synthetic data.
begin;
create role anon; create role authenticated;
create schema app;
create table app.exchanges(id uuid primary key, name text, budget text, exchange_date date, message text, status text, drawn_at timestamptz, occasion text, theme text, draw_at timestamptz, draw_error text, invite_code text);
create table app.participants(id uuid primary key, exchange_id uuid, name text, photo text, email text, is_organizer boolean, takes_part boolean, contact_kind text, contact text, claim_code text, token_hash text, token_enc bytea, created_at timestamptz default now());
create table app.assignments(giver_id uuid, receiver_id uuid);
create table app.wish_items(id uuid primary key default gen_random_uuid(), participant_id uuid);
create table app.exclusions(id uuid primary key default gen_random_uuid(), exchange_id uuid, a_id uuid, b_id uuid, created_at timestamptz default now());
create table app.deliveries(id uuid primary key default gen_random_uuid(), participant_id uuid, kind text, channel text, status text, error text, updated_at timestamptz default now(), created_at timestamptz default now());
create function app.hash_token(t text) returns text language sql immutable as $$ select t $$;
create function app.seal(t text) returns bytea language sql as $$ select convert_to(t,'UTF8') $$;
create function app.wishlist(p uuid) returns jsonb language sql as $$ select '[]'::jsonb $$;
create function app.thread(p uuid, w text) returns jsonb language sql as $$ select '[]'::jsonb $$;
\ir ../../supabase/migrations/20261211170000_members_see_invite_code.sql
insert into app.exchanges(id,name,status,invite_code,draw_error) values ('00000000-0000-4000-8000-0000000000e1','Synthetic','drawn','abcd2345','secret draw error');
insert into app.participants(id,exchange_id,name,is_organizer,takes_part,contact_kind,contact,claim_code,token_hash) values
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000000e1','Org',true,true,'email','org@example.com',null,'org-token'),
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000000e1','Mem',false,true,'email','mem@example.com',null,'mem-token'),
 ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-0000000000e1','Other',false,true,'email','other@example.com','CLAIM123','other-token');
insert into app.assignments values ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003');
do $$ declare m jsonb; o jsonb; begin
  m := public.get_my_view('mem-token'); o := public.get_my_view('org-token');
  -- a plain member now gets the public invite code, even after the draw
  if m->'exchange'->>'invite_code' is distinct from 'abcd2345' then raise exception 'member did not get the invite code'; end if;
  if o->'exchange'->>'invite_code' is distinct from 'abcd2345' then raise exception 'organizer lost the invite code'; end if;
  -- organizer-only data stays organizer-only
  if m->'exchange'->'draw_error' <> 'null'::jsonb then raise exception 'member sees draw_error'; end if;
  if o->'exchange'->>'draw_error' is null then raise exception 'organizer lost draw_error'; end if;
  if exists (select 1 from jsonb_array_elements(m->'participants') p where p->>'claim_code' is not null) then raise exception 'member sees claim codes'; end if;
  if exists (select 1 from jsonb_array_elements(m->'participants') p where p->>'id' <> '00000000-0000-4000-8000-000000000002' and p->>'contact' is not null) then raise exception 'member sees others contacts'; end if;
  if m->'exclusions' <> 'null'::jsonb then raise exception 'member sees exclusions'; end if;
  if exists (select 1 from jsonb_array_elements(m->'participants') p where p ? 'delivery' and p->'delivery' <> 'null'::jsonb) then raise exception 'member sees deliveries'; end if;
  -- an unknown token still gets nothing
  if public.get_my_view('nope') is not null then raise exception 'unknown token got a view'; end if;
  -- a member's own view never contains another member's private link or token
  if m::text like '%other-token%' or m::text like '%org-token%' then raise exception 'token leaked in a view'; end if;
end $$;
rollback;
