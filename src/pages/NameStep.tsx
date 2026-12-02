import { useEffect, useState, type FormEvent } from "react";
import { BackBar, Sheet } from "../components/flow";
import { OpenLink } from "../components/OpenLink";
import { cleanName, NAME_MAX } from "../lib/names";
import { Link, navigate } from "../lib/router";
import { getDisplayName, markOnboarded, setDisplayName } from "../lib/saved";

/**
 * Screen 2: "What's your name?". For guests, the name is saved on this
 * device and filled in when you create or join an exchange.
 */
export function NameStep() {
  const [name, setName] = useState(getDisplayName);
  const [error, setError] = useState("");
  const [pasting, setPasting] = useState(false);
  useEffect(() => {
    document.title = "What's your name? | Santaclo";
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = cleanName(name);
    if (!clean) return setError("Type the name your friends know you by.");
    setDisplayName(clean);
    markOnboarded();
    navigate("/welcome");
  };

  return (
    <div className="auth">
      <div className="auth__card">
        <div className="auth__art">
          <BackBar href="/" />
          <img src="/hero-gift.webp" alt="" width={720} height={620} className="auth__gift" />
        </div>
        <div className="auth__body">
          <h1 className="flow-title">What's Your Name?</h1>
          <p className="auth__lede muted">It goes on your invites and your gift tag. You can use Santaclo as a guest — no account required.</p>
          <form className="auth__email" onSubmit={submit} noValidate>
            <label htmlFor="your-name" className="visually-hidden">Your name</label>
            <input
              id="your-name" autoFocus autoComplete="name" maxLength={NAME_MAX} placeholder="e.g. German Munoz" value={name}
              aria-invalid={error ? true : undefined} aria-describedby={error ? "your-name-error" : "your-name-hint"}
              onChange={(e) => { setName(e.target.value); setError(""); }}
            />
            {error ? <p id="your-name-error" className="name-edit__error" role="alert">{error}</p> : <p id="your-name-hint" className="auth__hint">Saved on this device only. You can change it in Settings.</p>}
            <button className="btn btn--red btn--large btn--pill btn--block">Continue as guest</button>
          </form>
          <div className="or"><span>or</span></div>
          <Link href="/signin?mode=create" className="btn btn--green btn--pill btn--block">Create an account</Link>
          <p className="auth__switch">Already registered? <Link href="/signin">Sign in</Link></p>
          <button type="button" className="btn btn--outline btn--pill btn--block" onClick={() => setPasting(true)}>
            Have a link? Paste it
          </button>
          <p className="auth__switch">Got an invite? Just open it. Your private link brings you back on any device.</p>
          <p className="auth__switch"><Link href="/privacy">Privacy &amp; data use</Link></p>
        </div>
      </div>
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink label="Paste an invite, personal invite or your private link" id="name-open-link" autoFocus />
      </Sheet>
    </div>
  );
}
