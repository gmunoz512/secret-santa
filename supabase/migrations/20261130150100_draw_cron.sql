-- Scheduled draws: every minute, if any exchange's draw time has passed, poke
-- the `draw` edge function in cron mode. It only ever draws exchanges that are
-- actually due, so the request needs no secret. Draws that failed (too few
-- people, impossible exclusions) retry every 15 minutes instead of every minute.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'santaclaude-due-draws',
  '* * * * *',
  $cron$
  select net.http_post(
    url := 'https://gqpglwvsmyevtdnsvtwi.supabase.co/functions/v1/draw',
    body := '{"cron": true}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 20000
  )
  where exists (select 1 from app.exchanges where status = 'open' and draw_at is not null and draw_at <= now()
                  and (draw_error is null or extract(minute from now())::int % 15 = 0));
  $cron$
);
