import { useState, type FormEvent } from "react";
import { signInAdminWithPassword } from "../auth/session";
import { Shell } from "../components/Shell";
import { Link } from "../lib/router";
import { markOnboarded } from "../lib/saved";

export function AdminSignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await signInAdminWithPassword(String(fields.get("email")), String(fields.get("password")), fields.has("remember"));
      markOnboarded();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className="signin">
        <h1 className="signin__title">Gift admin sign-in</h1>
        <form className="signin__form" onSubmit={submit}>
          <label>
            <span>Email</span>
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <label className="signin__remember">
            <input type="checkbox" name="remember" />
            <span>Remember me on this browser</span>
          </label>
          <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        {error && <p className="signin__error" role="alert">{error}</p>}
        <Link href="/signin?next=admin-password" className="signin__link">Set or reset your password</Link>
      </div>
    </Shell>
  );
}
