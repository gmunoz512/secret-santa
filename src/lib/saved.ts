// Guest links persist on this device; account imports are tab-scoped.
import { signedInEmail } from "../auth/session";
const KEY = "santaclaude:exchanges";
const LEGACY_KEY = "twine:exchanges";
const NAME_KEY = "santaclaude:name";
const SEEN_KEY = "santaclaude:seen";
const CHANGE = "santaclaude:device-change";
const ACCOUNT_KEY = "santaclo:account-exchanges";
const OLD_ACCOUNT_KEY = "santaclo:account-tokens";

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

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function guestSaved(): Saved[] {
  const list = read<Saved[]>(KEY, read<Saved[]>(LEGACY_KEY, []));
  const old = read<string[]>(OLD_ACCOUNT_KEY, []);
  return Array.isArray(list) ? list.filter((s) => !Array.isArray(old) || !old.includes(s.token)) : [];
}

function accountSaved(): Saved[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(ACCOUNT_KEY) ?? "null");
    return data?.email && data.email === signedInEmail() && Array.isArray(data.rows) ? data.rows : [];
  } catch {
    return [];
  }
}

function writeAccount(rows: Saved[]) {
  const email = signedInEmail();
  if (email) sessionStorage.setItem(ACCOUNT_KEY, JSON.stringify({ email, rows }));
}

/** Clean up older account imports that were stored with the guest list. */
export function migrateAccountLinks() {
  const old = read<string[]>(OLD_ACCOUNT_KEY, []);
  if (Array.isArray(old) && old.length) {
    localStorage.setItem(KEY, JSON.stringify(guestSaved()));
    const legacy = read<Saved[]>(LEGACY_KEY, []);
    if (Array.isArray(legacy)) localStorage.setItem(LEGACY_KEY, JSON.stringify(legacy.filter((s) => !old.includes(s.token))));
  }
  localStorage.removeItem(OLD_ACCOUNT_KEY);
}

export function listSaved(): Saved[] {
  const guests = guestSaved();
  const have = new Set(guests.map((s) => s.token));
  return [...guests, ...accountSaved().filter((s) => !have.has(s.token))].sort((a, b) => b.savedAt - a.savedAt);
}

export function syncSavedAccount(rows: Omit<Saved, "savedAt">[]) {
  if (!signedInEmail()) return;
  const guests = new Set(guestSaved().map((s) => s.token));
  const prior = new Map(accountSaved().map((s) => [s.token, s]));
  const unique = new Map(rows.filter((s) => s.token && !guests.has(s.token)).map((s) => [s.token, { ...s, savedAt: prior.get(s.token)?.savedAt ?? Date.now() }]));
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
    localStorage.setItem(KEY, JSON.stringify(next));
  }
  notify();
}

export function forget(token: string) {
  localStorage.setItem(KEY, JSON.stringify(guestSaved().filter((s) => s.token !== token)));
  writeAccount(accountSaved().filter((s) => s.token !== token));
  notify();
}

export function forgetAll() {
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

/** How many incoming anonymous messages you've seen, per exchange. */
export function getSeen(token: string): number {
  return read<Record<string, number>>(SEEN_KEY, {})[token] ?? 0;
}

export function setSeen(token: string, count: number) {
  const all = read<Record<string, number>>(SEEN_KEY, {});
  if (all[token] === count) return;
  localStorage.setItem(SEEN_KEY, JSON.stringify({ ...all, [token]: count }));
  notify();
}

const revealKey = (token: string) => `santaclaude:revealed:${token}`;
const legacyRevealKey = (token: string) => `twine:revealed:${token}`;

/** Whether you've turned over your gift tag for this exchange on this device. */
export function isRevealed(token: string): boolean {
  return localStorage.getItem(revealKey(token)) === "1" || localStorage.getItem(legacyRevealKey(token)) === "1";
}

export function markRevealed(token: string) {
  localStorage.setItem(revealKey(token), "1");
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
