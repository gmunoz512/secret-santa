import { clearPendingInvites } from "./pendingInvites";
// Guest exchanges the person explicitly opened (private link, invite, claim, or one they
// created) are remembered on this device only, one localStorage entry per exchange, so a
// reload or reopening the app still finds them. Never put the token in a URL, log or analytics.
// Account imports stay tab-scoped. Sign-out and "Forget this device" clear them.
import { accountRpc, signedInAccountId, signedInEmail } from "../auth/session";
const KEY = "santaclaude:exchanges";
const LEGACY_KEY = "twine:exchanges";
const NAME_KEY = "santaclaude:name";
const SEEN_KEY = "santaclaude:seen";
const CHANGE = "santaclaude:device-change";
const ACCOUNT_KEY = "santaclo:account-exchanges";
const HIDDEN_PREFIX = "santaclo:hidden-device-exchange:";
const OLD_ACCOUNT_KEY = "santaclo:account-tokens";
const DEVICE_PREFIX = "santaclo:device-exchange:";
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
/** Storage key for one exchange: a short non-reversible fingerprint, not the token itself. */
export function deviceKey(token: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < token.length; i++) { h ^= token.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return DEVICE_PREFIX + h.toString(36) + token.length.toString(36);
}
function storage(): Storage | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}
/** Exchanges remembered on this device; malformed entries are ignored. */
export function deviceSaved(): Saved[] {
  const store = storage();
  if (!store) return [];
  const rows: Saved[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (!key?.startsWith(DEVICE_PREFIX)) continue;
      try {
        const v = JSON.parse(store.getItem(key) ?? "null");
        if (v && typeof v.token === "string" && TOKEN_RE.test(v.token) && key === deviceKey(v.token) && typeof v.name === "string" && typeof v.me === "string") {
          rows.push({ token: v.token, name: v.name.slice(0, 200), me: v.me.slice(0, 200), savedAt: Number(v.savedAt) || 0 });
        }
      } catch { /* skip */ }
    }
  } catch { return []; }
  return rows;
}
function writeDevice(entry: Saved) {
  if (!TOKEN_RE.test(entry.token)) return;
  try { storage()?.setItem(deviceKey(entry.token), JSON.stringify(entry)); } catch { /* private mode or full: stays in memory */ }
}
function removeDevice(token: string) {
  try { storage()?.removeItem(deviceKey(token)); } catch { /* ignore */ }
}
/** Removes every remembered exchange from this device. */
export function clearDeviceExchanges() {
  const store = storage();
  if (!store) return;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const key = store.key(i);
      if (key?.startsWith(DEVICE_PREFIX)) store.removeItem(key);
    }
  } catch { /* ignore */ }
}
// In-memory copy, also the fallback when storage is unavailable.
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

function guestSaved(): Saved[] {
  const mem = new Map(guests.map((s) => [s.token, s]));
  for (const d of deviceSaved()) if (!mem.has(d.token)) mem.set(d.token, d);
  return [...mem.values()];
}

/** Drops guest access from this app and, unless `keepDevice`, from this device too. */
export function clearGuestLinks({ keepDevice = false }: { keepDevice?: boolean } = {}) {
  guests = [];
  if (!keepDevice) clearDeviceExchanges();
  clearAllReadReveal();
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
    const saved = next.find((s) => s.token === entry.token);
    if (saved) writeDevice(saved);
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
  clearReadReveal(token);
  removeDevice(token);
  guests = guests.filter((s) => s.token !== token);
  writeAccount(accountSaved().filter((s) => s.token !== token));
  notify();
  return synced;
}

/** "Forget this device" for one exchange: removes it here only, nothing on the server. */
export function forgetOnDevice(token: string) {
  clearReadReveal(token);
  removeDevice(token);
  guests = guests.filter((s) => s.token !== token);
  writeAccount(accountSaved().filter((s) => s.token !== token));
  notify();
}

export function forgetAll() {
  clearPendingInvites();
  guests = [];
  clearDeviceExchanges();
  clearAllReadReveal();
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

/**
 * Read/reveal state persists on this device so a reload does not re-hide an
 * already revealed match or recount old messages as unread. Storage keys and
 * values carry only the deviceKey fingerprint and draw time, never the token.
 */
const seenKey = (token: string) => "santaclo:seen:" + deviceKey(token).slice(DEVICE_PREFIX.length);
const revealedKey = (token: string) => "santaclo:revealed:" + deviceKey(token).slice(DEVICE_PREFIX.length);
function clearReadReveal(token: string) {
  seen.delete(token);
  revealed.delete(token);
  try { storage()?.removeItem(seenKey(token)); storage()?.removeItem(revealedKey(token)); } catch { /* ignore */ }
}
function clearAllReadReveal() {
  seen.clear();
  revealed.clear();
  const store = storage();
  if (!store) return;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const key = store.key(i);
      if (key && (key.startsWith("santaclo:seen:") || key.startsWith("santaclo:revealed:"))) store.removeItem(key);
    }
  } catch { /* ignore */ }
}
export function getSeen(token: string): number {
  const mem = seen.get(token);
  if (mem !== undefined) return mem;
  try {
    const stored = Number(storage()?.getItem(seenKey(token)));
    if (Number.isFinite(stored) && stored > 0) { seen.set(token, stored); return stored; }
  } catch { /* ignore */ }
  return 0;
}
export function setSeen(token: string, count: number) {
  if (getSeen(token) === count) return;
  seen.set(token, count);
  try { storage()?.setItem(seenKey(token), String(count)); } catch { /* private mode: lasts for this visit */ }
  notify();
}
export function isRevealed(token: string, drawKey = ""): boolean {
  if (!drawKey) return false;
  if (revealed.get(token) === drawKey) return true;
  try {
    if (storage()?.getItem(revealedKey(token)) === drawKey) { revealed.set(token, drawKey); return true; }
  } catch { /* ignore */ }
  return false;
}
export function markRevealed(token: string, drawKey = "") {
  if (isRevealed(token, drawKey)) return;
  revealed.set(token, drawKey);
  try { storage()?.setItem(revealedKey(token), drawKey); } catch { /* private mode: lasts for this visit */ }
  notify();
}

const ONBOARDED_KEY = "santaclaude:onboarded";
/** Whether this device has been through the splash/sign-up screens (or joined something). */
export function isOnboarded(): boolean {
  return localStorage.getItem(ONBOARDED_KEY) === "1" || listSaved().length > 0;
}
export function markOnboarded() {
  localStorage.setItem(ONBOARDED_KEY, "1");
}
