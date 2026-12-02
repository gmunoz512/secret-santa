import { useState, type FormEvent } from "react";
import { signOut, syncAccountExchanges, useAccount } from "../auth/account";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { toast } from "../components/Toast";
import { Field } from "../components/ui";
import { useGroups } from "../lib/groups";
import { OpenLink } from "../components/OpenLink";
import { clearPersonal } from "../lib/personal";
import { forgetAll, getDisplayName, setDisplayName } from "../lib/saved";

export function Settings() {
  const { groups } = useGroups();
  const { email } = useAccount();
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
        <p className="muted page-head__note">Use Santaclo as a guest or sign in to find exchanges associated with your verified email.</p>
      </div>
      <div className="settings">
        <section className="panel">
          <h2 className="subhead">Your account</h2>
          {email ? <>
            <p className="muted">Signed in as {email}. Guest links saved on this device remain available after sign-out.</p>
            <div className="row">
              <button type="button" className="btn btn--green btn--pill" disabled={syncing} onClick={async () => { setSyncing(true); try { toast(await syncAccountExchanges() ? "Exchanges refreshed" : "Could not refresh exchanges. Try again."); } finally { setSyncing(false); } }}>{syncing ? "Refreshing…" : "Refresh account exchanges"}</button>
              <button type="button" className="btn btn--outline btn--pill" onClick={signOut}>Sign out</button>
            </div>
          </> : <>
            <p className="muted">You can create, join and draw names without an account. An optional account helps you find exchanges associated with your verified email.</p>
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
          <p className="muted">Each exchange gives you a private link; open it on any device to pick up where you left off. You can also sign in to find exchanges linked to your verified email. You'll find it under the <strong>…</strong> menu on each exchange.</p>
          <OpenLink id="settings-open-link" />
        </section>

        <section className="panel">
          <h2 className="subhead">Exchanges on this device</h2>
          <p className="muted">
            {count === 0 ? "No exchanges saved here." : `${count} exchange${count === 1 ? "" : "s"} saved here.`} Forgetting them removes saved links from this browser session or device, not the exchange itself. Account exchanges may return when you refresh or sign in again.
          </p>
          <button
            type="button"
            className="btn btn--outline btn--danger"
            disabled={count === 0}
            onClick={() => {
              if (confirm("Forget every exchange on this device? Keep your private links if you want to get back in.")) {
                forgetAll();
                toast("Forgot all exchanges on this device");
              }
            }}
          >
            <Icon name="trash" /> Forget all exchanges
          </button>
        </section>

        <section className="panel">
          <h2 className="subhead">Personal wishlist</h2>
          <p className="muted">Clear the private personal wishlist for your current browser profile. Exchange wishlists are not changed.</p>
          <button type="button" className="btn btn--outline btn--danger" onClick={() => { if (confirm("Clear your personal wishlist?")) { try { clearPersonal(); toast("Personal wishlist cleared"); } catch { toast("Could not clear your wishlist"); } } }}>Clear personal wishlist</button>
        </section>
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
