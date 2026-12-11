// Referral ids on shared invites: /join/<code>?r=<ref>. The ref is a short public id for the person who shared,
// never a private token. A random per-browser visitor id keeps repeat opens from inflating the counts.
import { isRef } from "./shareSafe";

const KEY = "santaclo:visitor";

export function visitorId(): string {
  try {
    const existing = localStorage.getItem(KEY);
    if (existing && /^[a-z0-9]{8,40}$/.test(existing)) return existing;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join("");
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return "anon" + Math.random().toString(36).slice(2, 12);
  }
}

/** The referral id in a query string, or null. */
export function refFromSearch(search: string): string | null {
  const r = new URLSearchParams(search).get("r");
  return isRef(r) ? r : null;
}
