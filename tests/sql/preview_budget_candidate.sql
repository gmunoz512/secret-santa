-- Service-only, cross-instance preview admission budget. No client identifiers.
create table app.preview_budget (
  singleton boolean primary key default true check (singleton),
  window_start timestamptz not null,
  used integer not null check (used between 1 and 60)
);
alter table app.preview_budget enable row level security;
revoke all on app.preview_budget from public, anon, authenticated;
grant usage on schema app to service_role;
grant select, insert, update on app.preview_budget to service_role;

create function public.reserve_preview_budget() returns boolean
language plpgsql volatile security invoker set search_path = ''
as $$
declare
  v_window timestamptz := pg_catalog.date_trunc('minute', pg_catalog.statement_timestamp());
  v_admitted boolean;
begin
  insert into app.preview_budget as b (singleton, window_start, used)
  values (true, v_window, 1)
  on conflict (singleton) do update
    set window_start = excluded.window_start,
        used = case when b.window_start < excluded.window_start then 1 else b.used + 1 end
    where b.window_start < excluded.window_start
       or (b.window_start = excluded.window_start and b.used < 60)
  returning true into v_admitted;
  return coalesce(v_admitted, false);
end;
$$;
revoke all on function public.reserve_preview_budget() from public, anon, authenticated;
grant execute on function public.reserve_preview_budget() to service_role;
