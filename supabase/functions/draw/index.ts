// POST { token } — runs the Secret Santa draw for the organizer's exchange.
// The draw runs here (server side) so no browser, including the organizer's,
// ever sees the full list of who drew whom.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { DrawError, drawNames, type Exclusion } from "../_shared/draw.ts";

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

  let token: unknown;
  try {
    ({ token } = await req.json());
  } catch {
    return json({ error: "Send a JSON body with your link token." }, 400);
  }
  if (typeof token !== "string" || token.length < 10 || token.length > 100) {
    return json({ error: "This link doesn't match anyone." }, 400);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data, error } = await supabase.rpc("draw_inputs", { p_token: token });
  if (error) return json({ error: error.message }, 400);

  const people = data.people as { id: string; name: string }[];
  const exclusions = data.exclusions as Exclusion[];
  const nameOf = new Map(people.map((p) => [p.id, p.name]));

  let pairs;
  try {
    pairs = drawNames(people.map((p) => p.id), exclusions);
  } catch (e) {
    if (e instanceof DrawError) {
      let message = e.message;
      if (e.code === "no_options") {
        const names = e.people.map((id) => nameOf.get(id) ?? "Someone").join(" and ");
        message = `${names} can't be matched with anyone because of the exclusions. Remove one of their exclusions and try again.`;
      }
      return json({ error: message, code: e.code }, 422);
    }
    throw e;
  }

  const { error: saveError } = await supabase.rpc("save_draw", { p_token: token, p_pairs: pairs });
  if (saveError) return json({ error: saveError.message }, 400);
  return json({ ok: true, count: pairs.length });
});
