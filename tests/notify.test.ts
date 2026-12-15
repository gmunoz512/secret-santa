import { describe, expect, it, vi } from "vitest";
import {
  composeMessage, linkFor, messageLines, processQueue, providersFromEnv, redact, sendingStatus, SMS_OPT_OUT,
  type Delivery, type Fetch, type Rpc,
} from "../supabase/functions/_shared/notify";

const SITE = "https://santaclo.app";
const base: Delivery = {
  id: "d1", channel: "email", to: "ana@example.com", kind: "match",
  exchange_name: "Office Party", organizer_name: "German", token: "TOKEN123456789abcdef", claim_code: null,
};
const b64 = (s: string) => Buffer.from(s).toString("base64");
const noEnv = () => undefined;

function fakeRpc(queue: Delivery[]) {
  const finished: Record<string, unknown>[] = [];
  const rpc: Rpc = async (fn, args) => {
    if (fn === "claim_deliveries") return { data: queue.splice(0), error: null };
    if (fn === "finish_delivery") {
      finished.push(args!);
      return { data: null, error: null };
    }
    return { data: null, error: { message: `unexpected ${fn}` } };
  };
  return { rpc, finished };
}

describe("messages", () => {
  it("match message is exactly the agreed text and links directly to the person's private reveal", () => {
    const link = linkFor(base, SITE)!;
    expect(link).toBe(`${SITE}/p/TOKEN123456789abcdef/match`);
    expect(composeMessage(base, link).html).toContain(`href="${link}"`);
    expect(linkFor({...base, kind:"joined"}, SITE)).toBe(`${SITE}/p/TOKEN123456789abcdef`);
    expect(messageLines("match", "Office Party", "German", link).line).toBe(
      `You've been matched in Office Party! Tap to see who you're buying for: ${link}`,
    );
  });
  it("never includes anyone's name but the exchange and organizer (no giftee field exists)", () => {
    const msg = composeMessage(base, linkFor(base, SITE)!);
    expect(Object.keys(base)).not.toContain("giftee");
    expect(msg.text).not.toMatch(/German/); // the match message doesn't even name the organizer
    expect(msg.text).toContain("Office Party");
  });
  it("texts carry the brand and the STOP opt-out", () => {
    const msg = composeMessage({ ...base, channel: "sms", to: "+15552014477" }, linkFor(base, SITE)!);
    expect(msg.text.startsWith("Santaclo: You've been matched in Office Party!")).toBe(true);
    expect(msg.text.endsWith(SMS_OPT_OUT)).toBe(true);
  });
  it("invites use the one-time claim link for people added by name", () => {
    const d = { ...base, kind: "invite" as const, token: null, claim_code: "abc23def" };
    const link = linkFor(d, SITE)!;
    expect(link).toBe(`${SITE}/claim/abc23def`);
    expect(composeMessage(d, link).text).toContain("German added you to Office Party");
  });
  it("escapes exchange names in the email HTML and has a privacy line", () => {
    const msg = composeMessage({ ...base, exchange_name: "<script>x</script>" }, linkFor(base, SITE)!);
    expect(msg.html).not.toContain("<script>");
    expect(msg.text).toContain("only you and the organizer can see it");
  });
  it("redacts private links in logs", () => {
    expect(redact(`go to ${SITE}/p/abc now`, `${SITE}/p/abc`)).toBe("go to [private link] now");
  });
});

describe("private message notifications", () => {
  it("links to the chat and names nobody and no message text", () => {
    const d: Delivery = { ...base, kind: "message" };
    const link = linkFor(d, SITE)!;
    expect(link).toBe(`${SITE}/p/${base.token}/chat`);
    const msg = composeMessage(d, link);
    expect(msg.subject).toBe("New message in Office Party");
    expect(msg.text).toContain("You have a new private message in Office Party");
    expect(msg.text).not.toMatch(/German/);
    expect(msg.html).toContain(">Read the message<");
  });
});

describe("dry run (no keys)", () => {
  it("logs instead of sending and never calls fetch", async () => {
    const fetchFn = vi.fn<Fetch>();
    const providers = providersFromEnv(noEnv, fetchFn, b64);
    expect(sendingStatus(providers)).toEqual({ email: false, sms: false });
    const { rpc, finished } = fakeRpc([base, { ...base, id: "d2", channel: "sms", to: "+15552014477" }]);
    const lines: string[] = [];
    const r = await processQueue(rpc, providers, SITE, (l) => lines.push(l));
    expect(r).toEqual({ sent: 0, failed: 0, dry_run: 2 });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(finished.map((f) => f.p_status)).toEqual(["dry_run", "dry_run"]);
    expect(lines.join("\n")).not.toContain("TOKEN123456789abcdef");
    expect(lines.join("\n")).not.toContain("ana@example.com");
    expect(lines[0]).toContain("[dry run]");
  });
  it("needs every key for a channel before it goes live", () => {
    const env = (n: string) => ({ RESEND_API_KEY: "re_x", TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "t" } as Record<string, string>)[n];
    expect(sendingStatus(providersFromEnv(env, vi.fn<Fetch>(), b64))).toEqual({ email: false, sms: false });
  });
  it("fails a delivery that has no link instead of sending an empty message", async () => {
    const { rpc, finished } = fakeRpc([{ ...base, token: null, claim_code: null }]);
    const r = await processQueue(rpc, providersFromEnv(noEnv, vi.fn<Fetch>(), b64), SITE);
    expect(r.failed).toBe(1);
    expect(finished[0].p_status).toBe("failed");
  });
});

describe("live providers (with a fake fetch; nothing is really sent)", () => {
  const env = (n: string) => ({
    RESEND_API_KEY: "re_test", RESEND_FROM: "Santaclo <hello@example.com>",
    TWILIO_ACCOUNT_SID: "ACtest", TWILIO_AUTH_TOKEN: "secret", TWILIO_FROM: "+15550006666",
  } as Record<string, string>)[n];

  it("calls Resend and Twilio with the right payloads", async () => {
    const calls: { url: string; init: Parameters<Fetch>[1] }[] = [];
    const fetchFn: Fetch = async (url, init) => {
      calls.push({ url, init });
      return { ok: true, status: 200, text: async () => JSON.stringify(url.includes("resend") ? { id: "em_1" } : { sid: "SM1" }) };
    };
    const { rpc, finished } = fakeRpc([base, { ...base, id: "d2", channel: "sms", to: "+15552014477" }]);
    const r = await processQueue(rpc, providersFromEnv(env, fetchFn, b64), SITE);
    expect(r).toEqual({ sent: 2, failed: 0, dry_run: 0 });
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(calls[0].init.headers.Authorization).toBe("Bearer re_test");
    expect(calls[0].init.headers["Idempotency-Key"]).toBe("santaclo-delivery/d1");
    expect(JSON.parse(calls[0].init.body)).toMatchObject({ from: "Santaclo <hello@example.com>", to: ["ana@example.com"], subject: "You've been matched in Office Party" });
    expect(calls[1].url).toBe("https://api.twilio.com/2010-04-01/Accounts/ACtest/Messages.json");
    expect(calls[1].init.headers.Authorization).toBe(`Basic ${b64("ACtest:secret")}`);
    const form = new URLSearchParams(calls[1].init.body);
    expect(form.get("To")).toBe("+15552014477");
    expect(form.get("From")).toBe("+15550006666");
    expect(form.get("Body")).toContain(SMS_OPT_OUT);
    expect(finished.map((f) => [f.p_status, f.p_provider_id])).toEqual([["sent", "em_1"], ["sent", "SM1"]]);
  });
  it("uses the same email idempotency key on a repeated claim, but different keys for distinct deliveries", async () => {
    const keys:string[]=[];
    const fetchFn:Fetch=async (_url,init)=>{keys.push(init.headers["Idempotency-Key"]);return {ok:true,status:200,text:async()=>JSON.stringify({id:"em_1"})};};
    const providers=providersFromEnv(env,fetchFn,b64);
    await processQueue(fakeRpc([base]).rpc,providers,SITE);
    await processQueue(fakeRpc([base,{...base,id:"d2"}]).rpc,providers,SITE);
    expect(keys).toEqual(["santaclo-delivery/d1","santaclo-delivery/d1","santaclo-delivery/d2"]);
  });
  it("never stores or logs untrusted provider error contents",async()=>{
    const fetchFn:Fetch=async()=>({ok:false,status:400,text:async()=>JSON.stringify({message:"Rejected "+base.to+" "+linkFor(base,SITE)+" secret-auth",code:30034})});
    const {rpc,finished}=fakeRpc([base,{...base,id:"d2",channel:"sms",to:"+15552014477"}]);
    const lines:string[]=[];
    await processQueue(rpc,providersFromEnv(env,fetchFn,b64),SITE,l=>lines.push(l));
    const output=JSON.stringify([finished,lines]);
    expect(output).not.toContain(base.to);
    expect(output).not.toContain(base.token);
    expect(output).not.toContain("secret-auth");
    expect(finished.map(f=>f.p_error)).toEqual(["Email provider rejected the request (HTTP 400).","Text provider rejected the request (HTTP 400, code 30034)."]);
  });
  it("records a STOPped number as failed with a plain reason", async () => {
    const fetchFn: Fetch = async () => ({ ok: false, status: 400, text: async () => JSON.stringify({ code: 21610, message: "unsubscribed" }) });
    const { rpc, finished } = fakeRpc([{ ...base, channel: "sms", to: "+15552014477" }]);
    await processQueue(rpc, providersFromEnv(env, fetchFn, b64), SITE);
    expect(finished[0]).toMatchObject({ p_status: "failed", p_error: "This number replied STOP, so texts to it are blocked." });
  });
  it("uses a Messaging Service when TWILIO_FROM is an MG… id", async () => {
    let body = "";
    const fetchFn: Fetch = async (_u, init) => {
      body = init.body;
      return { ok: true, status: 201, text: async () => "{}" };
    };
    const env2 = (n: string) => (n === "TWILIO_FROM" ? "MG123" : env(n));
    const { rpc } = fakeRpc([{ ...base, channel: "sms", to: "+15552014477" }]);
    await processQueue(rpc, providersFromEnv(env2, fetchFn, b64), SITE);
    expect(new URLSearchParams(body).get("MessagingServiceSid")).toBe("MG123");
  });
});


describe("reminder messages", () => {
  it("uses private claim links for RSVP reminders and private exchange links for wishlist reminders", () => {
    const invite: Delivery = {...base,kind:"rsvp_reminder",token:null,claim_code:"synthetic-code"};
    const rsvp = composeMessage(invite,linkFor(invite,SITE)!);
    expect(rsvp.subject).toBe("Reminder: join Office Party");
    expect(rsvp.text).toContain(SITE+"/claim/synthetic-code");
    const wishlistDelivery: Delivery = {...base,kind:"wishlist_reminder"};
    const wishlist = composeMessage(wishlistDelivery,linkFor(wishlistDelivery,SITE)!);
    expect(wishlist.text).toContain("add a few gift ideas");
    expect(wishlist.text).toContain(SITE+"/p/"+base.token+"/gifts");
    expect(wishlist.text).toContain("turn off reminders");
  });
  it("links the empty-wishlist nudges (marks 9, 7, 5) to the Gift Guide through the private link, and the organizer wishlist reminder uses the same Gift Guide link", () => {
    for (const mark of [9, 7, 5]) {
      const nudge: Delivery = { ...base, kind: "wishlist_reminder", reminder_mark: mark };
      expect(linkFor(nudge, SITE)).toBe(`${SITE}/p/${base.token}/gifts`);
      const msg = composeMessage(nudge, linkFor(nudge, SITE)!);
      expect(msg.subject).toBe(`Your wishlist for ${base.exchange_name}`);
      expect(msg.html).toContain(`href="${SITE}/p/${base.token}/gifts"`);
    }
    expect(linkFor({ ...base, kind: "wishlist_reminder", reminder_mark: null }, SITE)).toBe(`${SITE}/p/${base.token}/gifts`);
    expect(composeMessage({ ...base, kind: "wishlist_reminder" }, linkFor(base, SITE)!).html).toContain(">Find gift ideas<");
  });
});
