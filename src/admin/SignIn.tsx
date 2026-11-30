import { useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { requestLink, signInFrom } from "./session";

/** Reached only at /admin/gifts#signin. Says nothing about who is an admin. */
export function SignIn({ initialError, onSignedIn }: { initialError: string; onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pasted, setPasted] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await requestLink(email);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const use = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signInFrom(pasted);
      onSignedIn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
    <div className="adm adm--narrow">
      <h1 className="adm__title">Sign in</h1>
      <form className="adm-card" onSubmit={send}>
        <label className="adm-field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn btn--green btn--pill" disabled={busy}>Email me a sign-in link</button>
        {sent && <p className="adm-note">If that address can sign in here, an email is on its way. It can take a minute.</p>}
      </form>
      <form className="adm-card" onSubmit={use}>
        <label className="adm-field">
          <span>Paste the sign-in link from the email</span>
          <textarea rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="https://…" />
        </label>
        <p className="adm-note">Press and hold the link in the email, choose Copy, and paste it here. (If you opened it and landed on an error page, paste that page's address instead.)</p>
        <button className="btn btn--outline btn--pill" disabled={busy || !pasted.trim()}>Sign in</button>
      </form>
      {error && <p className="adm-error" role="alert">{error}</p>}
    </div>
    </Shell>
  );
}
