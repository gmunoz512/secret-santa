import { useState } from "react";
import { isRememberedSession, signedInEmail } from "../auth/session";
import { GIFT_STAGES, organizerProgress, prepKey, type GiftStage } from "../lib/engagement";
import type { MyView } from "../lib/types";
import { toast } from "./Toast";

export function OrganizerProgress({ view }: { view: MyView }) {
  if (!view.me.is_organizer) return null;
  const p = organizerProgress(view);
  return <section className="panel progress-panel">
    <h3 className="subhead">Exchange progress</h3>
    <div className="progress-stat"><span>Participants joined</span><strong>{p.joined} / {p.total}</strong></div>
    <progress aria-label="Participants joined" value={p.joined} max={Math.max(1,p.total)} />
    <div className="progress-stat"><span>Wishlists started</span><strong>{p.wishlists} / {p.total}</strong></div>
    <progress aria-label="Wishlists started" value={p.wishlists} max={Math.max(1,p.total)} />
    <p className="muted small">{view.exchange.status === "drawn" ? "Names are drawn." : p.total < 3 ? "At least 3 participants are needed to draw." : "Review invitations and restrictions before drawing."}</p>
  </section>;
}

function storage() { return signedInEmail() && !isRememberedSession() ? sessionStorage : localStorage; }
function GiftPreparationForm({ storageKey }: { storageKey: string }) {
  const [stage, setStage] = useState<GiftStage>(() => {
    try { const value = storage().getItem(storageKey); return GIFT_STAGES.find(s => s.id === value)?.id ?? "not-started"; }
    catch { return "not-started"; }
  });
  return <section className="panel progress-panel">
    <h3 className="subhead">My gift preparation</h3>
    <p className="muted small">Only for you, in this browser. Your giftee and organizer cannot see this progress.</p>
    <div className="gift-stage-list">
      {GIFT_STAGES.map(s => <button key={s.id} type="button" className={`btn btn--pill ${stage === s.id ? "btn--green" : "btn--outline"}`} aria-pressed={stage === s.id} onClick={() => {
        try { storage().setItem(storageKey, s.id); setStage(s.id); }
        catch { toast("Could not save gift progress"); }
      }}>{s.label}</button>)}
    </div>
  </section>;
}
export function GiftPreparation({ view }: { view: MyView }) {
  const key = prepKey(view);
  return key ? <GiftPreparationForm key={key} storageKey={key} /> : null;
}
