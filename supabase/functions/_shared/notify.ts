// Private-link messages (email via Resend, texts via Twilio) behind one small
// provider adapter. Pure: the RPC caller, environment and fetch are injected,
// so the same code runs in the edge functions and in the Node tests.
//
// Safety: with no provider keys configured every message is a DRY RUN. It is
// logged (with the private link redacted) and marked `dry_run`; nothing is sent.
// Privacy: a delivery never carries the giftee. The match message only says
// you've been matched and links to your private page.
// No imports, so each function bundle stays small (same masking as contact.ts).
type ContactKind = "email" | "sms";
const maskContact = (c: { kind: ContactKind; value: string }) =>
  c.kind === "sms" ? `•••• ${c.value.slice(-4)}` : `${c.value.slice(0, 1)}•••@${c.value.split("@")[1] ?? ""}`;

export type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;

export type DeliveryKind = "created" | "joined" | "invite" | "match" | "lost_link" | "rsvp_reminder" | "wishlist_reminder" | "message" | "nudge";

/** One queued message, as returned by the service-role RPC claim_deliveries. */
export type Delivery = {
  id: string;
  channel: ContactKind;
  to: string;
  kind: DeliveryKind;
  exchange_name: string;
  organizer_name: string | null;
  /** The person's private link token (null if they haven't got one yet). */
  token: string | null;
  /** One-time personal invite code for people the organizer added by name. */
  claim_code: string | null;
  /** Set (9, 7 or 5) only on the empty-wishlist nudges; their link remembers the exchange, then opens the Gift Guide. */
  reminder_mark?: number | null;
};

export type Message = { subject: string; text: string; html: string; link: string };

export const SMS_OPT_OUT = "Reply STOP to opt out.";

export function linkFor(d: Pick<Delivery, "token" | "claim_code"> & Partial<Pick<Delivery, "kind" | "reminder_mark">>, site: string): string | null {
  const base = site.replace(/\/+$/, "");
  if (d.token && d.kind === "wishlist_reminder") return `${base}/p/${d.token}/gifts`;
  if (d.token && d.kind === "message") return `${base}/p/${d.token}/chat`;
  if (d.token) return `${base}/p/${d.token}${d.kind === "match" ? "/match" : ""}`;
  if (d.claim_code) return `${base}/claim/${d.claim_code}`;
  return null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The words of each message. Exchange and organizer names are the only names ever used. */
export function messageLines(kind: DeliveryKind, exchange: string, organizer: string | null, link: string): { subject: string; line: string; button: string } {
  switch (kind) {
    case "match":
      return { subject: `You've been matched in ${exchange}`, line: `You've been matched in ${exchange}! Tap to see who you're buying for: ${link}`, button: "See who you're buying for" };
    case "invite":
      return {
        subject: `You're invited to ${exchange}`,
        line: `${organizer ? `${organizer} added you` : "You've been added"} to ${exchange} on Santaclo. Tap to join and make your wishlist: ${link}`,
        button: "Join the exchange",
      };
    case "joined":
      return { subject: `You're in ${exchange}`, line: `You're in ${exchange}! Here's your private Santaclo link. Keep it to yourself: ${link}`, button: "Open my exchange" };
    case "created":
      return { subject: `${exchange} is ready`, line: `${exchange} is ready on Santaclo. Your private organizer link (keep it to yourself): ${link}`, button: "Open my exchange" };
    case "rsvp_reminder":
      return { subject: `Reminder: join ${exchange}`, line: `A little reminder to confirm your spot in ${exchange}. Open your private invitation when you’re ready: ${link}`, button: "Confirm my spot" };
    case "wishlist_reminder":
      return { subject: `Your wishlist for ${exchange}`, line: `A little reminder to add a few gift ideas to your wishlist for ${exchange}: ${link}`, button: "Find gift ideas" };
    case "message":
      return { subject: `New message in ${exchange}`, line: `You have a new private message in ${exchange}. Tap to read it: ${link}`, button: "Read the message" };
    case "nudge":
      return { subject: "Your Santa needs a little help", line: `Your organizer gave you a nudge. Your wishlist for ${exchange} is still empty. Add a few gift ideas, or just tell your Santa what you are into. It takes about a minute: ${link}`, button: "Add wishlist or interests" };
    case "lost_link":
      return { subject: `Your link for ${exchange}`, line: `Here's your private Santaclo link for ${exchange}: ${link}`, button: "Open my exchange" };
  }
}

export function composeMessage(d: Delivery, link: string): Message {
  const { subject, line, button } = messageLines(d.kind, d.exchange_name, d.organizer_name, link);
  if (d.channel === "sms") return { subject, text: `Santaclo: ${line} ${SMS_OPT_OUT}`, html: "", link };
  const privacy = "You're getting this because this address was added to a Santaclo gift exchange. We use it to send your private links and exchange reminders, and only you and the organizer can see it. Not you? Just ignore this email. You can turn off reminders from your exchange details.";
  const text = `${line}\n\nThis link is private to you, so please don't forward it.\n\n${privacy}`;
  const lead = esc(line.slice(0, line.lastIndexOf(link)).replace(/[:\s]+$/, "."));
  const html = `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:24px;color:#1f2a22;background:#f5efe4">
<p style="font-size:22px;color:#1f3d2b;margin:0 0 16px">Santaclo</p>
<p style="font-size:17px;line-height:1.5;margin:0 0 20px">${lead}</p>
<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#9b1c1f;color:#fff8ef;padding:12px 22px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold">${esc(button)}</a></p>
<p style="font-size:13px;color:#6b6f63;font-family:Arial,sans-serif;margin:0 0 8px">This link is private to you, so please don't forward it. If the button doesn't work, paste this into your browser:<br>${esc(link)}</p>
<p style="font-size:12px;color:#6b6f63;font-family:Arial,sans-serif;margin:16px 0 0">${esc(privacy)}</p></div>`;
  return { subject, text, html, link };
}

/** Logs must never contain the private link itself. */
export const redact = (s: string, link: string) => s.split(link).join("[private link]");

// ---------- providers ----------

type SendResult = { ok: true; id: string | null } | { ok: false; error: string };
interface Provider {
  readonly channel: ContactKind;
  readonly name: string;
  send(to: string, msg: Message, deliveryId: string): Promise<SendResult>;
}
export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;
export type Env = (name: string) => string | undefined;

async function body(res: { text(): Promise<string> }): Promise<Record<string, unknown>> {
  try {
    return JSON.parse(await res.text());
  } catch {
    return {};
  }
}

function resendProvider(apiKey: string, from: string, fetchFn: Fetch): Provider {
  return {
    channel: "email",
    name: "resend",
    async send(to, msg, deliveryId) {
      const res = await fetchFn("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `santaclo-delivery/${deliveryId}` },
        body: JSON.stringify({ from, to: [to], subject: msg.subject, text: msg.text, html: msg.html }),
      });
      const data = await body(res);
      if (res.ok) return { ok: true, id: typeof data.id === "string" ? data.id : null };
      return { ok: false, error: res.status === 401 || res.status === 403 ? "Email provider rejected credentials or sender permissions." : res.status === 429 ? "Email provider rate limit reached." : `Email provider rejected the request (HTTP ${res.status}).` };
    },
  };
}

function twilioProvider(sid: string, authToken: string, from: string, fetchFn: Fetch, b64: (s: string) => string): Provider {
  return {
    channel: "sms",
    name: "twilio",
    async send(to, msg) {
      const form = new URLSearchParams({ To: to, Body: msg.text });
      if (from.startsWith("MG")) form.set("MessagingServiceSid", from);
      else form.set("From", from);
      const res = await fetchFn(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${b64(`${sid}:${authToken}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const data = await body(res);
      if (res.ok) return { ok: true, id: typeof data.sid === "string" ? data.sid : null };
      if (data.code === 21610) return { ok: false, error: "This number replied STOP, so texts to it are blocked." };
      if (data.code === 21211 || data.code === 21614) return { ok: false, error: "That number can't receive texts." };
      const code = typeof data.code === "number" && Number.isSafeInteger(data.code) ? `, code ${data.code}` : "";
      return { ok: false, error: `Text provider rejected the request (HTTP ${res.status}${code}).` };
    },
  };
}

export type Providers = { email: Provider | null; sms: Provider | null };

/** Real providers only when every key for that channel is set; otherwise null = dry run. */
export function providersFromEnv(env: Env, fetchFn: Fetch, b64: (s: string) => string): Providers {
  const k = (n: string) => env(n)?.trim() || null;
  const resendKey = k("RESEND_API_KEY"), resendFrom = k("RESEND_FROM");
  const sid = k("TWILIO_ACCOUNT_SID"), auth = k("TWILIO_AUTH_TOKEN"), twFrom = k("TWILIO_FROM");
  return {
    email: resendKey && resendFrom ? resendProvider(resendKey, resendFrom, fetchFn) : null,
    sms: sid && auth && twFrom ? twilioProvider(sid, auth, twFrom, fetchFn, b64) : null,
  };
}

export const sendingStatus = (p: Providers) => ({ email: !!p.email, sms: !!p.sms });

// ---------- queue ----------

export type QueueResult = { sent: number; failed: number; dry_run: number };

/** Claims queued deliveries, sends (or dry-runs) each one, and records the outcome. */
export async function processQueue(rpc: Rpc, providers: Providers, site: string, log: (line: string) => void = () => {}, limit = 50): Promise<QueueResult> {
  const result: QueueResult = { sent: 0, failed: 0, dry_run: 0 };
  const claimed = await rpc("claim_deliveries", { p_limit: limit });
  if (claimed.error) throw new Error(claimed.error.message);
  for (const d of (claimed.data as Delivery[] | null) ?? []) {
    const finish = (status: "sent" | "failed" | "dry_run", error: string | null = null, providerId: string | null = null) =>
      rpc("finish_delivery", { p_id: d.id, p_status: status, p_error: error, p_provider_id: providerId });
    const who = maskContact({ kind: d.channel, value: d.to });
    const link = linkFor(d, site);
    if (!link) {
      await finish("failed", "No private link on file yet.");
      result.failed++;
      continue;
    }
    const msg = composeMessage(d, link);
    const provider = d.channel === "email" ? providers.email : providers.sms;
    if (!provider) {
      log(`[dry run] ${d.channel} ${d.kind} to ${who}: provider not configured`);
      await finish("dry_run");
      result.dry_run++;
      continue;
    }
    let r: SendResult;
    try {
      r = await provider.send(d.to, msg, d.id);
    } catch {
      r = { ok: false, error: "Couldn't reach the provider." };
    }
    if (r.ok) {
      await finish("sent", null, r.id);
      result.sent++;
    } else {
      log(`[failed] ${d.channel} ${d.kind} to ${who}: ${r.error}`);
      await finish("failed", r.error.slice(0, 300));
      result.failed++;
    }
  }
  return result;
}
