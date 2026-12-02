import { useEffect, useState, type FormEvent } from "react";
import { EntryLoading } from "../components/EntryArtwork";
import { Shell } from "../components/Shell";
import { beginPendingEmail, EmailUnconfirmedError, finishEmailSignIn, isEmailSignInReturn, isPasswordResetReturn, pendingEmailSetup, resendVerification, sendPasswordReset, setPassword, signInWithPassword, signUpWithPassword } from "../auth/session";
import { Link, navigate, useLocation } from "../lib/router";
import { toast } from "../components/Toast";
import { markOnboarded } from "../lib/saved";
import { syncAccountExchanges } from "../auth/account";

type Mode = "signin" | "create" | "forgot" | "sent" | "verify" | "new-password";

/** After any sign-in: pull in the account's Secret Santas and open the home dashboard. */
async function openAccount() {
  markOnboarded();
  if (!(await syncAccountExchanges())) toast("Signed in. Could not refresh exchanges; try again in Settings.");
  navigate("/home", { replace: true });
}

const TITLES: Record<Mode, string> = {
  signin: "Sign in",
  create: "Create your account",
  forgot: "Forgot your password?",
  sent: "Check your email",
  verify: "Verify your email",
  "new-password": "Choose a new password",
};

/** /signin: email + password for everyone. New people create their account and password here. */
export function SignIn() {
  const { search } = useLocation();
  const [mode, setMode] = useState<Mode>(() => (search.get("mode") === "create" ? "create" : search.get("mode") === "forgot" ? "forgot" : "signin"));
  const [resetReturn] = useState(isPasswordResetReturn);
  const [busy, setBusy] = useState(isEmailSignInReturn);
  const [error, setError] = useState("");
  const [verificationNote, setVerificationNote] = useState("");
  const [sentTo, setSentTo] = useState({ email: "", why: "confirm" as "confirm" | "reset" | "signup" });

  // Coming back from a confirmation or reset email link.
  useEffect(() => {
    const callback = finishEmailSignIn();
    if (!callback) return;
    void callback
      .then(() => (resetReturn ? setMode("new-password") : openAccount()))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }, [resetReturn]);

  const go = (next: Mode) => { setMode(next); setError(""); setVerificationNote(""); };
  const run = (fn: (fields: FormData) => Promise<void>) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await fn(fields);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const text = (f: FormData, k: string) => String(f.get(k) ?? "");
  const matching = (f: FormData) => {
    if (text(f, "password") !== text(f, "confirm")) throw new Error("The passwords must match.");
  };

  const openPending = (f: FormData) => {
    beginPendingEmail(text(f, "email"), f.has("remember"));
    setSentTo({ email: text(f, "email").trim(), why: "signup" });
    go("verify");
  };
  const signIn = run(async (f) => {
    try { await signInWithPassword(text(f, "email"), text(f, "password"), f.has("remember")); }
    catch (err) {
      if (err instanceof EmailUnconfirmedError) {
        beginPendingEmail(text(f, "email"), f.has("remember"));
        setSentTo({ email: text(f, "email").trim(), why: "confirm" });
        go("verify");
        return;
      }
      throw err;
    }
    await openAccount();
  });
  const create = run(async (f) => {
    matching(f);
    const result = await signUpWithPassword(text(f, "email"), text(f, "password"), f.has("remember"));
    if (result === "signed-in") return openAccount();
    openPending(f);
  });
  const forgot = run(async (f) => {
    await sendPasswordReset(text(f, "email"));
    setSentTo({ email: text(f, "email").trim(), why: "reset" });
    setMode("sent");
  });
  const newPassword = run(async (f) => {
    matching(f);
    await setPassword(text(f, "password"));
    await openAccount();
  });

  const email = <label><span>Email</span><input type="email" name="email" autoComplete="username" defaultValue={pendingEmailSetup()?.email ?? ""} required /></label>;
  const remember = (
    <label className="signin__remember">
      <input type="checkbox" name="remember" defaultChecked />
      <span>Remember me on this browser</span>
    </label>
  );
  const choose = (
    <>
      <label><span>Password</span><input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      <label><span>Confirm password</span><input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
      <p className="muted signin__small">At least 8 characters.</p>
    </>
  );

  if (busy && mode !== "forgot" && mode !== "sent" && mode !== "verify") return <EntryLoading label="Signing in…" />;

  return (
    <Shell>
      <div className="signin">
        <h1 className="signin__title">{mode === "verify" && sentTo.why === "signup" ? "Finish account setup" : TITLES[mode]}</h1>
        <p className="muted signin__small"><Link href="/privacy">Privacy &amp; data use</Link></p>
        {mode === "signin" && <p className="muted">Sign in with your verified email to access your exchanges.</p>}
        {mode === "create" && <p className="muted">You can get started as a guest while you verify your email. Verification is required to sign in and recover linked exchanges.</p>}

        {mode === "signin" && (
          <form className="signin__form" onSubmit={signIn}>
            {email}
            <label><span>Password</span><input type="password" name="password" autoComplete="current-password" required /></label>
            {remember}
            <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        )}

        {mode === "create" && (
          <form className="signin__form" onSubmit={create}>
            {email}
            {choose}
            {remember}
            <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
          </form>
        )}

        {mode === "forgot" && (
          <form className="signin__form" onSubmit={forgot}>
            <p className="muted">We'll email you a link to choose a new password.</p>
            {email}
            <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Sending…" : "Email me a reset link"}</button>
          </form>
        )}

        {mode === "sent" && (
          <p>
            {sentTo.why === "confirm"
              ? <>To finish creating your account, open the confirmation link we sent to <strong>{sentTo.email}</strong> on this device. It can take a minute (check Junk).</>
              : <>If <strong>{sentTo.email}</strong> has an account, a reset link is on its way. Open it on this device to choose a new password.</>}
          </p>
        )}

        {mode === "verify" && (
          <div className="signin__form">
            {sentTo.why === "signup" ? <>
              <p>You are not signed in yet. If you already have an account for <strong>{sentTo.email}</strong>, sign in using your existing password instead.</p>
              <p className="muted">If you're new, check your inbox (including Spam or Junk) for a confirmation email, then sign in.</p>
              <button type="button" className="btn btn--green btn--pill" disabled={busy} onClick={() => go("signin")}>Sign in to your account</button>
              <button type="button" className="signin__link" disabled={busy} onClick={() => go("forgot")}>Forgot your password?</button>
            </> : <>
              <p>Your email <strong>{sentTo.email}</strong> is not verified yet. You are not signed in.</p>
              <p className="muted">Open the confirmation email, then sign in with your password. Check Spam or Junk if you cannot find it. You can still use a private invitation as a guest.</p>
            </>}
            <button type="button" className="btn btn--green btn--pill" disabled={busy} onClick={async () => {
              setBusy(true); setError(""); setVerificationNote("");
              try { await resendVerification(sentTo.email, pendingEmailSetup()?.remember ?? true); setVerificationNote("If confirmation is pending, a new link has been sent. Open it in this browser."); }
              catch (e) { setError((e as Error).message); }
              finally { setBusy(false); }
            }}>{busy ? "Sending…" : "Resend verification email"}</button>
            {verificationNote && <p role="status" className="muted">{verificationNote}</p>}
            <button type="button" className="signin__link" disabled={busy} onClick={() => { markOnboarded(); navigate("/home", { replace: true }); }}>Continue as guest</button>
          </div>
        )}

        {mode === "new-password" && (
          <form className="signin__form" onSubmit={newPassword}>
            {choose}
            <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
          </form>
        )}

        {error && <p className="signin__error" role="alert">{error}</p>}

        <div className="signin__links">
          {(mode === "signin" || mode === "create") && <Link href="/name" className="signin__link">Continue as guest</Link>}
          {mode === "signin" && <>
            <button type="button" className="signin__link" onClick={() => go("create")}>New here? Create an account</button>
            <button type="button" className="signin__link" onClick={() => go("forgot")}>Forgot password?</button>
          </>}
          {mode !== "signin" && mode !== "new-password" && (
            <button type="button" className="signin__link" onClick={() => go("signin")}>Back to sign in</button>
          )}
        </div>
      </div>
    </Shell>
  );
}
