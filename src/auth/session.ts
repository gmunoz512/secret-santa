// Email sign-in (Supabase Auth, plain fetch, no SDK). Anyone can sign in by email;
// an account is just an email + a session on this device. Admin rights come only from the
// server (app.admins + RLS); the browser merely asks admin_check().
import { SUPABASE_KEY, SUPABASE_URL } from "../config";

export const SESSION_KEY = "santaclo:session";
const KEY = SESSION_KEY;
const VERIFIER_KEY = "santaclo:email-verifier";
const PURPOSE_KEY = "santaclo:email-purpose";
const changed = () => window.dispatchEvent(new Event("santaclo:auth"));
type Session = { access_token: string; refresh_token: string; expires_at: number };

export class AdminError extends Error {}

function read(): { session: Session; store: Storage } | null {
  for (const name of ["sessionStorage", "localStorage"] as const) {
    try {
      const store = window[name];
      const s = JSON.parse(store.getItem(KEY) ?? "null");
      if (s && typeof s.access_token === "string" && typeof s.refresh_token === "string") return { session: s, store };
    } catch {
      // A missing or damaged entry in one store should not hide the other.
    }
  }
  return null;
}
function save(s: Session, remember = true) {
  const store = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  store.setItem(KEY, JSON.stringify(s));
  other.removeItem(KEY);
  changed();
}
export function isSignedIn(): boolean {
  return read() !== null;
}
export function isRememberedSession(): boolean {
  return read()?.store === localStorage;
}
export function subscribeToSession(listener: () => void): () => void {
  window.addEventListener("santaclo:auth", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("santaclo:auth", listener);
    window.removeEventListener("storage", listener);
  };
}
/** The signed-in email (from the token), or null. */
export function signedInEmail(): string | null {
  const s = read()?.session;
  if (!s) return null;
  try {
    return JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email ?? null;
  } catch {
    return null;
  }
}
export function signOut() {
  const s = read()?.session;
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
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
    if (res.status === 429) throw new AdminError(path.startsWith("otp") ? "Too many sign-in emails were sent in the last hour. Try again later." : "Too many attempts. Try again later.");
    throw new AdminError(data?.msg ?? data?.error_description ?? data?.message ?? "Sign-in failed. Try again.");
  }
  return data as T;
}

type TokenReply = { access_token: string; refresh_token: string; expires_in: number };
const toSession = (t: TokenReply): Session => ({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Date.now() + t.expires_in * 1000 });

/** The email link can only finish in a browser holding this request's PKCE verifier. */
export async function sendSignInEmail(email: string, forAdminPassword = false): Promise<void> {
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
  if (forAdminPassword) localStorage.setItem(PURPOSE_KEY, "admin-password");
  else localStorage.removeItem(PURPOSE_KEY);
}

export function isAdminPasswordEmail(): boolean {
  return localStorage.getItem(PURPOSE_KEY) === "admin-password";
}

async function exchangeEmailCode(code: string): Promise<void> {
  const verifier = localStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new AdminError("Open the email link in the browser where you requested it, or request a new email here.");
  const reply = await auth<TokenReply>("token?grant_type=pkce", { auth_code: code, code_verifier: verifier });
  save(toSession(reply));
  if (localStorage.getItem(VERIFIER_KEY) === verifier) {
    localStorage.removeItem(VERIFIER_KEY);
    localStorage.removeItem(PURPOSE_KEY);
  }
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
  localStorage.removeItem(PURPOSE_KEY);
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

type StoredSession = NonNullable<ReturnType<typeof read>>;
let refreshing: { token: string; result: Promise<string | null> } | null = null;

async function refreshSession({ session, store }: StoredSession): Promise<string | null> {
  const stillCurrent = () => {
    const current = read();
    return current?.store === store && current.session.refresh_token === session.refresh_token;
  };
  try {
    const t = await auth<TokenReply>("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
    if (!stillCurrent()) return null;
    store.setItem(KEY, JSON.stringify(toSession(t)));
    changed();
    return t.access_token;
  } catch {
    if (stillCurrent()) {
      store.removeItem(KEY);
      changed();
    }
    return null;
  }
}

/** A fresh access token, refreshing in the same store chosen at sign-in. */
export async function accessToken(): Promise<string | null> {
  const current = read();
  if (!current) return null;
  const { session } = current;
  if (session.expires_at - Date.now() > 60_000) return session.access_token;
  if (refreshing?.token === session.refresh_token) return refreshing.result;
  const result = refreshSession(current).finally(() => {
    if (refreshing?.result === result) refreshing = null;
  });
  refreshing = { token: session.refresh_token, result };
  return result;
}

/** Calls an admin RPC with the signed-in JWT. The database decides who is an admin. */
export async function adminRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const token = await accessToken();
  if (!token) throw new AdminError("Signed out.");
  return rpcWithToken<T>(token, fn, args);
}

async function rpcWithToken<T>(token: string, fn: string, args: Record<string, unknown> = {}): Promise<T> {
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

export async function signInAdminWithPassword(email: string, password: string, remember: boolean): Promise<void> {
  const reply = await auth<TokenReply>("token?grant_type=password", { email: email.trim().toLowerCase(), password });
  if (await rpcWithToken<boolean>(reply.access_token, "admin_check") !== true) {
    throw new AdminError("This account doesn't have Gift admin access.");
  }
  save(toSession(reply), remember);
}

export async function setAdminPassword(password: string): Promise<void> {
  const token = await accessToken();
  if (!token) throw new AdminError("Sign in to set your password.");
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new AdminError(data?.msg ?? data?.message ?? "Couldn't save your password. Try again.");
  }
}

/** True only when the database says the signed-in user is an admin. */
export async function isAdmin(): Promise<boolean> {
  try {
    return (await adminRpc<boolean>("admin_check")) === true;
  } catch {
    return false;
  }
}
