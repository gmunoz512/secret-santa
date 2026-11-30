import { useState, type FormEvent } from "react";
import { Shell } from "../components/Shell";
import { ErrorNote, Field, TextArea } from "../components/ui";
import { api } from "../lib/api";
import { navigate } from "../lib/router";
import { getDisplayName, remember, setDisplayName } from "../lib/saved";

export function NewExchange() {
  const [form, setForm] = useState({
    name: "",
    budget: "",
    date: "",
    message: "",
    organizerName: getDisplayName(),
    organizerEmail: "",
    takesPart: true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.createExchange(form);
      remember({ token, name: form.name.trim(), me: form.organizerName.trim() });
      if (!localStorage.getItem("santaclaude:name")) setDisplayName(form.organizerName);
      navigate(`/p/${token}?welcome=organizer`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Create a group</h1>
        <p className="muted page-head__note">One group per gift exchange. You can change any of this later.</p>
      </div>
      <form className="form panel form-panel" onSubmit={submit}>
        <fieldset>
          <legend>The exchange</legend>
          <Field label="Name" placeholder="Munoz family Christmas" required maxLength={80} value={form.name} onChange={set("name")} />
          <div className="field-row">
            <Field label="Budget" optional placeholder="$30" maxLength={40} value={form.budget} onChange={set("budget")} />
            <Field label="Gift swap day" optional type="date" value={form.date} onChange={set("date")} />
          </div>
          <TextArea
            label="Note to everyone"
            optional
            rows={3}
            maxLength={600}
            placeholder="We'll swap after dinner on the 24th. Homemade gifts count!"
            value={form.message}
            onChange={set("message")}
          />
        </fieldset>
        <fieldset>
          <legend>You</legend>
          <div className="field-row">
            <Field label="Your name" required maxLength={60} autoComplete="given-name" value={form.organizerName} onChange={set("organizerName")} />
            <Field label="Email" optional type="email" maxLength={200} autoComplete="email" value={form.organizerEmail} onChange={set("organizerEmail")} />
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={form.takesPart}
              onChange={(e) => setForm((f) => ({ ...f, takesPart: e.target.checked }))}
            />
            <span>
              I'm taking part too
              <small>Untick if you're only organizing. You won't draw a name or be drawn.</small>
            </span>
          </label>
        </fieldset>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn--red btn--large" disabled={busy}>
          {busy ? "Creating…" : "Create group"}
        </button>
      </form>
    </Shell>
  );
}
