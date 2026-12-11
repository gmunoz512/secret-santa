import { useState, type FormEvent } from "react";
import { signOut, syncAccountExchanges, useAccount } from "../auth/account";
import { Link } from "../lib/router";
import { resendVerification } from "../auth/session";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { toast } from "../components/Toast";
import { Field } from "../components/ui";
import { useGroups } from "../lib/groups";
import { OpenLink } from "../components/OpenLink";
import { clearMyPersonal } from "../lib/cloudPersonal";
import { forgetAll, getDisplayName, setDisplayName } from "../lib/saved";

export function Settings() {
  const { groups } = useGroups();
  const { email, pendingEmail } = useAccount();
  const [sending, setSending] = useState(false);
  const [verificationNote, setVerificationNote] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [name, setName] = useState(getDisplayName);
  const count = groups?.length ?? 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    setDisplayName(name);
    toast("Saved");
  };

  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Settings</h1>
        <p className="muted page-head__note">Use Santaclo as a guest or sign in to find exchanges saved to your verified account.</p>
      </div>
      <div className="settings">
        <section className="panel">
          <h2 className="subhead">Your account</h2>
          {email ? <>
            <p className="muted">Signed in as {email}. Signing out closes your private exchanges. Reopen a private link or sign in again.</p>
            <div className="row">
              <button type="button" className="btn btn--green btn--pill" disabled={syncing} onClick={async () => { setSyncing(true); try { toast(await syncAccountExchanges() ? "Exchanges refreshed" : "Could not refresh exchanges. Try again."); } finally { setSyncing(false); } }}>{syncing ? "Refreshing…" : "Refresh account exchanges"}</button>
              <button type="button" className="btn btn--outline btn--pill" onClick={signOut}>Sign out</button>
            </div>
          </> : pendingEmail ? <>
            <p className="muted"><strong>Email verification pending</strong> · {pendingEmail.email}</p>
            <p className="muted">Your dashboard is ready to explore. Confirm the link in your inbox to finish signing in and retrieve exchanges associated with your email.</p>
            <div className="row">
              <button type="button" className="btn btn--green btn--pill" disabled={sending} onClick={async () => { setSending(true); setVerificationNote(""); try { await resendVerification(pendingEmail.email, pendingEmail.remember); setVerificationNote("If confirmation is pending, a new link has been sent. Open it in this browser."); } catch (e) { setVerificationNote((e as Error).message); } finally { setSending(false); } }}>{sending ? "Sending…" : "Resend verification email"}</button>
              <Link href="/signin" className="btn btn--outline btn--pill">Sign in after verifying</Link>
              <button type="button" className="btn btn--outline btn--pill" onClick={signOut}>Exit account setup</button>
            </div>
            {verificationNote && <p className="muted" role="status">{verificationNote}</p>}
          </> : <>
            <p className="muted">You can create, join and draw names without an account. An optional account helps you find exchanges saved to your verified account.</p>
            <div className="row"><Link href="/signin" className="btn btn--green btn--pill">Sign in</Link><Link href="/signin?mode=create" className="btn btn--outline btn--pill">Create account</Link></div>
          </>}
        </section>
        <section className="panel">
          <h2 className="subhead">Your name</h2>
          <form className="settings__row" onSubmit={save}>
            <Field label="Shown on your avatar and filled in when you join an exchange" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <button className="btn btn--red btn--pill">Save</button>
          </form>
        </section>

        <section className="panel">
          <h2 className="subhead">On another phone or computer</h2>
          <p className="muted">Each exchange gives you a private link; open it on any device to pick up where you left off. You can also sign in to find exchanges saved to your verified account. You'll find it under the <strong>…</strong> menu on each exchange.</p>
          <OpenLink id="settings-open-link" />
        </section>

        <section className="panel">
          <h2 className="subhead">Exchanges on this device</h2>
          <p className="muted">
            {count === 0 ? "No exchanges saved here." : `${count} exchange${count === 1 ? "" : "s"} saved on this device.`} Exchanges you open with your private or invite link are remembered on this device so you can get back in. On a shared phone or computer, forget them here. This doesn't delete the exchange or your wishlist. Account exchanges may return when you sign in again.
          </p>
          <button
            type="button"
            className="btn btn--outline btn--danger"
            disabled={count === 0}
            onClick={() => {
              if (confirm("Forget every exchange on this device? Keep your private links if you want to get back in.")) {
                forgetAll();
                toast("This device forgot your exchanges");
              }
            }}
          >
            <Icon name="trash" /> Forget this device
          </button>
        </section>

        <section className="panel">
          <h2 className="subhead">Personal wishlist</h2>
          <p className="muted">{email ? "Clear your private personal wishlist across signed-in devices." : "Clear the personal wishlist saved in this browser."} Exchange wishlists are not changed.</p>
          <button type="button" className="btn btn--outline btn--danger" onClick={async () => { if (confirm("Clear your personal wishlist?")) { try { await clearMyPersonal(); toast("Personal wishlist cleared"); } catch { toast("Could not clear your wishlist"); } } }}>Clear personal wishlist</button>
        </section>
        {email && <section className="panel"><h2 className="subhead">Family profiles</h2><p className="muted">Manage separate private household gift lists in Wishlist. Profiles cannot access other exchange memberships.</p><Link className="btn btn--outline btn--pill" href="/wishes#personal">Open family wishlists</Link></section>}
        <section className="panel">
          <h2 className="subhead">How privacy works</h2>
          <Link href="/privacy" className="see-all">Read about privacy and data use <Icon name="chevronRight" size={16} /></Link>
          <ul className="facts-list">
            <li><Icon name="link" /> Everyone gets a private link. Anyone holding it can see that person's page, so don't share yours.</li>
            <li><Icon name="shuffle" /> Names are drawn on the server. Nobody sees the full list, not even the organizer.</li>
            <li><Icon name="message" /> Messages to your giftee show as "Secret Santa", never your name.</li>
          </ul>
        </section>
      </div>
    </Shell>
  );
}
