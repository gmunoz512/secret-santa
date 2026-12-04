import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { daysUntil } from "../lib/format";
import type { MyView } from "../lib/types";
import { Icon } from "./Icon";
import { Sheet } from "./flow";
import { ErrorNote } from "./ui";
import { copyText, toast } from "./Toast";

type LateRound = { id: string; member_ids: string[] };
export function LateParticipants({ token, view, reload }: { token: string; view: MyView; reload: () => Promise<void> }) {
  const [round,setRound] = useState<LateRound | null | undefined>(undefined);
  const [open,setOpen] = useState(false);
  const [names,setNames] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const lock = useRef(false);
  const eligible = view.me.is_organizer && view.exchange.status === "drawn" && (daysUntil(view.exchange.exchange_date) ?? 0) >= 0;
  useEffect(() => {
    let active = true;
    if (eligible) void api.lateRoundStatus(token).then(r => { if (active) setRound(r); }).catch(() => {});
    return () => { active = false; };
  }, [token, eligible, view.participants.length]);
  if (!eligible || round === undefined) return null;
  const people = view.participants.filter(p => round?.member_ids.includes(p.id));
  const joined = people.filter(p => !p.pending).length;
  const min = round ? 1 : 3;
  const parsed = names.split("\n").map(n => n.trim()).filter(Boolean);
  const valid = parsed.length >= min && parsed.length <= 20 && parsed.every(n => n.length <= 60) && new Set(parsed.map(n => n.toLowerCase())).size === parsed.length;
  const perform = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await fn(); setRound(await api.lateRoundStatus(token)); await reload(); }
    catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className="panel section-stack">
    <h3 className="subhead"><Icon name="users" size={18} /> Late participants</h3>
    <p className="muted">Invite a separate group of at least three people. They draw only each other; all existing matches stay unchanged.</p>
    {round && <>
      <p><strong>{joined} / {round.member_ids.length}</strong> late participants confirmed</p>
      <ul className="rows">
        {people.map(p => <li className="row-item" key={p.id}>
          <span className="row-item__text"><span className="row-item__label">{p.name}</span><span className="row-item__sub">{p.pending ? "Waiting for confirmation" : "Confirmed"}</span></span>
          {p.pending && p.claim_code && <button type="button" className="round-btn" aria-label={`Copy late invite for ${p.name}`} onClick={() => copyText(`${location.origin}/claim/${p.claim_code}`, "Invite copied")}><Icon name="copy" size={18}/></button>}
          {p.pending && people.length > 3 && <button type="button" className="round-btn" aria-label={`Remove late invite for ${p.name}`} disabled={busy} onClick={() => { if (confirm(`Remove ${p.name}'s unconfirmed invitation?`)) void perform(async () => { await api.removeLatePending(token,round.id,p.id); }); }}><Icon name="trash" size={18}/></button>}
        </li>)}
      </ul>
      <button type="button" className="btn btn--red btn--pill" disabled={busy || people.length < 3 || people.length !== round.member_ids.length || joined !== people.length} onClick={() => { if (confirm("Draw names within this late group only? Existing matches will not change.")) void perform(async () => { await api.completeLateRound(token,round.id); toast("Late group drawn"); }); }}><Icon name="shuffle" size={18} /> Draw late group</button>
    </>}
    <button type="button" className="btn btn--green btn--pill" disabled={busy || view.participants.length >= 100} onClick={() => { setNames(""); setError(""); setOpen(true); }}><Icon name="plus" size={18}/> {round ? "Add more late participants" : "Invite late participants"}</button>
    {!open && <ErrorNote>{error}</ErrorNote>}
    <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title="Invite late participants">
      <div className="form-stack">
        <p className="muted">Enter one name per line. {round ? "Add at least one person." : "At least three people are needed."} Each gets a fresh personal invitation; send it privately after saving.</p>
        <label className="ffield"><span className="ffield__label">Names</span><textarea aria-label="Names" className="ffield__input" rows={5} maxLength={1220} value={names} onChange={e => setNames(e.target.value)} placeholder={"Alex\nJamie\nTaylor"}/></label>
        <p className="muted small">Late groups do not reuse old restrictions. Everyone must confirm before the separate draw.</p>
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className="btn btn--red btn--pill btn--block" disabled={busy || !valid || view.participants.length + parsed.length > 100} onClick={() => void perform(async () => { await api.addLatePeople(token,parsed); setOpen(false); setNames(""); toast("Late invitations created"); })}>{busy ? "Saving…" : "Create personal invitations"}</button>
      </div>
    </Sheet>
  </section>;
}
