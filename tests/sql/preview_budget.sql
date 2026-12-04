\set ON_ERROR_STOP on
-- Disposable database only; no production quota consumption.
begin;
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema app;
\ir preview_budget_candidate.sql
do $$
begin
  if has_function_privilege('anon','public.reserve_preview_budget()','execute')
     or has_function_privilege('authenticated','public.reserve_preview_budget()','execute')
     or not has_function_privilege('service_role','public.reserve_preview_budget()','execute')
     or has_table_privilege('anon','app.preview_budget','select,insert,update')
     or has_table_privilege('authenticated','app.preview_budget','select,insert,update')
  then raise exception 'Budget privilege regression'; end if;
end;
$$;
set local role service_role;
do $$
begin
  for i in 1..60 loop
    if not public.reserve_preview_budget() then raise exception 'Premature denial at %', i; end if;
  end loop;
  if public.reserve_preview_budget() then raise exception 'Limit exceeded'; end if;
  if (select used from app.preview_budget) <> 60 then raise exception 'Unexpected count'; end if;
  update app.preview_budget set window_start = window_start - interval '1 minute';
  if not public.reserve_preview_budget() then raise exception 'New minute reservation denied'; end if;
  if (select used from app.preview_budget) <> 1 then raise exception 'New minute failed to reset count'; end if;
  update app.preview_budget set window_start = window_start + interval '1 minute';
  if public.reserve_preview_budget() then raise exception 'Older request rewound the budget'; end if;
  raise notice 'PASS: service-only quota, exact cap, reset, monotonic window';
end;
$$;
rollback;
