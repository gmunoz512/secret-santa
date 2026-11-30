// Everything the app remembers lives on this device only (there are no
// accounts): the exchanges you've opened, your display name, and which
// anonymous messages you've already seen.
const KEY = "santaclaude:exchanges";
const LEGACY_KEY = "twine:exchanges";
const NAME_KEY = "santaclaude:name";
const SEEN_KEY = "santaclaude:seen";
const CHANGE = "santaclaude:device-change";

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

export function listSaved(): Saved[] {
  const list = read<Saved[]>(KEY, read<Saved[]>(LEGACY_KEY, []));
  return Array.isArray(list) ? list : [];
}

export function remember(entry: Omit<Saved, "savedAt">) {
  const list = listSaved();
  const existing = list.find((s) => s.token === entry.token);
  if (existing && existing.name === entry.name && existing.me === entry.me) return;
  const rest = list.filter((s) => s.token !== entry.token);
  const next = existing
    ? list.map((s) => (s.token === entry.token ? { ...s, ...entry } : s))
    : [{ ...entry, savedAt: Date.now() }, ...rest];
  localStorage.setItem(KEY, JSON.stringify(next.slice(0, 20)));
  notify();
}

export function forget(token: string) {
  localStorage.setItem(KEY, JSON.stringify(listSaved().filter((s) => s.token !== token)));
  notify();
}

export function forgetAll() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(LEGACY_KEY);
  localStorage.removeItem(SEEN_KEY);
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
