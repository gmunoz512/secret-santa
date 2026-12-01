import { useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { sendCode, signInFrom, verifyCode } from "../auth/session";
import { navigate } from "../lib/router";
import { syncAccountExchanges } from "../auth/account";

/** /signin: email, then the 6-digit code from the email, on the same page. New emails get an account. */
export function SignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = (fn: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const send = run(async () => {
    await sendCode(email);
    setSent(true);
  });
  const finish = run(async () => {
    const v = code.trim();
    if (/^https?:\/\//.test(v)) await signInFrom(v);
    else await verifyCode(email, v);
    await syncAccountExchanges();
    navigate("/", { replace: true });
  });

  return (
    <Shell>
      <div className="signin">
        <h1 className="signin__title">Sign in</h1>
        <p className="muted">New here? Same steps: we make your account the first time.</p>
        {!sent ? (
          <form onSubmit={send} className="signin__form">
            <label>
              <span>Email</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn btn--green btn--pill" disabled={busy}>Email me a code</button>
          </form>
        ) : (
          <form onSubmit={finish} className="signin__form">
            <p>We emailed a code to <strong>{email}</strong>. It can take a minute (check Junk).</p>
            <label>
              <span>Code</span>
              <input autoComplete="one-time-code" inputMode="numeric" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            <button className="btn btn--green btn--pill" disabled={busy || !code.trim()}>Sign in</button>
            <p className="muted signin__small">No code in the email? Press and hold its link, choose Copy, and paste it in the box instead.</p>
            <button type="button" className="signin__link" onClick={() => { setSent(false); setCode(""); }}>Use a different email</button>
          </form>
        )}
        {error && <p className="signin__error" role="alert">{error}</p>}
      </div>
    </Shell>
  );
}
