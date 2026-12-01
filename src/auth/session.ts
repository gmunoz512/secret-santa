// Email sign-in (Supabase Auth, plain fetch, no SDK). Anyone can sign in by email;
// an account is just an email + a session on this device. Admin rights come only from the
// server (app.admins + RLS); the browser merely asks admin_check().
import { SUPABASE_KEY, SUPABASE_URL } from "../config";

export const SESSION_KEY = "santaclo:session";
const KEY = SESSION_KEY;
const VERIFIER_KEY = "santaclo:email-verifier";
const changed = () => window.dispatchEvent(new Event("santaclo:auth"));
type Session = { access_token: string; refresh_token: string; expires_at: number };

export class AdminError extends Error {}

function read(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return s && typeof s.access_token === "string" && typeof s.refresh_token === "string" ? s : null;
  } catch {
    return null;
  }
}
function save(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
  changed();
}
export function isSignedIn(): boolean {
  return read() !== null;
}
/** The signed-in email (from the token), or null. */
export function signedInEmail(): string | null {
  const s = read();
  if (!s) return null;
  try {
    return JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email ?? null;
  } catch {
    return null;
  }
}
export function signOut() {
  const s = read();
  localStorage.removeItem(KEY);
  changed();
  if (s) void fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => undefined);
}

async function auth<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) throw new AdminError("Too many sign-in emails were sent in the last hour. Try again later.");
    throw new AdminError(data?.msg ?? data?.error_description ?? data?.message ?? "That didn't work. Ask for a new code.");
  }
  return data as T;
}

type TokenReply = { access_token: string; refresh_token: string; expires_in: number };
const toSession = (t: TokenReply): Session => ({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Date.now() + t.expires_in * 1000 });

/** The email link can only finish in a browser holding this request's PKCE verifier. */
export async function sendSignInEmail(email: string): Promise<void> {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const query = new URLSearchParams({ redirect_to: new URL("/signin", location.origin).href });
  await auth(`otp?${query}`, {
    email: email.trim().toLowerCase(),
    create_user: true,
    code_challenge: challenge,
    code_challenge_method: "s256",
  });
  localStorage.setItem(VERIFIER_KEY, verifier);
}

async function exchangeEmailCode(code: string): Promise<void> {
  const verifier = localStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new AdminError("Open the email link in the browser where you requested it, or request a new email here.");
  const reply = await auth<TokenReply>("token?grant_type=pkce", { auth_code: code, code_verifier: verifier });
  save(toSession(reply));
  if (localStorage.getItem(VERIFIER_KEY) === verifier) localStorage.removeItem(VERIFIER_KEY);
}

function emailCallback(url: URL) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  return {
    code: url.searchParams.get("code"),
    error: url.searchParams.get("error_code") ?? fragment.get("error_code"),
  };
}

export function isEmailSignInReturn(url = new URL(location.href)): boolean {
  const { code, error } = emailCallback(url);
  return !!(code || error);
}

/** Supabase may use the configured home URL if the explicit redirect is missing from its allowlist. */
export function routeEmailSignIn(): void {
  if (location.pathname !== "/") return;
  const url = new URL(location.href);
  if (isEmailSignInReturn(url)) history.replaceState(history.state, "", `/signin${url.search}${url.hash}`);
}

/** Clear a one-time return value from the address before completing it. */
export function finishEmailSignIn(): Promise<void> | null {
  const { code, error } = emailCallback(new URL(location.href));
  if (!code && !error) return null;
  history.replaceState(history.state, "", location.pathname);
  if (error) return Promise.reject(new AdminError(
    error === "otp_expired"
      ? "That sign-in link has expired or was already used. Request a new sign-in email."
      : "That sign-in link didn't work. Request a new sign-in email.",
  ));
  return code ? exchangeEmailCode(code) : null;
}

/** Signs in with the 6-digit code from the email. */
export async function verifyCode(email: string, code: string): Promise<void> {
  const token = code.replace(/\s/g, "");
  if (!/^\d{6,10}$/.test(token)) throw new AdminError("Enter the 6-digit code from the email.");
  let t: TokenReply;
  try {
    t = await auth<TokenReply>("verify", { type: "email", email: email.trim().toLowerCase(), token });
  } catch {
    t = await auth<TokenReply>("verify", { type: "signup", email: email.trim().toLowerCase(), token });
  }
  save(toSession(t));
  localStorage.removeItem(VERIFIER_KEY);
}

/**
 * Signs in from what the email gave you: the link itself (…/auth/v1/verify?token=…&type=…),
 * or the address you landed on after opening it (…#access_token=…&refresh_token=…).
 */
export async function signInFrom(pasted: string): Promise<void> {
  const text = pasted.trim();
  const hash = new URLSearchParams(text.includes("#") ? text.slice(text.indexOf("#") + 1) : "");
  if (hash.get("access_token") && hash.get("refresh_token")) {
    save({ access_token: hash.get("access_token")!, refresh_token: hash.get("refresh_token")!, expires_at: Date.now() + Number(hash.get("expires_in") ?? 3600) * 1000 });
    return;
  }
  if (hash.get("error_description")) throw new AdminError(`${hash.get("error_description")}. Ask for a new link.`);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new AdminError("Paste the whole link from the email.");
  }
  const { code } = emailCallback(url);
  if (code && url.origin === location.origin && ["/", "/signin"].includes(url.pathname)) {
    await exchangeEmailCode(code);
    return;
  }
  const token = url.searchParams.get("token");
  const type = url.searchParams.get("type") ?? "magiclink";
  if (!token || !["magiclink", "signup", "email"].includes(type)) throw new AdminError("That isn't a Santaclo sign-in link. Paste the link from the email.");
  save(toSession(await auth<TokenReply>("verify", { type, token_hash: token })));
}

/** A fresh access token, refreshing it when it's about to expire; null when signed out. */
export async function accessToken(): Promise<string | null> {
  const s = read();
  if (!s) return null;
  if (s.expires_at - Date.now() > 60_000) return s.access_token;
  try {
    const t = await auth<TokenReply>("token?grant_type=refresh_token", { refresh_token: s.refresh_token });
    save(toSession(t));
    return t.access_token;
  } catch {
    localStorage.removeItem(KEY);
    changed();
    return null;
  }
}

/** Calls an admin RPC with the signed-in JWT. The database decides who is an admin. */
export async function adminRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const token = await accessToken();
  if (!token) throw new AdminError("Signed out.");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg: string = data?.message ?? "";
    if (msg.includes("violates check constraint")) throw new AdminError(msg.includes("image_url") ? "That image address isn't allowed." : "One of the fields is empty, too long or not allowed.");
    throw new AdminError(msg || "Something went wrong. Try again.");
  }
  return data as T;
}

/** True only when the database says the signed-in user is an admin. */
export async function isAdmin(): Promise<boolean> {
  try {
    return (await adminRpc<boolean>("admin_check")) === true;
  } catch {
    return false;
  }
}
