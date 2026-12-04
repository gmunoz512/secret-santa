// POST {}             — sends (or dry-runs) every queued private-link message.
// POST { status: true } — which channels have provider keys: { email, sms }.
// Called by the browser right after an action that queues a message, by the
// draw function after a draw, and every minute by pg_cron as a safety net.
// It only ever processes what the database queued, so it needs no secret.
// Provider keys (RESEND_*, TWILIO_*) live only in this function's secrets.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { processQueue, providersFromEnv, sendingStatus, type Rpc } from "../_shared/notify.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let body: { status?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // An empty body just means "process the queue".
  }
  const providers = providersFromEnv((n) => Deno.env.get(n), fetch, btoa);
  if (body.status === true) return json(sendingStatus(providers));

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const rpc: Rpc = async (fn, args) => {
    const { data, error } = await supabase.rpc(fn, args);
    return { data, error };
  };
  // Existing cron calls this sender. A missing reminder migration must not block normal delivery.
  if (providers.email) {
    const reminders = await rpc("queue_due_reminders");
    if (reminders.error) console.error("Reminder queue unavailable; continuing normal deliveries.");
  }
  const site = Deno.env.get("SITE_URL") ?? "https://santaclo.app";
  // eslint-disable-next-line no-console -- the dry-run log is the point
  const result = await processQueue(rpc, providers, site, (line) => console.log(line));
  return json({ ok: true, ...result, ...sendingStatus(providers) });
});
