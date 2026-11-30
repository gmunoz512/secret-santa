// Remembers the exchanges opened on this device so people can find their
// private page again from the home screen. Nothing here leaves the device.
const KEY = "twine:exchanges";

export type Saved = { token: string; name: string; me: string; savedAt: number };

export function listSaved(): Saved[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function remember(entry: Omit<Saved, "savedAt">) {
  const rest = listSaved().filter((s) => s.token !== entry.token);
  localStorage.setItem(KEY, JSON.stringify([{ ...entry, savedAt: Date.now() }, ...rest].slice(0, 12)));
}

export function forget(token: string) {
  localStorage.setItem(KEY, JSON.stringify(listSaved().filter((s) => s.token !== token)));
}
