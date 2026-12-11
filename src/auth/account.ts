// Account membership links are kept in sessionStorage, not guest storage.
import { useEffect, useState } from "react";
import { accountVisibilityRevision, clearAccountLinks, clearGuestLinks, markOnboarded, migrateAccountLinks, syncSavedAccount } from "../lib/saved";
import { accountRpc, isAdmin, pendingEmailSetup, signedInAccountId, signedInEmail, signOut as endSession, subscribeToSession } from "./session";
import { navigate } from "../lib/router";
import { clearTemporaryPersonal } from "../lib/personal";
import { clearPendingInvites } from "../lib/pendingInvites";

type Membership = { token: string; name: string; me: string };
let generation = 0;
let pending: { owner: string; result: Promise<boolean> } | null = null;

/** Both remembered and temporary sessions import only their verified memberships. */
export function syncAccountExchanges(force = false): Promise<boolean> {
  const email = signedInEmail();
  const owner = signedInAccountId();
  if (!email || !owner) return Promise.resolve(false);
  if (!force && pending?.owner === owner) return pending.result;
  const attempt = ++generation;
  const revision = accountVisibilityRevision();
  const current = () => generation === attempt && signedInAccountId() === owner && accountVisibilityRevision() === revision;
  const result = (async () => {
    try {
      const rows = await accountRpc<Membership[]>(owner,"my_exchanges");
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
  pending = { owner, result };
  return result;
}

/** Install one account lifecycle listener for the entire app, not each page. */
export function watchAccount() {
  migrateAccountLinks();
  let email = signedInEmail();
  let owner = signedInAccountId();
  if (email) void syncAccountExchanges();
  const onOnline = () => { if (signedInEmail()) void syncAccountExchanges(); };
  window.addEventListener("online",onOnline);
  const off = subscribeToSession(() => {
    const next = signedInEmail();
    const nextOwner = signedInAccountId();
    if (next === email && nextOwner === owner) return;
    owner = nextOwner;
    const leftAccount = !!email;
    if (email) clearPendingInvites();
    email = next;
    generation++;
    pending = null;
    clearAccountLinks();
    // Signing in keeps exchanges remembered on this device; leaving an account forgets them.
    clearGuestLinks({ keepDevice: !leftAccount });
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
