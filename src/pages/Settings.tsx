import { useState, type FormEvent } from "react";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { toast } from "../components/Toast";
import { Field } from "../components/ui";
import { useGroups } from "../lib/groups";
import { forgetAll, getDisplayName, setDisplayName } from "../lib/saved";

export function Settings() {
  const { groups } = useGroups();
  const [name, setName] = useState(getDisplayName);
  const count = groups?.length ?? 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    setDisplayName(name);
    toast("Saved");
  };

  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Settings</h1>
        <p className="muted page-head__note">Santaclaude has no accounts. These settings live on this device only.</p>
      </div>
      <div className="settings">
        <section className="panel">
          <h2 className="subhead">Your name</h2>
          <form className="settings__row" onSubmit={save}>
            <Field label="Shown on your avatar and filled in when you join a group" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <button className="btn btn--green">Save</button>
          </form>
        </section>

        <section className="panel">
          <h2 className="subhead">Groups on this device</h2>
          <p className="muted">
            {count === 0 ? "No groups saved here." : `${count} group${count === 1 ? "" : "s"} saved here.`} Forgetting them only removes them from this device; your private links keep working.
          </p>
          <button
            type="button"
            className="btn btn--outline btn--danger"
            disabled={count === 0}
            onClick={() => {
              if (confirm("Forget every group on this device? Keep your private links if you want to get back in.")) {
                forgetAll();
                toast("Forgot all groups on this device");
              }
            }}
          >
            <Icon name="trash" /> Forget all groups
          </button>
        </section>

        <section className="panel">
          <h2 className="subhead">How privacy works</h2>
          <ul className="facts-list">
            <li><Icon name="link" /> Everyone gets a private link. Anyone holding it can see that person's page, so don't share yours.</li>
            <li><Icon name="shuffle" /> Names are drawn on the server. Nobody sees the full list, not even the organizer.</li>
            <li><Icon name="message" /> Messages to your giftee show as "Secret Santa", never your name.</li>
          </ul>
        </section>
      </div>
    </Shell>
  );
}
