import { useState, type FormEvent } from "react";
import { routeForPastedLink } from "../lib/links";
import { navigate } from "../lib/router";
import { ErrorNote } from "./ui";

/** "Have a link? Paste it": opens an invite, personal or private link on this device. */
export function OpenLink({ label = "Have a link? Paste it", id = "open-link", autoFocus = false }: { label?: string; id?: string; autoFocus?: boolean }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const to = routeForPastedLink(value);
    if (to) navigate(to);
    else setError("That doesn't look like a Santaclaude link. Paste the whole link someone sent you, or the one from your own private page.");
  };
  return (
    <form className="open-link" onSubmit={submit}>
      <label htmlFor={id}>{label}</label>
      <div className="open-link__row">
        <input id={id} value={value} autoFocus={autoFocus} onChange={(e) => { setValue(e.target.value); setError(""); }} placeholder="Paste an invite or private link" inputMode="url" autoComplete="off" />
        <button className="btn btn--outline" disabled={!value.trim()}>Open</button>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </form>
  );
}
