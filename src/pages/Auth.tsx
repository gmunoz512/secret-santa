import { useEffect, useState, type FormEvent } from "react";
import { AppleLogo, GoogleLogo } from "../components/BrandIcons";
import { BackBar } from "../components/flow";
import { Icon } from "../components/Icon";
import { ErrorNote } from "../components/ui";
import { oauthUrl, sendMagicLink, useProviders, useSession, verifyCode } from "../lib/auth";
import { Link, navigate } from "../lib/router";
import { markOnboarded } from "../lib/saved";

/** Screen 2: create an account (or log in). Accounts are optional. */
export function Auth({ mode }: { mode: "signup" | "login" }) {
  const providers = useProviders();
  const session = useSession();
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [soon, setSoon] = useState<"" | "Apple" | "Google">("");
  const signup = mode === "signup";

  useEffect(() => {
    document.title = `${signup ? "Create your account" : "Log in"} | Santaclaude`;
  }, [signup]);

  useEffect(() => {
    if (session) navigate("/welcome", { replace: true });
  }, [session]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await sendMagicLink(email);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await verifyCode(email, code);
      markOnboarded();
      navigate("/welcome?signed_in=1", { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const oauth = (p: "google" | "apple") => {
    if (providers?.[p]) location.href = oauthUrl(p);
    else setSoon(p === "google" ? "Google" : "Apple");
  };

  const skip = () => {
    markOnboarded();
    navigate("/welcome");
  };

  return (
    <div className="auth">
      <div className="auth__card">
        <div className="auth__art">
          <BackBar href="/start" />
          <img src="/hero-gift.webp" alt="" width={720} height={620} className="auth__gift" />
        </div>
        <div className="auth__body">
          <h1 className="flow-title">{signup ? "Create Your Account" : "Welcome Back"}</h1>
          <p className="auth__lede muted">
            {signup ? "Keep your exchanges on every device. Takes a few seconds." : "Pick up your exchanges on this device."}
          </p>

          <div className="auth__buttons">
            <button type="button" className={`pill-btn ${providers && !providers.apple ? "is-soon" : ""}`} onClick={() => oauth("apple")} aria-describedby={soon === "Apple" ? "auth-soon" : undefined}>
              <AppleLogo /> Continue with Apple
              {providers && !providers.apple && <span className="pill-btn__soon">Soon</span>}
            </button>
            <button type="button" className={`pill-btn ${providers && !providers.google ? "is-soon" : ""}`} onClick={() => oauth("google")} aria-describedby={soon === "Google" ? "auth-soon" : undefined}>
              <GoogleLogo /> Continue with Google
              {providers && !providers.google && <span className="pill-btn__soon">Soon</span>}
            </button>
            {soon && (
              <p id="auth-soon" className="auth__soon" role="status">
                {soon} sign-in is still being set up. Use email for now, or carry on without an account.
              </p>
            )}
            {!emailOpen ? (
              <button type="button" className="pill-btn" onClick={() => setEmailOpen(true)}>
                <Icon name="mail" size={18} /> {signup ? "Sign up with Email" : "Log in with Email"}
              </button>
            ) : !sent ? (
              <form className="auth__email" onSubmit={send}>
                <label htmlFor="auth-email" className="visually-hidden">Email</label>
                <input id="auth-email" type="email" required autoFocus autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button className="btn btn--red btn--pill" disabled={busy}>{busy ? "Sending…" : "Email me a link"}</button>
              </form>
            ) : (
              <form className="auth__sent" onSubmit={verify}>
                <p>
                  <strong>Check {email}.</strong> Tap the link in the email to finish. It opens Santaclaude signed in.
                </p>
                <label htmlFor="auth-code" className="auth__code-label">Got a 6-digit code instead?</label>
                <div className="auth__code">
                  <input id="auth-code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} />
                  <button className="btn btn--outline btn--pill" disabled={busy || code.trim().length < 6}>Verify</button>
                </div>
                <button type="button" className="link-btn" onClick={() => { setSent(false); setCode(""); }}>Use a different email</button>
              </form>
            )}
            <ErrorNote>{error}</ErrorNote>
          </div>

          <div className="or"><span>or</span></div>
          <button type="button" className="btn btn--outline btn--pill btn--block" onClick={skip}>
            Continue without an account
          </button>

          <p className="auth__switch">
            {signup ? (
              <>Already have an account? <Link href="/login">Log in</Link></>
            ) : (
              <>New to Santaclaude? <Link href="/signup">Create an account</Link></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
