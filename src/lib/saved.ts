import { clearPendingInvites } from "./pendingInvites";
// Guest links exist only in the current running app; account imports are tab-scoped.
import { accountRpc, signedInAccountId, signedInEmail } from "../auth/session";
const KEY = "santaclaude:exchanges";
const LEGACY_KEY = "twine:exchanges";
const NAME_KEY = "santaclaude:name";
const SEEN_KEY = "santaclaude:seen";
const CHANGE = "santaclaude:device-change";
const ACCOUNT_KEY = "santaclo:account-exchanges";
const HIDDEN_PREFIX = "santaclo:hidden-device-exchange:";
const OLD_ACCOUNT_KEY = "santaclo:account-tokens";
let guests: Saved[] = [];
let visibilityRevision = 0;
export const accountVisibilityRevision = () => visibilityRevision;
const seen = new Map<string, number>();
const revealed = new Map<string, string>();

export type Saved = { token: string; name: string; me: string; savedAt: number };

const notify = () => window.dispatchEvent(new Event(CHANGE));
export const onDeviceChange = (fn: () => void) => {
  window.addEventListener(CHANGE, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGE, fn);
    window.removeEventListener("storage", fn);
  };
};

function guestSaved(): Saved[] { return guests; }

export function clearGuestLinks() {
  guests = [];
  seen.clear();
  revealed.clear();
  notify();
}

function accountSaved(): Saved[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(ACCOUNT_KEY) ?? "null");
    return data?.owner && data.owner === signedInAccountId() && data.email === signedInEmail() && Array.isArray(data.rows) ? data.rows : [];
  } catch {
    return [];
  }
}

function writeAccount(rows: Saved[]) {
  const email = signedInEmail();
  const owner = signedInAccountId();
  if (email && owner) sessionStorage.setItem(ACCOUNT_KEY, JSON.stringify({ owner, email, rows }));
}

/** Legacy device caches contained bearer links. Never restore them automatically. */
export function migrateAccountLinks() {
  for (const key of [KEY, LEGACY_KEY, OLD_ACCOUNT_KEY, SEEN_KEY]) localStorage.removeItem(key);
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && (key.startsWith("santaclaude:revealed:") || key.startsWith("twine:revealed:"))) localStorage.removeItem(key);
  }
}

export function listSaved(): Saved[] {
  const guests = guestSaved();
  const have = new Set(guests.map((s) => s.token));
  return [...guests, ...accountSaved().filter((s) => !have.has(s.token))].sort((a, b) => b.savedAt - a.savedAt);
}

// Store only an account-scoped one-way fingerprint, never the private link or email.
async function hiddenKey(email: string, token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([email, token])));
  return HIDDEN_PREFIX + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

export async function restoreRemoved(token: string) {
  const email = signedInEmail();
  const owner = signedInAccountId();
  if (!email || !owner) return;
  const key = await hiddenKey(email, token);
  if (signedInEmail() !== email || signedInAccountId() !== owner) return;
  await accountRpc<boolean>(owner,"set_account_exchange_hidden", { p_token: token, p_hidden: false });
  if (signedInEmail() === email && signedInAccountId() === owner) localStorage.removeItem(key);
}

export async function syncSavedAccount(rows: Omit<Saved, "savedAt">[], stillCurrent = () => true) {
  const email = signedInEmail();
  const owner = signedInAccountId();
  if (!email || !owner) return;
  const candidates = await Promise.all(rows.filter(s => s.token).map(async row => ({ row, key: await hiddenKey(email, row.token) })));
  if (signedInEmail() !== email || signedInAccountId() !== owner || !stillCurrent()) return;
  const visible = candidates.filter(({ key }) => localStorage.getItem(key) !== "1").map(({ row }) => row);
  const prior = new Map(accountSaved().map((s) => [s.token, s]));
  const unique = new Map(visible.map((s) => [s.token, { ...s, savedAt: prior.get(s.token)?.savedAt ?? Date.now() }]));
  const next = [...unique.values()];
  if (JSON.stringify(next) === JSON.stringify(accountSaved())) return;
  writeAccount(next);
  notify();
}

export function clearAccountLinks() {
  sessionStorage.removeItem(ACCOUNT_KEY);
  migrateAccountLinks();
  notify();
}

export function remember(entry: Omit<Saved, "savedAt">) {
  const accounts = accountSaved();
  const account = accounts.find((s) => s.token === entry.token);
  if (account) {
    if (account.name === entry.name && account.me === entry.me) return;
    writeAccount(accounts.map((s) => s.token === entry.token ? { ...s, ...entry } : s));
  } else {
    const list = guestSaved();
    const existing = list.find((s) => s.token === entry.token);
    if (existing && existing.name === entry.name && existing.me === entry.me) return;
    const next = existing
      ? list.map((s) => s.token === entry.token ? { ...s, ...entry } : s)
      : [{ ...entry, savedAt: Date.now() }, ...list];
    guests = next;
  }
  notify();
}

export async function forget(token: string): Promise<boolean> {
  const email = signedInEmail();
  const owner = signedInAccountId();
  let synced = false;
  if (email && owner) {
    const key = await hiddenKey(email, token);
    if (signedInEmail() !== email || signedInAccountId() !== owner) throw new Error("Account changed.");
    // The server verifies both the private link and the signed-in membership.
    synced = await accountRpc<boolean>(owner,"set_account_exchange_hidden", { p_token: token, p_hidden: true });
    if (signedInEmail() !== email || signedInAccountId() !== owner) throw new Error("Account changed.");
    visibilityRevision++;
    if (synced) localStorage.removeItem(key);
    else localStorage.setItem(key, "1");
  }
  seen.delete(token);
  revealed.delete(token);
  guests = guestSaved().filter((s) => s.token !== token);
  writeAccount(accountSaved().filter((s) => s.token !== token));
  notify();
  return synced;
}

export function forgetAll() {
  clearPendingInvites();
  guests = [];
  seen.clear();
  revealed.clear();
  localStorage.removeItem(KEY);
  localStorage.removeItem(LEGACY_KEY);
  localStorage.removeItem(SEEN_KEY);
  localStorage.removeItem(OLD_ACCOUNT_KEY);
  sessionStorage.removeItem(ACCOUNT_KEY);
  notify();
}

export function getDisplayName(): string {
  return localStorage.getItem(NAME_KEY) ?? listSaved()[0]?.me ?? "";
}

export function setDisplayName(name: string) {
  if (name.trim()) localStorage.setItem(NAME_KEY, name.trim());
  else localStorage.removeItem(NAME_KEY);
  notify();
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Read/reveal state is also scoped to this running app; no raw tokens in storage. */
export function getSeen(token: string): number { return seen.get(token) ?? 0; }
export function setSeen(token: string, count: number) {
  if (seen.get(token) === count) return;
  seen.set(token, count);
  notify();
}
export function isRevealed(token: string, drawKey = ""): boolean { return !!drawKey && revealed.get(token) === drawKey; }
export function markRevealed(token: string, drawKey = "") { revealed.set(token, drawKey); notify(); }

const ONBOARDED_KEY = "santaclaude:onboarded";
/** Whether this device has been through the splash/sign-up screens (or joined something). */
export function isOnboarded(): boolean {
  return localStorage.getItem(ONBOARDED_KEY) === "1" || listSaved().length > 0;
}
export function markOnboarded() {
  localStorage.setItem(ONBOARDED_KEY, "1");
}
