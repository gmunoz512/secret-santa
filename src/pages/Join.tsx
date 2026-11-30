import { useEffect, useState, type FormEvent } from "react";
import { InviteHead } from "../components/InviteHead";
import { Shell } from "../components/Shell";
import { ErrorNote, Field } from "../components/ui";
import { api } from "../lib/api";
import { linkToken } from "../lib/auth";
import { navigate } from "../lib/router";
import { getDisplayName, markOnboarded, remember, setDisplayName } from "../lib/saved";
import type { Invite } from "../lib/types";
import { NotFound } from "./NotFound";

/** Invite link: no account needed, just a name. */
export function Join({ code }: { code: string }) {
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState(getDisplayName);
  const [email, setEmail] = useState("");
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
        document.title = `Join ${i.name} | Santaclaude`;
      },
      (e) => setLoadError((e as Error).message),
    );
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!invite) return <Shell><p className="loading muted">Opening invite…</p></Shell>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.join(code, name, email);
      remember({ token, name: invite.name, me: name.trim() });
      markOnboarded();
      if (!localStorage.getItem("santaclaude:name")) setDisplayName(name);
      void linkToken(token);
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
              <p className="muted">No account or password. You'll get a private page that shows who you drew.</p>
              <Field label="Your name" required maxLength={60} autoComplete="name" hint="Use the name everyone knows you by." value={name} onChange={(e) => setName(e.target.value)} />
              <Field label="Email" optional type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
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
