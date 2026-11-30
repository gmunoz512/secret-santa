// The app moved from santaclaude.vercel.app to santaclo.app. Browsers keep saved
// data per web address, so on the old addresses we hand this device's saved
// exchanges and name to santaclo.app in the URL fragment (never sent to any
// server) and continue on the new address with everything still there.

export const HOME = "https://santaclo.app";
export const OLD_HOSTS = ["santaclaude.vercel.app", "twine-santa.vercel.app", "santaclo.vercel.app", "secret-santa-six-omega.vercel.app"];
const PREFIXES = ["santaclaude:", "twine:"];
const LIST_KEYS = ["santaclaude:exchanges", "twine:exchanges"];
const MARK = "#carry=";

type Entry = [key: string, value: string];
type Store = Pick<Storage, "getItem" | "setItem" | "key" | "length">;

const toB64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

/** Everything this app saved on this device. */
export function savedEntries(store: Store): Entry[] {
  const out: Entry[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    const v = k === null ? null : store.getItem(k);
    if (k && v !== null && PREFIXES.some((p) => k.startsWith(p))) out.push([k, v]);
  }
  return out;
}

/** The santaclo.app address to continue on, carrying saved data when there is any. */
export function carryUrl(loc: Pick<Location, "pathname" | "search" | "hash">, entries: Entry[]): string {
  const keep = loc.hash.replace(/^#/, "");
  const frag = entries.length ? `${MARK}${toB64(JSON.stringify(entries))}${keep ? `~${keep}` : ""}` : loc.hash;
  return `${HOME}${loc.pathname}${loc.search}${frag}`;
}

/**
 * On santaclo.app: take carried data out of the fragment and save it, without
 * overwriting anything already saved here (exchange lists are merged). Returns
 * the fragment to leave in the address bar, or null when nothing was carried.
 */
export function receiveCarry(hash: string, store: Store): string | null {
  if (!hash.startsWith(MARK)) return null;
  const [data, keep = ""] = hash.slice(MARK.length).split("~");
  let entries: Entry[] = [];
  try {
    const parsed: unknown = JSON.parse(fromB64(data));
    if (Array.isArray(parsed)) entries = parsed.filter((e): e is Entry => Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "string" && PREFIXES.some((p) => e[0].startsWith(p)));
  } catch {
    return keep ? `#${keep}` : "";
  }
  for (const [k, v] of entries) {
    const here = store.getItem(k);
    if (here === null) store.setItem(k, v);
    else if (LIST_KEYS.includes(k)) store.setItem(k, mergeLists(here, v));
  }
  return keep ? `#${keep}` : "";
}

function mergeLists(here: string, carried: string): string {
  try {
    const a = JSON.parse(here) as { token: string }[];
    const b = JSON.parse(carried) as { token: string }[];
    if (!Array.isArray(a) || !Array.isArray(b)) return here;
    return JSON.stringify([...a, ...b.filter((x) => !a.some((y) => y.token === x.token))]);
  } catch {
    return here;
  }
}

/** Run before the app renders. Returns true when the page is moving to santaclo.app. */
export function moveToNewHome(): boolean {
  try {
    if (OLD_HOSTS.includes(location.hostname)) {
      location.replace(carryUrl(location, savedEntries(localStorage)));
      return true;
    }
    const rest = receiveCarry(location.hash, localStorage);
    if (rest !== null) history.replaceState(history.state, "", `${location.pathname}${location.search}${rest}`);
  } catch {
    // Storage blocked (private mode): carry on without it.
  }
  return false;
}
