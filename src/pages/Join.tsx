import { useEffect, useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { ErrorNote, Field } from "../components/ui";
import { api } from "../lib/api";
import { countdownLabel, daysUntil, formatShortDate } from "../lib/format";
import { navigate } from "../lib/router";
import { getDisplayName, remember, setDisplayName } from "../lib/saved";
import { Icon } from "../components/Icon";
import type { Invite } from "../lib/types";
import { NotFound } from "./NotFound";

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
      if (!localStorage.getItem("santaclaude:name")) setDisplayName(name);
      navigate(`/p/${token}?welcome=joined`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const date = formatShortDate(invite.exchange_date);
  const countdown = countdownLabel(daysUntil(invite.exchange_date));

  return (
    <Shell>
      <div className="join">
      <header className="exchange-head">
        <div className="group-card__head">
          <span className="group-card__icon"><Icon name="gift" size={24} /></span>
          <div className="group-card__titles">
            <p className="exchange-head__hi">{invite.organizer_name ? `${invite.organizer_name} invited you to a Secret Santa` : "You're invited to a Secret Santa"}</p>
            <h1 className="exchange-head__title">{invite.name}</h1>
          </div>
        </div>
        <dl className="stats">
          <div className="stat">
            <Icon name="calendar" className="stat__icon" />
            <dt>Exchange date</dt>
            <dd>
              {date ?? "Not set"}
              {countdown && <span className="stat__sub">{countdown}</span>}
            </dd>
          </div>
          <div className="stat">
            <Icon name="wallet" className="stat__icon" />
            <dt>Budget</dt>
            <dd>{invite.budget ?? "Not set"}</dd>
          </div>
          <div className="stat stat--wide">
            <Icon name="users" className="stat__icon" />
            <dt>Joined so far</dt>
            <dd>{invite.people.length === 0 ? "Nobody yet" : invite.people.join(", ")}</dd>
          </div>
        </dl>
      </header>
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
          <button className="btn btn--red btn--large" disabled={busy}>
            {busy ? "Joining…" : "Join exchange"}
          </button>
        </form>
      )}
      </div>
    </Shell>
  );
}
