import { useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { checkContact, emptyContact } from "../lib/contact";
import { ContactField } from "./ContactField";
import { ErrorNote } from "./ui";

/**
 * "Lost your link?": re-sends private links to an email or number on file.
 * The answer is the same whether or not it matches anyone, so nobody can use
 * this to find out who's in an exchange.
 */
export function LostLinkForm({ onDone }: { onDone?: () => void }) {
  const [contact, setContact] = useState(emptyContact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = checkContact(contact, true);
    if (!c.ok || !c.contact) {
      setError(c.ok ? "Enter the email or phone number you used." : c.error);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.requestLostLinks(c.contact);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="lost-link form-stack" role="status">
        <p className="notice lost-link__done">If that matches someone in an exchange, we've sent their links.</p>
        <p className="muted small">It can take a minute. Nothing yet? Check spam, or ask your organizer to resend it from the exchange page.</p>
        {onDone && (
          <button type="button" className="btn btn--outline btn--pill" onClick={onDone}>Done</button>
        )}
      </div>
    );
  }

  return (
    <form className="lost-link form-stack" onSubmit={submit}>
      <p className="muted">Enter the email or mobile number you joined with and we'll send your private links again.</p>
      <ContactField
        value={contact}
        label="I joined with my"
        onChange={(d) => { setContact(d); setError(""); }}
        hint="We'll only send links to the contact saved for that person, never to anyone else."
      />
      <ErrorNote>{error}</ErrorNote>
      <button className="btn btn--red btn--pill btn--block" disabled={busy}>{busy ? "Sending…" : "Send my links"}</button>
    </form>
  );
}
