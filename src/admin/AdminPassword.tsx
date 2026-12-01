import { useState, type FormEvent } from "react";
import { setAdminPassword, signedInEmail } from "../auth/session";
import { useLocation } from "../lib/router";

export function AdminPassword() {
  const { search } = useLocation();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get("password"));
    if (password !== fields.get("confirm")) {
      setMessage({ error: true, text: "The passwords must match." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await setAdminPassword(password);
      form.reset();
      setMessage({ error: false, text: "Password saved. Use it the next time you sign in." });
    } catch (err) {
      setMessage({ error: true, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="adm-card adm-password" open={search.get("password") === "1" || undefined}>
      <summary className="adm-card__title">Set or change admin password</summary>
      <form className="signin__form" onSubmit={submit}>
        <label>
          <span>Email</span>
          <input type="email" name="email" autoComplete="username" value={signedInEmail() ?? ""} readOnly />
        </label>
        <label>
          <span>New password</span>
          <input type="password" name="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label>
          <span>Confirm password</span>
          <input type="password" name="confirm" autoComplete="new-password" minLength={8} required />
        </label>
        <button className="btn btn--green btn--pill" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
        {message && <p role={message.error ? "alert" : "status"} className={message.error ? "adm-error" : "adm-note"}>{message.text}</p>}
      </form>
    </details>
  );
}
