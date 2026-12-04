// POST { token }  — runs the Secret Santa draw for the organizer's exchange.
// POST { cron: true } — runs every scheduled draw whose time has passed
//   (called each minute by pg_cron; only ever draws exchanges that are due,
//   so it is safe without a secret).
// The draw runs here (server side) so no browser, including the organizer's,
// ever sees the full list of who drew whom.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { DrawError, drawNames, type Exclusion } from "../_shared/draw.ts";
import { drawErrorMessage, runDueDraws, type Rpc } from "../_shared/scheduled.ts";
import { processQueue, providersFromEnv } from "../_shared/notify.ts";

// After a draw the database has queued a "you've been matched" message for
// everyone in it; send them straight away (cron would pick them up anyway).
async function sendQueued(rpc: Rpc) {
  try {
    const site = Deno.env.get("SITE_URL") ?? "https://santaclo.app";
    // eslint-disable-next-line no-console -- the dry-run log is the point
    await processQueue(rpc, providersFromEnv((n) => Deno.env.get(n), fetch, btoa), site, (line) => console.log(line));
  } catch (e) {
    console.error("sending after the draw failed; cron will retry", e);
  }
}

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

  let body: { token?: unknown; cron?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send a JSON body with your link token." }, 400);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const rpc: Rpc = async (fn, args) => {
    const { data, error } = await supabase.rpc(fn, args);
    return { data, error };
  };

  if (body.cron === true) {
    const result = await runDueDraws(rpc);
    if (result.drawn.length) await sendQueued(rpc);
    return json({ ok: true, drawn: result.drawn.length, failed: result.failed.length });
  }

  const token = body.token;
  if (typeof token !== "string" || token.length < 10 || token.length > 100) {
    return json({ error: "This link doesn't match anyone." }, 400);
  }

  const { data, error } = await supabase.rpc("draw_inputs", { p_token: token });
  if (error) return json({ error: error.message }, 400);

  const people = data.people as { id: string; name: string }[];
  const exclusions = data.exclusions as Exclusion[];
  const priorMatches = (data.prior_matches ?? []) as Exclusion[];
  const nameOf = new Map(people.map((p) => [p.id, p.name]));

  let pairs;
  try {
    pairs = drawNames(people.map((p) => p.id), exclusions, Math.random, priorMatches);
  } catch (e) {
    if (e instanceof DrawError) return json({ error: drawErrorMessage(e, nameOf), code: e.code }, 422);
    throw e;
  }

  const { error: saveError } = await supabase.rpc("save_draw", { p_token: token, p_pairs: pairs });
  if (saveError) return json({ error: saveError.message }, 400);
  await sendQueued(rpc);
  return json({ ok: true, count: pairs.length });
});
