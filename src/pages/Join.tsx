import { useEffect, useState, type FormEvent } from "react";
import { ContactField } from "../components/ContactField";
import { checkContact, emptyContact } from "../lib/contact";
import { Initial, InviteActions, Sheet } from "../components/flow";
import { Icon } from "../components/Icon";
import { LostLinkForm } from "../components/LostLink";
import { InviteHead } from "../components/InviteHead";
import { EntryLoading } from "../components/EntryArtwork";
import { Shell } from "../components/Shell";
import { ErrorNote, Field } from "../components/ui";
import { api } from "../lib/api";
import { navigate } from "../lib/router";
import { getDisplayName, markOnboarded, remember, setDisplayName } from "../lib/saved";
import type { Invite } from "../lib/types";
import { NotFound } from "./NotFound";

/** Invite link: no account needed, just a name. */
export function Join({ code }: { code: string }) {
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState(getDisplayName);
  const [selected, setSelected] = useState("");
  const [recover, setRecover] = useState(false);
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [contact, setContact] = useState(emptyContact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getInvite(code).then(
      (i) => {
        if (!i) {
          setLoadError("This invite link isn't valid. Check you copied all of it, or ask the organizer to send it again.");
          return;
        }
        setInvite(i);
        document.title = `Join ${i.name} | Santaclo`;
      },
      (e) => setLoadError((e as Error).message),
    );
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!invite) return <EntryLoading label="Opening invite…" />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (invite.people.some(p => p.trim().toLowerCase() === name.trim().toLowerCase())) {
      setError("Your name is already on the list. Select it to recover your private link.");
      return;
    }
    const c = checkContact(contact, true);
    if (!c.ok) {
      setError(c.error);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { token } = await api.join(code, name, c.contact);
      remember({ token, name: invite.name, me: name.trim() });
      markOnboarded();
      if (!localStorage.getItem("santaclaude:name")) setDisplayName(name);
      navigate(`/p/${token}?welcome=joined`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const closed = invite.status !== "open";

  return (
    <Shell>
      <div className="join-page">
        <InviteHead e={invite} people={invite.people.length} />
        <div className="join-page__side">
          <section className="panel invite-roster">
            <div className="invite-roster__head">
              <h2 className="subhead">The guest list</h2>
              <span className="invite-roster__count">{invite.people.length} invited</span>
            </div>
            <p className="muted">Find your name and confirm you're on the list.</p>
            {invite.people.length > 0 ? <div className="invite-roster__names" role="radiogroup" aria-label="Select your name">
              {invite.people.map(person => (
                <label key={person} className={`invite-roster__person${selected === person ? " is-selected" : ""}`}>
                  <input type="radio" name="invite-person" value={person} checked={selected === person} onChange={() => { setSelected(person); setAdding(false); setError(""); }} />
                  <Initial name={person} />
                  <span>{person}</span>
                </label>
              ))}
            </div> : <p className="muted">No names yet. Be the first to join!</p>}
            {invite.people.length > 0 && <button type="button" className="btn btn--green btn--pill btn--block festive-glass-green" disabled={!selected} onClick={() => setRecover(true)}><Icon name="check" size={18} /> {selected ? "Confirm my name" : "Select your name"}</button>}
            {!closed && <button type="button" className="btn btn--outline btn--pill btn--block" onClick={() => { setSelected(""); setAdding(true); setError(""); }}>My name isn't listed</button>}
            {closed && <p className="muted small">Names have been drawn. Contact the organizer if your name is missing.</p>}
            {!closed && <button type="button" className="btn btn--red btn--pill btn--block" onClick={() => setSharing(true)}><Icon name="send" size={18} /> Invite others</button>}
          </section>
          {!closed && adding && (
            <form className="panel form-stack" onSubmit={submit}>
              <h2 className="subhead">Join the exchange</h2>
              <p className="muted">No account needed. We'll send you your own private link.</p>
              <Field label="Your name" required maxLength={60} autoComplete="name" hint="Use the name everyone knows you by." value={name} onChange={(e) => setName(e.target.value)} />
              <ContactField value={contact} onChange={(d) => { setContact(d); setError(""); }} />
              <ErrorNote>{error}</ErrorNote>
              <button className="btn btn--red btn--large btn--pill btn--block" disabled={busy}>{busy ? "Joining…" : "Join exchange"}</button>
              <button type="button" className="link-button" onClick={() => setAdding(false)}>Back to guest list</button>
            </form>
          )}
        </div>
      </div>
      <Sheet open={recover} onClose={() => setRecover(false)} title={selected ? `Hi ${selected}!` : "Confirm your name"}>
        <div className="section-stack">
          <p className="muted">Your name is on the list! To protect your Secret Santa, use your private link or request it at the contact already on file. If the organizer hasn’t saved a contact for you, ask for your personal invite.</p>
          <LostLinkForm onDone={() => setRecover(false)} />
        </div>
      </Sheet>
      <Sheet open={sharing} onClose={() => setSharing(false)} title="Invite others">
        <InviteActions url={`${location.origin}/join/${code}`} exchangeName={invite.name} organizer={invite.organizer_name} />
      </Sheet>
    </Shell>
  );
}
