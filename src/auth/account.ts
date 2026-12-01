// The signed-in account on this device: who it is, whether the server says it's an admin,
// and the Secret Santas it belongs to (pulled from public.my_exchanges and merged into the
// device's saved exchanges, so every page works exactly as with a personal link).
import { useEffect, useState } from "react";
import { forget, listSaved, markOnboarded, remember } from "../lib/saved";
import { adminRpc, isAdmin, signedInEmail, signOut as endSession } from "./session";

const ADDED_KEY = "santaclo:account-tokens";
type Membership = { token: string; name: string; me: string };

function added(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(ADDED_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Adds the account's own exchanges to this device (de-duplicated by token). */
export async function syncAccountExchanges(): Promise<void> {
  if (!signedInEmail()) return;
  let rows: Membership[];
  try {
    rows = await adminRpc<Membership[]>("my_exchanges");
  } catch {
    return;
  }
  if (!Array.isArray(rows)) return;
  const have = new Set(listSaved().map((s) => s.token));
  const mine = new Set(added());
  for (const r of rows) {
    if (!r?.token || have.has(r.token)) continue;
    remember({ token: r.token, name: r.name, me: r.me });
    mine.add(r.token);
  }
  localStorage.setItem(ADDED_KEY, JSON.stringify([...mine]));
  markOnboarded();
}

/** Signs out and removes the exchanges that came from the account (device-saved ones stay). */
export function signOut() {
  for (const t of added()) forget(t);
  localStorage.removeItem(ADDED_KEY);
  endSession();
}

/** Signed-in state; admin is asked of the server, never decided here. */
export function useAccount() {
  const [email, setEmail] = useState(signedInEmail);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    const on = () => setEmail(signedInEmail());
    window.addEventListener("santaclo:auth", on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener("santaclo:auth", on);
      window.removeEventListener("storage", on);
    };
  }, []);
  useEffect(() => {
    let live = true;
    if (email) void isAdmin().then((ok) => live && setAdmin(ok));
    return () => {
      live = false;
      setAdmin(false);
    };
  }, [email]);
  return { email, signedIn: !!email, admin: !!email && admin };
}
