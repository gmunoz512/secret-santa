import { useState, type FormEvent } from "react";
import { signOut, syncAccountExchanges, useAccount } from "../auth/account";
import { Link } from "../lib/router";
import { resendVerification, requestAccountPhone, verifyAccountPhone } from "../auth/session";
import { normalizePhone } from "../lib/contact";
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
  const [phone, setPhone] = useState("");
  const [requestedPhone, setRequestedPhone] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneNote, setPhoneNote] = useState("");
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
            <p className="muted">You can create, join and draw names without an account. An optional account helps you find exchanges associated with your verified email.</p>
            <div className="row"><Link href="/signin" className="btn btn--green btn--pill">Sign in</Link><Link href="/signin?mode=create" className="btn btn--outline btn--pill">Create account</Link></div>
          </>}
        </section>
        {email && <section className="panel form-stack">
          <h2 className="subhead">Recover exchanges by phone</h2>
          <p className="muted">Verify the mobile number you used to create or join an exchange. Your email and verified phone can recover exchanges on the same account.</p>
          <form className="form-stack" onSubmit={async e => {
            e.preventDefault(); if (phoneBusy) return; setPhoneBusy(true); setPhoneNote("");
            try {
              if (requestedPhone) {
                await verifyAccountPhone(requestedPhone, phoneCode.trim());
                setPhoneNote(await syncAccountExchanges() ? "Phone verified. Exchanges refreshed." : "Phone verified. Refresh account exchanges to try again.");
                setRequestedPhone(""); setPhoneCode("");
              } else {
                const normalized = normalizePhone(phone);
                if (!normalized.ok) throw new Error(normalized.error);
                await requestAccountPhone(normalized.value);
                setRequestedPhone(normalized.value); setPhoneNote("Enter the code sent to your phone.");
              }
            } catch (err) { setPhoneNote((err as Error).message); } finally { setPhoneBusy(false); }
          }}>
            <label className="field">Mobile number (include country code)<input type="tel" autoComplete="tel" value={phone} disabled={phoneBusy || !!requestedPhone} onChange={e=>setPhone(e.target.value)} required /></label>
            {requestedPhone && <label className="field">Verification code<input inputMode="numeric" autoComplete="one-time-code" value={phoneCode} onChange={e=>setPhoneCode(e.target.value)} pattern="[0-9]{6}" required /></label>}
            <button className="btn btn--green btn--pill" disabled={phoneBusy}>{phoneBusy ? "Working…" : requestedPhone ? "Verify phone and refresh exchanges" : "Text me a verification code"}</button>
            {requestedPhone && <button type="button" className="btn btn--outline btn--pill" disabled={phoneBusy} onClick={()=>{setRequestedPhone("");setPhoneCode("");setPhoneNote("");}}>Change number or request a new code</button>}
          </form>
          {phoneNote && <p role="status" className="muted">{phoneNote}</p>}
        </section>}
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
          <h2 className="subhead">Exchanges in this visit</h2>
          <p className="muted">
            {count === 0 ? "No exchanges open here." : `${count} exchange${count === 1 ? "" : "s"} open here.`} Closing them removes access from this visit, not the exchange itself. Account exchanges may return when you refresh or sign in again.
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
          <p className="muted">{email ? "Clear your private personal wishlist across signed-in devices." : "Clear the personal wishlist saved in this browser."} Exchange wishlists are not changed.</p>
          <button type="button" className="btn btn--outline btn--danger" onClick={async () => { if (confirm("Clear your personal wishlist?")) { try { await clearMyPersonal(); toast("Personal wishlist cleared"); } catch { toast("Could not clear your wishlist"); } } }}>Clear personal wishlist</button>
        </section>
        {email && <section className="panel"><h2 className="subhead">Family profiles</h2><p className="muted">Manage separate private household gift lists in Wishlist. Profiles cannot access other exchange memberships.</p><Link className="btn btn--outline btn--pill" href="/wishes">Open family wishlists</Link></section>}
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
