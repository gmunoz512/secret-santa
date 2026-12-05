import { useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { checkContact, emptyContact } from "../lib/contact";
import { ContactField } from "./ContactField";
import { ErrorNote } from "./ui";
import { useSendingStatus } from "./Delivery";
import { Link } from "../lib/router";

/**
 * "Lost your link?": re-sends private links to an email or number on file.
 * The answer is the same whether or not it matches anyone, so nobody can use
 * this to find out who's in an exchange.
 */
export function LostLinkForm({ onDone }: { onDone?: () => void }) {
  const [contact, setContact] = useState(emptyContact);
  const status = useSendingStatus();
  const available = contact.kind === "email" && status?.email === true;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !available) return;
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
        <p className="notice lost-link__done">If that matches someone in an exchange, we've requested their links.</p>
        <p className="muted small">Delivery is not guaranteed. Check spam, or ask your organizer for help if nothing arrives.</p>
        {onDone && (
          <button type="button" className="btn btn--outline btn--pill" onClick={onDone}>Done</button>
        )}
      </div>
    );
  }

  return (
    <form className="lost-link form-stack" onSubmit={submit}>
      <p className="muted">Enter the email you joined with and we'll send your private links again. Phone-only links must be reopened from your saved private link.</p>
      <ContactField
        value={contact}
        label="I joined with my"
        onChange={(d) => { setContact(d); setError(""); }}
        hint="We'll only send links to the contact saved for that person, never to anyone else."
      />
      {!available && <p className="muted small" role="status">{status ? "This delivery channel is unavailable right now. Use the email saved for this exchange, or open your original private link." : "Checking whether links can be sent…"}</p>}
      <p className="muted small">Have a verified account? <Link href="/signin">Sign in</Link> to recover your exchanges without requesting a new link. You can also reopen your original private link from your browser history.</p>
      <ErrorNote>{error}</ErrorNote>
      <button className="btn btn--red btn--pill btn--block" disabled={busy || !available}>{busy ? "Requesting…" : "Send my links"}</button>
    </form>
  );
}
