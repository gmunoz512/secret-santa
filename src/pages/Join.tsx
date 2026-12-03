import { forgetPendingInvite, rememberPendingInvite } from "../lib/pendingInvites";
import { useEffect, useState, type FormEvent } from "react";
import { ContactField } from "../components/ContactField";
import { checkContact, emptyContact } from "../lib/contact";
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
  const [contact, setContact] = useState(emptyContact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.getInvite(code).then(
      (i) => {
        if (!active) return;
        if (!i) {
          forgetPendingInvite(code);
          setLoadError("This invite link isn't valid. Check you copied all of it, or ask the organizer to send it again.");
          return;
        }
        rememberPendingInvite(code, i.name);
        setInvite(i);
        document.title = `Join ${i.name} | Santaclo`;
      },
      (e) => { if (active) setLoadError((e as Error).message); },
    );
    return () => { active = false; };
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!invite) return <EntryLoading label="Opening invite…" />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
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
      forgetPendingInvite(code);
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
          {invite.people.length > 0 && (
            <section className="panel">
              <h2 className="subhead">Already in</h2>
              <p className="muted">{invite.people.join(", ")}</p>
            </section>
          )}
          {closed ? (
            <section className="panel">
              <h2 className="subhead">Names are already drawn</h2>
              <p className="muted">This exchange is closed to new people. Ask {invite.organizer_name ?? "the organizer"} to reset the draw if you should be in it.</p>
            </section>
          ) : (
            <form className="panel form-stack" onSubmit={submit}>
              <h2 className="subhead">Join in</h2>
              <p className="muted">No account or password. You'll get a private page that shows who you drew, and we'll send you the link so only you see it.</p>
              <Field label="Your name" required maxLength={60} autoComplete="name" hint="Use the name everyone knows you by." value={name} onChange={(e) => setName(e.target.value)} />
              <ContactField value={contact} onChange={(d) => { setContact(d); setError(""); }} />
              <ErrorNote>{error}</ErrorNote>
              <button className="btn btn--red btn--large btn--pill btn--block" disabled={busy}>
                {busy ? "Joining…" : "Join exchange"}
              </button>
            </form>
          )}
        </div>
      </div>
    </Shell>
  );
}
