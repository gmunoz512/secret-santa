import { useState, type FormEvent } from "react";
import { GroupList, GroupsHeader } from "../components/GroupList";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { navigate } from "../lib/router";
import { useSession } from "../lib/auth";

/** Accepts a full invite/private link or just the code, and opens it. */
function OpenLink() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    const join = v.match(/\/join\/([a-z0-9]{4,16})/i) ?? v.match(/^([a-z0-9]{8})$/i);
    const person = v.match(/\/p\/([A-Za-z0-9_-]{16,64})/);
    const claim = v.match(/\/claim\/([a-z0-9]{4,16})/i);
    if (person) navigate(`/p/${person[1]}`);
    else if (claim) navigate(`/claim/${claim[1].toLowerCase()}`);
    else if (join) navigate(`/join/${join[1].toLowerCase()}`);
    else setError("That doesn't look like a Santaclaude link. Paste the whole link someone sent you.");
  };
  return (
    <form className="open-link" onSubmit={submit}>
      <label htmlFor="open-link">Have a link from someone?</label>
      <div className="open-link__row">
        <input id="open-link" value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} placeholder="Paste an invite or private link" inputMode="url" />
        <button className="btn btn--outline" disabled={!value.trim()}>Open</button>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </form>
  );
}

export function Exchanges() {
  const session = useSession();
  return (
    <Shell>
      <div className="page-head">
        <GroupsHeader title="My exchanges" as="h1" />
        <p className="muted page-head__note">
          {session ? `Synced to ${session.email}, so they follow you to any device.` : "Exchanges you've opened on this device. Sign in to keep them on every device."}
        </p>
      </div>
      <GroupList />
      <OpenLink />
    </Shell>
  );
}
