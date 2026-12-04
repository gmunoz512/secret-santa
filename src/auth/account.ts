// Account membership links are kept in sessionStorage, not guest storage.
import { useEffect, useState } from "react";
import { accountVisibilityRevision, clearAccountLinks, clearGuestLinks, markOnboarded, migrateAccountLinks, syncSavedAccount } from "../lib/saved";
import { adminRpc, isAdmin, pendingEmailSetup, signedInEmail, signOut as endSession, subscribeToSession } from "./session";
import { navigate } from "../lib/router";
import { clearTemporaryPersonal } from "../lib/personal";
import { clearPendingInvites } from "../lib/pendingInvites";

type Membership = { token: string; name: string; me: string };
let generation = 0;
let pending: { email: string; result: Promise<boolean> } | null = null;

/** Both remembered and temporary sessions import only their verified memberships. */
export function syncAccountExchanges(): Promise<boolean> {
  const email = signedInEmail();
  if (!email) return Promise.resolve(false);
  if (pending?.email === email) return pending.result;
  const attempt = ++generation;
  const revision = accountVisibilityRevision();
  const current = () => generation === attempt && accountVisibilityRevision() === revision;
  const result = (async () => {
    try {
      const rows = await adminRpc<Membership[]>("my_exchanges");
      if (!Array.isArray(rows) || signedInEmail() !== email || !current()) return false;
      await syncSavedAccount(rows, current);
      if (signedInEmail() !== email || !current()) return false;
      markOnboarded();
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    if (pending?.result === result) pending = null;
  });
  pending = { email, result };
  return result;
}

/** Install one account lifecycle listener for the entire app, not each page. */
export function watchAccount() {
  migrateAccountLinks();
  let email = signedInEmail();
  if (email) void syncAccountExchanges();
  const onOnline = () => { if (signedInEmail()) void syncAccountExchanges(); };
  window.addEventListener("online",onOnline);
  const off = subscribeToSession(() => {
    const next = signedInEmail();
    if (next === email) return;
    if (email) clearPendingInvites();
    email = next;
    generation++;
    pending = null;
    clearAccountLinks();
    clearGuestLinks();
    clearTemporaryPersonal();
    sessionStorage.removeItem("santaclaude:wizard");
    if (email) void syncAccountExchanges();
  });
  return () => { off(); window.removeEventListener("online",onOnline); };
}

/** Leave private pages and drop both account and guest access on sign-out. */
export function signOut() {
  clearPendingInvites();
  generation++;
  pending = null;
  navigate("/home", { replace: true });
  endSession();
  clearGuestLinks();
  clearAccountLinks();
  clearTemporaryPersonal();
  sessionStorage.removeItem("santaclaude:wizard");
}

/** Signed-in state; admin is asked of the server, never decided here. */
export function useAccount() {
  const [email, setEmail] = useState(signedInEmail);
  const [pendingEmail, setPendingEmail] = useState(pendingEmailSetup);
  const [admin, setAdmin] = useState(false);
  useEffect(() => subscribeToSession(() => { setEmail(signedInEmail()); setPendingEmail(pendingEmailSetup()); }), []);
  useEffect(() => {
    let live = true;
    if (email) void isAdmin().then((ok) => live && setAdmin(ok));
    return () => {
      live = false;
      setAdmin(false);
    };
  }, [email]);
  return { email, pendingEmail, signedIn: !!email, admin: !!email && admin };
}
