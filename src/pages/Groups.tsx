import { useState, type FormEvent } from "react";
import { GroupList, GroupsHeader } from "../components/GroupList";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { navigate } from "../lib/router";

/** Accepts a full invite/private link or just the code, and opens it. */
function OpenLink() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    const join = v.match(/\/join\/([a-z0-9]{4,16})/i) ?? v.match(/^([a-z0-9]{8})$/i);
    const person = v.match(/\/p\/([A-Za-z0-9_-]{16,64})/);
    if (person) navigate(`/p/${person[1]}`);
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

export function Groups() {
  return (
    <Shell>
      <div className="page-head">
        <GroupsHeader title="My groups" as="h1" />
        <p className="muted page-head__note">Groups you've opened on this device. There are no accounts, so each group is reached by your private link.</p>
      </div>
      <GroupList />
      <OpenLink />
    </Shell>
  );
}
