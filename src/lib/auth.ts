// Optional accounts (Supabase Auth over plain fetch, no SDK). An account only
// remembers which private links are yours so they follow you to any device;
// every exchange still works without one. Email magic links work today;
// Google and Apple turn on by themselves once they're enabled in Supabase.
import { useEffect, useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "../config";
import { api, friendly } from "./api";
import { listSaved, remember, setDisplayName, getDisplayName } from "./saved";

const KEY = "santaclaude:session";
const CHANGE = "santaclaude:auth-change";

export type Session = { access_token: string; refresh_token: string; expires_at: number; email: string; name: string };
export type Providers = { email: boolean; google: boolean; apple: boolean };

const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(s: Session | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CHANGE));
}

function decodeJwt(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(part))));
  } catch {
    return {};
  }
}

function sessionFrom(access: string, refresh: string, expiresIn: number): Session {
  const claims = decodeJwt(access);
  const meta = (claims.user_metadata ?? {}) as Record<string, string>;
  return {
    access_token: access,
    refresh_token: refresh,
    expires_at: Date.now() + expiresIn * 1000,
    email: String(claims.email ?? ""),
    name: meta.full_name ?? meta.name ?? "",
  };
}

export function useSession(): Session | null {
  const [s, setS] = useState(readSession);
  useEffect(() => {
    const on = () => setS(readSession());
    window.addEventListener(CHANGE, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(CHANGE, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  return s;
}

let providersCache: Promise<Providers> | null = null;
/** Which sign-in methods are switched on in Supabase right now. */
export function getProviders(): Promise<Providers> {
  providersCache ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers })
    .then((r) => r.json())
    .then((d) => ({ email: !!d.external?.email, google: !!d.external?.google, apple: !!d.external?.apple }))
    .catch(() => ({ email: true, google: false, apple: false }));
  return providersCache;
}

export function useProviders(): Providers | null {
  const [p, setP] = useState<Providers | null>(null);
  useEffect(() => {
    let live = true;
    getProviders().then((v) => live && setP(v));
    return () => {
      live = false;
    };
  }, []);
  return p;
}

const redirectUrl = () => `${location.origin}/welcome?signed_in=1`;

/** Sends a one-tap sign-in link (creates the account on first use). */
export async function sendMagicLink(email: string): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectUrl())}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email: email.trim(), create_user: true }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    const msg: string = d.msg ?? d.error_description ?? d.message ?? "";
    if (/rate limit|security purposes/i.test(msg)) throw new Error("Too many sign-in emails just now. Wait a minute and try again.");
    if (/not authorized/i.test(msg)) throw new Error("Email sign-in isn't fully switched on yet (the app's email sender is still being set up). You can carry on without an account.");
    throw new Error(friendly(msg));
  }
}

/** Signs in with the 6-digit code from the email instead of the link. */
export async function verifyCode(email: string, code: string): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST",
    headers,
    body: JSON.stringify({ type: "email", email: email.trim(), token: code.trim() }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.access_token) throw new Error("That code didn't work. Check it, or request a new email.");
  await finishSignIn(sessionFrom(d.access_token, d.refresh_token, d.expires_in ?? 3600));
}

export function oauthUrl(provider: "google" | "apple"): string {
  return `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectUrl())}`;
}

/** Picks up a session from a magic-link / OAuth redirect (#access_token=…). Call once on boot. */
export async function consumeRedirect(): Promise<boolean> {
  if (!location.hash.includes("access_token=")) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  const access = p.get("access_token");
  const refresh = p.get("refresh_token");
  history.replaceState(null, "", location.pathname + location.search);
  if (!access || !refresh) return false;
  await finishSignIn(sessionFrom(access, refresh, Number(p.get("expires_in") ?? 3600)));
  return true;
}

/** Links this device's exchanges to the account, then pulls in the account's others. */
async function finishSignIn(s: Session) {
  writeSession(s);
  if (s.name && !getDisplayName()) setDisplayName(s.name);
  await syncAccount();
}

export async function syncAccount(): Promise<void> {
  const s = await freshSession();
  if (!s) return;
  try {
    const local = listSaved().map((x) => x.token);
    if (local.length) await api.linkAccount(s.access_token, local);
    const links = await api.accountLinks(s.access_token);
    const known = new Set(local);
    for (const l of links) if (!known.has(l.token)) remember({ token: l.token, name: "", me: "" });
  } catch {
    // Offline or token expired mid-way: the next sync catches up.
  }
}

/** Remembers one more private link on the account (after joining or creating). */
export async function linkToken(token: string): Promise<void> {
  const s = await freshSession();
  if (s) await api.linkAccount(s.access_token, [token]).catch(() => {});
}

async function freshSession(): Promise<Session | null> {
  const s = readSession();
  if (!s) return null;
  if (s.expires_at - Date.now() > 60_000) return s;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers,
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  }).catch(() => null);
  if (!res) return s; // offline: keep the old one for now
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.access_token) {
    writeSession(null);
    return null;
  }
  const next = sessionFrom(d.access_token, d.refresh_token, d.expires_in ?? 3600);
  writeSession(next);
  return next;
}

export async function signOut(): Promise<void> {
  const s = readSession();
  writeSession(null);
  if (s) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: { ...headers, Authorization: `Bearer ${s.access_token}` },
    }).catch(() => {});
  }
}
