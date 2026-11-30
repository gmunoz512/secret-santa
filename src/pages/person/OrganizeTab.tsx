import { useState, type FormEvent } from "react";
import { ErrorNote, Field, ShareLink, TextArea } from "../../components/ui";
import { api } from "../../lib/api";
import type { MyView } from "../../lib/types";

type Props = { token: string; view: MyView; reload: () => Promise<void> };

export function OrganizeTab({ token, view, reload }: Props) {
  const { exchange, participants, exclusions = [], me } = view;
  const drawn = exchange.status === "drawn";
  const inDraw = participants.filter((p) => p.takes_part);
  const nameOf = (id: string) => participants.find((p) => p.id === id)?.name ?? "Someone";
  const inviteUrl = `${location.origin}/join/${exchange.invite_code}`;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pair, setPair] = useState({ a: "", b: "" });
  const [confirmReset, setConfirmReset] = useState(false);

  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      await reload();
      if (done) setNotice(done);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addExclusion = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(() => api.addExclusion(token, pair.a, pair.b))) setPair({ a: "", b: "" });
  };

  return (
    <div className="organize">
      <section className="block block--feature">
        <h2 className="section-title">{drawn ? "Names are drawn" : "Draw names"}</h2>
        {drawn ? (
          <>
            <p className="block__intro">
              Everyone can now open their own page to see who they drew. Nobody else can see the matches, including you.
            </p>
            {confirmReset ? (
              <div className="confirm">
                <p>Reset the draw? Everyone's match and all anonymous messages will be deleted, and you can draw again.</p>
                <div className="row">
                  <button type="button" className="btn btn--danger" disabled={busy} onClick={async () => { if (await run(() => api.resetDraw(token), "Draw reset. You can change the group and draw again.")) setConfirmReset(false); }}>
                    Reset the draw
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => setConfirmReset(false)}>
                    Keep it
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn--quiet" onClick={() => setConfirmReset(true)}>
                Reset the draw…
              </button>
            )}
          </>
        ) : (
          <>
            <p className="block__intro">
              {inDraw.length < 3
                ? `You need at least 3 people. ${inDraw.length === 0 ? "Nobody has" : `${inDraw.length} ${inDraw.length === 1 ? "person has" : "people have"}`} joined so far.`
                : `${inDraw.length} people, ${exclusions?.length ?? 0} ${exclusions?.length === 1 ? "pair" : "pairs"} kept apart. Once you draw, the group is locked and everyone sees their match.`}
            </p>
            <button type="button" className="btn btn--accent btn--large" disabled={busy || inDraw.length < 3} onClick={() => run(() => api.draw(token), "Names drawn. Tell everyone to open their page.")}>
              {busy ? "Drawing…" : "Draw names"}
            </button>
          </>
        )}
        <ErrorNote>{error}</ErrorNote>
        {notice && <p className="notice" role="status">{notice}</p>}
      </section>

      {!drawn && (
        <section className="block">
          <h2 className="section-title">Invite people</h2>
          <p className="block__intro">Send this link to the group. Each person joins with their name and gets their own private page.</p>
          <ShareLink url={inviteUrl} label="Invite link" shareText={`Join our Secret Santa: ${exchange.name}`} />
        </section>
      )}

      <section className="block">
        <h2 className="section-title">Keep people apart</h2>
        <p className="block__intro">Couples, roommates, or anyone who already swaps gifts. They won't draw each other in either direction.</p>
        {exclusions && exclusions.length > 0 && (
          <ul className="pairs">
            {exclusions.map((x) => (
              <li key={x.id} className="pair">
                <span>
                  {nameOf(x.a_id)} <span className="pair__and">and</span> {nameOf(x.b_id)}
                </span>
                {!drawn && (
                  <button type="button" className="btn btn--small btn--quiet" disabled={busy} onClick={() => run(() => api.removeExclusion(token, x.id))}>
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {!drawn && inDraw.length >= 2 && (
          <form className="pair-form" onSubmit={addExclusion}>
            <label className="visually-hidden" htmlFor="pair-a">First person</label>
            <select id="pair-a" required value={pair.a} onChange={(e) => setPair({ ...pair, a: e.target.value })}>
              <option value="">Choose…</option>
              {inDraw.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <span className="pair-form__and">and</span>
            <label className="visually-hidden" htmlFor="pair-b">Second person</label>
            <select id="pair-b" required value={pair.b} onChange={(e) => setPair({ ...pair, b: e.target.value })}>
              <option value="">Choose…</option>
              {inDraw.filter((p) => p.id !== pair.a).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button className="btn" disabled={busy || !pair.a || !pair.b}>Keep apart</button>
          </form>
        )}
        {!drawn && inDraw.length < 2 && <p className="muted">Once people join, you can pick pairs here.</p>}
      </section>

      <section className="block">
        <h2 className="section-title">People</h2>
        <ul className="people">
          {participants.map((p) => (
            <li key={p.id} className="person">
              <span className="person__name">
                {p.name}
                {p.id === me.id && <span className="person__you"> (you)</span>}
              </span>
              {p.id === me.id ? (
                !drawn && (
                  <label className="check check--inline">
                    <input type="checkbox" checked={me.takes_part} disabled={busy} onChange={(e) => run(() => api.setTakesPart(token, e.target.checked))} />
                    <span>I'm in the draw</span>
                  </label>
                )
              ) : (
                !drawn && (
                  <button type="button" className="btn btn--small btn--quiet" disabled={busy} onClick={() => { if (confirm(`Remove ${p.name} from the exchange?`)) run(() => api.removePerson(token, p.id)); }}>
                    Remove
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      </section>

      <EditDetails token={token} view={view} reload={reload} />
    </div>
  );
}

function EditDetails({ token, view, reload }: Props) {
  const e = view.exchange;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: e.name, budget: e.budget ?? "", date: e.exchange_date ?? "", message: e.message ?? "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.updateExchange(token, form);
      await reload();
      setOpen(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="block">
      <h2 className="section-title">Exchange details</h2>
      {!open ? (
        <button type="button" className="btn btn--quiet" onClick={() => { setForm({ name: e.name, budget: e.budget ?? "", date: e.exchange_date ?? "", message: e.message ?? "" }); setOpen(true); }}>
          Edit name, budget, date or note
        </button>
      ) : (
        <form className="form" onSubmit={save}>
          <Field label="Name" required maxLength={80} value={form.name} onChange={(ev) => setForm({ ...form, name: ev.target.value })} />
          <div className="field-row">
            <Field label="Budget" optional maxLength={40} value={form.budget} onChange={(ev) => setForm({ ...form, budget: ev.target.value })} />
            <Field label="Gift swap day" optional type="date" value={form.date} onChange={(ev) => setForm({ ...form, date: ev.target.value })} />
          </div>
          <TextArea label="Note to everyone" optional rows={3} maxLength={600} value={form.message} onChange={(ev) => setForm({ ...form, message: ev.target.value })} />
          <ErrorNote>{error}</ErrorNote>
          <div className="row">
            <button className="btn btn--primary" disabled={busy}>Save changes</button>
            <button type="button" className="btn btn--quiet" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
