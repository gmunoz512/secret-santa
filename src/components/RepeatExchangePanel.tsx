import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { daysUntil } from "../lib/format";
import { useGroups } from "../lib/groups";
import type { MyView } from "../lib/types";
import { Icon } from "./Icon";
import { ErrorNote } from "./ui";
import { Sheet } from "./flow";
import { toast } from "./Toast";

type RepeatInfo = { imported: boolean; avoid_previous: boolean };
export function RepeatExchangePanel({ token, view, reload }: { token: string; view: MyView; reload: () => Promise<void> }) {
  const { groups } = useGroups();
  const sources = (groups ?? []).filter(g => g.state === "ok" && g.saved.token !== token && g.view?.me.is_organizer && g.view.exchange.status === "drawn" && (daysUntil(g.view.exchange.exchange_date) ?? 0) < 0);
  const [info, setInfo] = useState<RepeatInfo | null>(null);
  // A group-started exchange already imported its roster; the repeat panel
  // stays out of the way (verified: imported=true only swaps the panel to
  // its imported state, it does not hide it).
  const [groupStarted, setGroupStarted] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [sourceToken, setSourceToken] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [avoid, setAvoid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const source = sources.find(g => g.saved.token === sourceToken);
  const eligible = source?.view?.participants.filter(p => !p.is_organizer && p.takes_part && !p.pending) ?? [];
  useEffect(() => {
    let live = true;
    if (view.me.is_organizer && view.exchange.status === "open") {
      void api.repeatExchangeInfo(token).then(value => { if (live) setInfo(value); }).catch(() => {});
      void api.exchangeGroup(token).then(value => { if (live) setGroupStarted(!!value); }).catch(() => { if (live) setGroupStarted(false); });
    }
    return () => { live = false; };
  }, [token, view.me.is_organizer, view.exchange.status]);
  const choose = (value: string) => {
    setSourceToken(value);
    const previous = sources.find(g => g.saved.token === value);
    setSelected(previous?.view?.participants.filter(p => !p.is_organizer && p.takes_part && !p.pending).map(p => p.id) ?? []);
    setAvoid(false);
    setError("");
  };
  if (!view.me.is_organizer || view.exchange.status !== "open") return null;
  if (groupStarted === null) return null;
  if (groupStarted) return null;
  if (!info || (!info.imported && (!sources.length || view.participants.length !== 1))) return null;
  const perform = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  return (
    <section className="panel panel--soft section-stack">
      <h3 className="subhead"><Icon name="users" size={18} /> Repeat an exchange</h3>
      {info.imported ? <>
        <p className="muted">Previous participants were imported with fresh invitations. Their old matches stay private.</p>
        <label className="check"><input type="checkbox" checked={info.avoid_previous} disabled={busy} onChange={e => { const enabled = e.target.checked; void perform(async () => { await api.setRepeatAvoidance(token, enabled); setInfo({ imported: true, avoid_previous: enabled }); await reload(); toast(enabled ? "Previous-match rule enabled" : "Previous-match rule disabled"); }); }} /><span>Avoid previous matches</span></label>
        <p className="muted small">Applies to the copied participants only. If no valid draw exists, change the rule or restrictions.</p>
      </> : <>
        <p className="muted">Bring back people from an exchange you organized. New private invites are created; contact details and wishlists are not copied.</p>
        <button type="button" className="btn btn--green btn--pill" onClick={() => { choose(sources[0]?.saved.token ?? ""); setOpen(true); }}><Icon name="copy" size={18} /> Import previous participants</button>
      </>}
      {!open && <ErrorNote>{error}</ErrorNote>}
      <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title="Repeat an exchange">
        <div className="form-stack">
          <label className="ffield"><span className="ffield__label">Previous exchange</span><select className="ffield__input" value={sourceToken} disabled={busy} onChange={e => choose(e.target.value)}>{sources.map(g => <option key={g.saved.token} value={g.saved.token}>{g.view!.exchange.name}</option>)}</select></label>
          <p className="muted">Select the same people who participated last time. Only confirmed members can be copied.</p>
          {eligible.map(p => <label className="check" key={p.id}><input type="checkbox" disabled={busy} checked={selected.includes(p.id)} onChange={e => setSelected(old => e.target.checked ? [...old,p.id] : old.filter(id => id !== p.id))} /><span>{p.name}</span></label>)}
          <label className="check"><input type="checkbox" checked={avoid} disabled={busy} onChange={e => setAvoid(e.target.checked)} /><span>Avoid previous matches</span></label>
          <p className="muted small">We will not show anyone's old assignment. Very small groups or tight restrictions can make the next draw predictable or impossible.</p>
          <ErrorNote>{error}</ErrorNote>
          <button type="button" className="btn btn--red btn--pill btn--block" disabled={busy || !source || !selected.length} onClick={() => void perform(async () => {
            const count = await api.repeatExchangePeople(token, sourceToken, selected, avoid);
            setInfo({ imported: true, avoid_previous: avoid }); setOpen(false); await reload(); toast(`Imported ${count} participant${count === 1 ? "" : "s"}`);
          })}>{busy ? "Importing…" : "Import selected participants"}</button>
        </div>
      </Sheet>
    </section>
  );
}
