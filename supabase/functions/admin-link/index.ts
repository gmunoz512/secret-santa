// POST { email } — sends a Supabase Auth magic link, but only to addresses on
// the admin allowlist (app.admins). Everyone else gets the same "ok" reply and
// no email, so the endpoint never reveals who is an admin and never creates
// accounts for anyone else. Santaclo has no accounts apart from admins.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SITE = Deno.env.get("SITE_URL") ?? "https://santaclo.app";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let email: string;
  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {
    return json({ error: "Send a JSON body." }, 400);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return json({ ok: true });

  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(url, service, { auth: { persistSession: false } });
  const { data: allowed, error } = await db.rpc("admin_email_allowed", { p_email: email });
  if (error) {
    console.error("admin_email_allowed failed", error.message);
    return json({ error: "Couldn't send right now. Try again in a minute." }, 500);
  }
  if (allowed !== true) return json({ ok: true });

  const res = await fetch(`${url}/auth/v1/otp?redirect_to=${encodeURIComponent(`${SITE}/admin/gifts`)}`, {
    method: "POST",
    headers: { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, create_user: true }),
  });
  if (!res.ok) {
    // Same reply as a non-admin address, so the endpoint never confirms who is an admin.
    console.error("auth otp failed", res.status, (await res.text()).slice(0, 300));
  }
  return json({ ok: true });
});
