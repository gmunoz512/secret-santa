// Email + password sign-in (Supabase Auth, plain fetch, no SDK). Anyone can create an account
// with a password on /signin; an account is just an email + a session on this device. Admin rights come only from the
// server (app.admins + RLS); the browser merely asks admin_check().
import { SUPABASE_KEY, SUPABASE_URL } from "../config";

export const SESSION_KEY = "santaclo:session";
const KEY = SESSION_KEY;
const PENDING_KEY = "santaclo:pending-email";
const VERIFIER_KEY = "santaclo:email-verifier";
const PURPOSE_KEY = "santaclo:email-purpose";
const REMEMBER_KEY = "santaclo:email-remember";
const changed = () => window.dispatchEvent(new Event("santaclo:auth"));
type Session = { access_token: string; refresh_token: string; expires_at: number };

export class AdminError extends Error {}
export class EmailUnconfirmedError extends AdminError {}
class AuthHttpError extends AdminError {
  constructor(message: string, readonly status: number) { super(message); }
}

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
  sessionStorage.removeItem(PENDING_KEY);
  changed();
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
/** Stable authenticated subject; never use email as the server-side ownership key. */
function tokenSubject(token: string): string | null {
  try {
    const value = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;
    return typeof value === "string" && value ? value : null;
  } catch { return null; }
}
export function signedInAccountId(): string | null {
  const session = read()?.session;
  return session ? tokenSubject(session.access_token) : null;
}

/** Scope a personal wishlist request to the account that initiated it. */
type PrivateListRpc = "my_personal_wishlist" | "save_personal_wishlist" | "my_family_profiles" | "save_family_profile" | "delete_family_profile";
async function ownerListRpc<T>(owner: string, fn: PrivateListRpc, args: Record<string, unknown> = {}): Promise<T> {
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  const token = await accessToken();
  if (!token || tokenSubject(token) !== owner || signedInAccountId() !== owner) throw new AdminError("Sign in again to access your private lists.");
  const result = await rpcWithToken<T>(token, fn, args);
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  return result;
}
export function personalWishlistRpc<T>(owner: string, fn: "my_personal_wishlist" | "save_personal_wishlist", args: Record<string, unknown> = {}): Promise<T> {
  return ownerListRpc<T>(owner, fn, args);
}
export function familyProfileRpc<T>(owner: string, fn: "my_family_profiles" | "save_family_profile" | "delete_family_profile", args: Record<string, unknown> = {}): Promise<T> {
  return ownerListRpc<T>(owner, fn, args);
}

/** Pending setup is never a login credential or an exchange identity. */
export function pendingEmailSetup(): { email: string; remember: boolean } | null {
  if (read()) return null;
  try {
    const v = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null");
    return typeof v?.email === "string" && v.email ? { email: v.email, remember: v.remember === true } : null;
  } catch { return null; }
}
export function beginPendingEmail(email: string, remember: boolean) {
  if (read()) signOut();
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: email.trim().toLowerCase(), remember }));
  changed();
}
export function signOut() {
  const s = read()?.session;
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(PENDING_KEY);
  changed();
  if (s) void fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => undefined);
}

function friendly(code: string | undefined, msg: string | undefined): string {
  if (code === "invalid_credentials" || msg === "Invalid login credentials") return "That email and password don't match. New here? Create an account. Used an email code before? Choose Forgot password to set one.";
  if (code === "email_not_confirmed" || msg === "Email not confirmed") return "Confirm your email first: open the link we sent you, then sign in.";
  if (code === "user_already_exists" || msg === "User already registered") return "That email already has an account. Sign in instead.";
  if (code === "weak_password") return msg ?? "Choose a longer password.";
  return msg ?? "Sign-in failed. Try again.";
}

async function auth<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) throw new AdminError(/^(signup|recover)/.test(path) ? "Too many emails were sent in the last hour. Try again later." : "Too many attempts. Try again later.");
    const msg = data?.msg ?? data?.error_description ?? data?.message;
    if (data?.error_code === "email_not_confirmed" || msg === "Email not confirmed") throw new EmailUnconfirmedError("Your email is not verified yet.");
    throw new AuthHttpError(friendly(data?.error_code, msg), res.status);
  }
  return data as T;
}

type TokenReply = { access_token: string; refresh_token: string; expires_in: number };
const toSession = (t: TokenReply): Session => ({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Date.now() + t.expires_in * 1000 });

/** Email links (signup confirmation, password reset) can only finish in the browser holding this verifier. */
async function pkce(purpose: "confirm" | "reset-password", remember = true): Promise<{ challenge: string; commit: () => void }> {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return {
    challenge,
    commit: () => {
      localStorage.setItem(VERIFIER_KEY, verifier);
      localStorage.setItem(PURPOSE_KEY, purpose);
      localStorage.setItem(REMEMBER_KEY, String(remember));
    },
  };
}
const returnTo = () => new URLSearchParams({ redirect_to: new URL("/signin", location.origin).href });

/** Email + password sign-in for everyone. Admin rights are still decided only by the server. */
export async function signInWithPassword(email: string, password: string, remember: boolean): Promise<void> {
  const reply = await auth<TokenReply>("token?grant_type=password", { email: email.trim().toLowerCase(), password });
  save(toSession(reply), remember);
}

/**
 * Creates an account with a password chosen on the site. With "Confirm email" on in Supabase
 * Auth, no session comes back and Supabase emails a confirmation link (returns "confirm").
 */
export async function signUpWithPassword(email: string, password: string, remember: boolean): Promise<"signed-in" | "confirm"> {
  const { challenge, commit } = await pkce("confirm", remember);
  const reply = await auth<Partial<TokenReply>>(`signup?${returnTo()}`, {
    email: email.trim().toLowerCase(),
    password,
    code_challenge: challenge,
    code_challenge_method: "s256",
  });
  if (reply.access_token && reply.refresh_token && reply.expires_in) {
    save(toSession(reply as TokenReply), remember);
    return "signed-in";
  }
  commit();
  return "confirm";
}

/** Resend signup confirmation with a fresh PKCE challenge; no password is stored. */
export async function resendVerification(email: string, remember: boolean): Promise<void> {
  const { challenge, commit } = await pkce("confirm", remember);
  await auth(`resend?${returnTo()}`, { type: "signup", email: email.trim().toLowerCase(), code_challenge: challenge, code_challenge_method: "s256" });
  commit();
}

/** Asks Supabase to email a password-reset link (it replies the same whether or not the email has an account). */
export async function sendPasswordReset(email: string): Promise<void> {
  const { challenge, commit } = await pkce("reset-password");
  await auth(`recover?${returnTo()}`, { email: email.trim().toLowerCase(), code_challenge: challenge, code_challenge_method: "s256" });
  commit();
}

/** True when the email link being finished was a password reset. Read it before finishEmailSignIn(). */
export function isPasswordResetReturn(): boolean {
  return localStorage.getItem(PURPOSE_KEY) === "reset-password";
}

async function exchangeEmailCode(code: string): Promise<void> {
  const verifier = localStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new AdminError("Open the email link in the browser where you created your account or asked for the reset, or sign in with your password.");
  const reply = await auth<TokenReply>("token?grant_type=pkce", { auth_code: code, code_verifier: verifier });
  save(toSession(reply), localStorage.getItem(REMEMBER_KEY) !== "false");
  if (localStorage.getItem(VERIFIER_KEY) === verifier) {
    localStorage.removeItem(VERIFIER_KEY);
    localStorage.removeItem(PURPOSE_KEY);
    localStorage.removeItem(REMEMBER_KEY);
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
      ? "That email link has expired or was already used. Sign in with your password, or choose Forgot password."
      : "That email link didn't work. Sign in with your password, or choose Forgot password.",
  ));
  return code ? exchangeEmailCode(code) : null;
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
  } catch (error) {
    // Offline, throttled or server errors must not destroy a valid saved session.
    if (stillCurrent() && error instanceof AuthHttpError && [400, 401, 403].includes(error.status)) {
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

export async function accountRpc<T>(owner: string, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  const token = await accessToken();
  if (!token || tokenSubject(token) !== owner || signedInAccountId() !== owner) throw new AdminError("Sign in again.");
  const result = await rpcWithToken<T>(token, fn, args);
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  return result;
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

export async function setPassword(password: string): Promise<void> {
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

/** Link a phone to the existing email account. Never accept an unverified phone as identity. */
export async function requestAccountPhone(phone: string): Promise<void> {
  const owner = signedInAccountId();
  const token = await accessToken();
  if (!owner || !token || tokenSubject(token) !== owner || signedInAccountId() !== owner) throw new AdminError("Sign in again.");
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  if (!res.ok) throw new AdminError("Could not request a text verification code. SMS may not be configured; try again later.");
}
export async function verifyAccountPhone(phone: string, code: string): Promise<void> {
  const current = read();
  const owner = signedInAccountId();
  const token = await accessToken();
  if (!current || !owner || !token || tokenSubject(token) !== owner || signedInAccountId() !== owner) throw new AdminError("Sign in again.");
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ phone, token: code, type: "phone_change" }),
  });
  const data = await res.json().catch(() => null);
  if (signedInAccountId() !== owner) throw new AdminError("Your account changed.");
  if (!res.ok || !data || data.user?.id !== owner) throw new AdminError("Could not verify this phone. Check the code or request another.");
  if (data.access_token && data.refresh_token && data.expires_in) {
    if (tokenSubject(data.access_token) !== owner) throw new AdminError("Account mismatch.");
    save(toSession(data as TokenReply), current.store === localStorage);
  }
}
