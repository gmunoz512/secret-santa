import { useEffect, useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { finishEmailSignIn, isAdminPasswordEmail, isEmailSignInReturn, sendSignInEmail, signInFrom, verifyCode } from "../auth/session";
import { Link, navigate } from "../lib/router";
import { markOnboarded } from "../lib/saved";
import { syncAccountExchanges } from "../auth/account";

async function openAccount(forAdminPassword: boolean) {
  markOnboarded();
  await syncAccountExchanges();
  navigate(forAdminPassword ? "/admin/gifts?password=1" : "/", { replace: true });
}

export function SignIn() {
  const [forAdminPassword] = useState(() => new URLSearchParams(location.search).get("next") === "admin-password"
    || (isEmailSignInReturn() && isAdminPasswordEmail()));
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(isEmailSignInReturn);
  const [error, setError] = useState("");

  useEffect(() => {
    const callback = finishEmailSignIn();
    if (!callback) return;
    void callback.then(() => openAccount(forAdminPassword)).catch((err: Error) => {
      setError(err.message);
      setBusy(false);
    });
  }, [forAdminPassword]);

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
    await sendSignInEmail(email, forAdminPassword);
    setSent(true);
  });
  const finish = run(async () => {
    const v = code.trim();
    if (/^https?:\/\//.test(v)) await signInFrom(v);
    else await verifyCode(email, v);
    await openAccount(forAdminPassword);
  });

  return (
    <Shell>
      <div className="signin">
        <h1 className="signin__title">{forAdminPassword ? "Set or reset your admin password" : "Sign in"}</h1>
        <p className="muted">{forAdminPassword ? "Verify your admin email to choose a password." : "New here? Same steps: we make your account the first time."}</p>
        {!sent ? (
          <form onSubmit={send} className="signin__form">
            <label>
              <span>Email</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn btn--green btn--pill" disabled={busy}>Send sign-in email</button>
          </form>
        ) : (
          <form onSubmit={finish} className="signin__form">
            <p>We sent a sign-in email to <strong>{email}</strong>. It can take a minute (check Junk).</p>
            <label>
              <span>Code or sign-in link</span>
              <input autoComplete="one-time-code" placeholder="Enter a code or paste the link" value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            <button className="btn btn--green btn--pill" disabled={busy || !code.trim()}>Sign in</button>
            <p className="muted signin__small">Open the email link in this browser, or copy it and paste it above. If the email contains a code, you can enter it here.</p>
            <button type="button" className="signin__link" onClick={() => { setSent(false); setCode(""); }}>Use a different email</button>
          </form>
        )}
        {error && <p className="signin__error" role="alert">{error}</p>}
        <Link href="/admin/gifts" className="signin__link">Gift admin sign-in</Link>
      </div>
    </Shell>
  );
}
