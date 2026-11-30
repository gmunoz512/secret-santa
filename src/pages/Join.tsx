import { useEffect, useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { ErrorNote, Field } from "../components/ui";
import { api } from "../lib/api";
import { countdownLabel, daysUntil, formatDate } from "../lib/format";
import { navigate } from "../lib/router";
import { remember } from "../lib/saved";
import type { Invite } from "../lib/types";
import { NotFound } from "./NotFound";

export function Join({ code }: { code: string }) {
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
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
        document.title = `Join ${i.name} on Twine`;
      },
      (e) => setLoadError((e as Error).message),
    );
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!invite) return <Shell><p className="loading">Opening invite…</p></Shell>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.join(code, name, email);
      remember({ token, name: invite.name, me: name.trim() });
      navigate(`/p/${token}?welcome=joined`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const date = formatDate(invite.exchange_date);
  const countdown = countdownLabel(daysUntil(invite.exchange_date));

  return (
    <Shell>
      <p className="kicker">{invite.organizer_name ? `${invite.organizer_name} invited you to a Secret Santa` : "You're invited to a Secret Santa"}</p>
      <h1 className="display display--md">{invite.name}</h1>
      <dl className="facts">
        {invite.budget && (
          <div>
            <dt>Budget</dt>
            <dd>{invite.budget}</dd>
          </div>
        )}
        {date && (
          <div>
            <dt>Gift swap</dt>
            <dd>
              {date}
              {countdown && <span className="facts__sub">{countdown}</span>}
            </dd>
          </div>
        )}
        <div>
          <dt>Joined so far</dt>
          <dd>{invite.people.length === 0 ? "Nobody yet" : invite.people.join(", ")}</dd>
        </div>
      </dl>
      {invite.message && <blockquote className="note">{invite.message}</blockquote>}

      {invite.status === "drawn" ? (
        <div className="panel">
          <p>Names have already been drawn, so this exchange is closed. Ask {invite.organizer_name ?? "the organizer"} to reset the draw if you should be in it.</p>
        </div>
      ) : (
        <form className="form panel" onSubmit={submit}>
          <h2 className="section-title">Join in</h2>
          <Field label="Your name" required maxLength={60} autoComplete="name" hint="Use the name everyone knows you by." value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Email" optional type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn--primary btn--large" disabled={busy}>
            {busy ? "Joining…" : "Join exchange"}
          </button>
        </form>
      )}
    </Shell>
  );
}
