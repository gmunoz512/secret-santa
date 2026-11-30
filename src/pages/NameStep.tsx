import { useEffect, useState, type FormEvent } from "react";
import { BackBar, Sheet } from "../components/flow";
import { OpenLink } from "../components/OpenLink";
import { cleanName, NAME_MAX } from "../lib/names";
import { navigate } from "../lib/router";
import { getDisplayName, markOnboarded, setDisplayName } from "../lib/saved";

/**
 * Screen 2: "What's your name?". No accounts: the name is saved on this
 * device and filled in when you create or join an exchange.
 */
export function NameStep() {
  const [name, setName] = useState(getDisplayName);
  const [error, setError] = useState("");
  const [pasting, setPasting] = useState(false);
  useEffect(() => {
    document.title = "What's your name? | Santaclaude";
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
          <BackBar href="/start" />
          <img src="/hero-gift.webp" alt="" width={720} height={620} className="auth__gift" />
        </div>
        <div className="auth__body">
          <h1 className="flow-title">What's Your Name?</h1>
          <p className="auth__lede muted">It goes on your invites and your gift tag. No account or password, ever.</p>
          <form className="auth__email" onSubmit={submit} noValidate>
            <label htmlFor="your-name" className="visually-hidden">Your name</label>
            <input
              id="your-name" autoFocus autoComplete="name" maxLength={NAME_MAX} placeholder="e.g. German Munoz" value={name}
              aria-invalid={error ? true : undefined} aria-describedby={error ? "your-name-error" : "your-name-hint"}
              onChange={(e) => { setName(e.target.value); setError(""); }}
            />
            {error ? <p id="your-name-error" className="name-edit__error" role="alert">{error}</p> : <p id="your-name-hint" className="auth__hint">Saved on this device only. You can change it in Settings.</p>}
            <button className="btn btn--red btn--large btn--pill btn--block">Continue</button>
          </form>
          <div className="or"><span>or</span></div>
          <button type="button" className="btn btn--outline btn--pill btn--block" onClick={() => setPasting(true)}>
            Have a link? Paste it
          </button>
          <p className="auth__switch">Got an invite? Just open it. Your private link brings you back on any device.</p>
        </div>
      </div>
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink label="Paste an invite, personal invite or your private link" id="name-open-link" autoFocus />
      </Sheet>
    </div>
  );
}
