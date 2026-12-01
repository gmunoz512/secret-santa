import { useCallback, useEffect, useReducer, useState } from "react";
import { useAccount } from "../auth/account";
import { ContactField } from "../components/ContactField";
import { BackBar, Dots, EditableName, Initial, InviteActions, Sheet } from "../components/flow";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { copyText } from "../components/Toast";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
import { checkContact, emptyContact } from "../lib/contact";
import { BUDGETS, OCCASIONS, THEMES, themeImage } from "../lib/catalog";
import { navigate } from "../lib/router";
import { getDisplayName, remember, setDisplayName } from "../lib/saved";
import type { MyView } from "../lib/types";
import { canOpen, finishPlan, initialState, NOTE_MAX, reducer, STEPS, stepIndex, validate, type Step, type WizardState } from "../lib/wizard";

const STORE = "santaclaude:wizard";

function load(): WizardState {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (raw) return { ...initialState(new Date(), getDisplayName()), ...(JSON.parse(raw) as WizardState) };
  } catch {
    // ignore
  }
  return initialState(new Date(), getDisplayName());
}

const TITLES: Record<Step, string> = {
  occasion: "What's the Occasion?",
  details: "Exchange Details",
  draw: "When to Draw Names?",
  restrictions: "Set Draw Restrictions",
  note: "Add a Note",
  invite: "Invite Your People",
  theme: "Choose an Exchange Theme",
};

/** Screens 5–11: the create-exchange wizard. */
export function Wizard({ step: rawStep }: { step: string | undefined }) {
  const [s, dispatch] = useReducer(reducer, undefined, load);
  const [askName] = useState(() => !getDisplayName());
  const [view, setView] = useState<MyView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const index = stepIndex(rawStep);
  const step = STEPS[index];

  useEffect(() => {
    sessionStorage.setItem(STORE, JSON.stringify(s));
  }, [s]);

  useEffect(() => {
    document.title = `${TITLES[step]} | Santaclo`;
    if (rawStep !== step) navigate(`/new/${step}`, { replace: true });
    else if (!canOpen(step, s)) navigate("/new/details", { replace: true });
  }, [step, rawStep, s]);

  const [shownStep, setShownStep] = useState(step);
  if (shownStep !== step) {
    setShownStep(step);
    setError("");
  }

  const refresh = useCallback(async () => {
    if (!s.token) return;
    const v = await api.view(s.token).catch(() => null);
    if (v) setView(v);
  }, [s.token]);

  useEffect(() => {
    if (s.token && (step === "restrictions" || step === "invite" || step === "theme")) {
      const t = setTimeout(refresh, 0);
      return () => clearTimeout(t);
    }
  }, [s.token, step, refresh]);

  const fields = () => ({ name: s.name.trim(), budget: s.budget, date: s.date, message: s.note.trim(), occasion: s.occasion, theme: s.theme });

  const go = (to: number) => navigate(`/new/${STEPS[Math.max(0, Math.min(STEPS.length - 1, to))]}`);

  const next = async () => {
    const problem = validate(step, s, new Date());
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (step === "details") {
        if (!s.token) {
          const organizerName = s.organizerName.trim();
          const c = checkContact(s.contact ?? emptyContact(), true);
          const r = await api.createExchange({ ...fields(), organizerName, takesPart: true, contact: c.ok ? c.contact : null });
          dispatch({ type: "created", token: r.token, inviteCode: r.invite_code });
          remember({ token: r.token, name: s.name.trim(), me: organizerName });
          if (!getDisplayName()) setDisplayName(organizerName);
        } else {
          await api.updateExchange(s.token, fields());
        }
      }
      if (step === "note" && s.token) await api.updateExchange(s.token, fields());
      if (step === "theme") {
        await finish();
        return;
      }
      go(index + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    const token = s.token!;
    await api.updateExchange(token, fields());
    if (finishPlan(s) === "schedule") await api.setDrawSchedule(token, new Date(s.drawAt).toISOString());
    else if (view?.exchange.draw_at) await api.setDrawSchedule(token, null);
    sessionStorage.removeItem(STORE);
    navigate(`/ready/${token}`, { replace: true });
  };

  const back = () => (index === 0 ? navigate("/home") : go(index - 1));
  const optional = step === "restrictions" || step === "note";

  return (
    <Shell chrome="bare">
      <div className="wizard">
        <div className="wizard__card">
          <div className="wizard__top">
            <BackBar onBack={back} label={index === 0 ? "Home" : "Back"} />
            <Dots total={STEPS.length} current={index} />
          </div>
          <h1 className="flow-title wizard__title">
            {TITLES[step]}
            {optional && <span className="wizard__optional">(Optional)</span>}
          </h1>

          <div className="wizard__body">
            {step === "occasion" && <OccasionStep s={s} pick={(o) => dispatch({ type: "occasion", occasion: o, today: new Date() })} />}
            {step === "details" && <DetailsStep s={s} askName={askName || !s.organizerName} set={(patch) => dispatch({ type: "set", patch })} />}
            {step === "draw" && <DrawStep s={s} set={(patch) => dispatch({ type: "set", patch })} />}
            {step === "restrictions" && s.token && <RestrictionsStep token={s.token} view={view} refresh={refresh} />}
            {step === "note" && <NoteStep s={s} set={(patch) => dispatch({ type: "set", patch })} />}
            {step === "invite" && s.inviteCode && <InviteStep s={s} view={view} />}
            {step === "theme" && <ThemeStep s={s} pick={(t) => dispatch({ type: "set", patch: { theme: t } })} />}
          </div>

          <div className="wizard__foot">
            <ErrorNote>{error}</ErrorNote>
            <button type="button" className="btn btn--red btn--large btn--pill btn--block" onClick={next} disabled={busy}>
              {step === "theme" ? (busy ? "Creating…" : <>Create Exchange <span aria-hidden="true">✨</span></>) : busy ? "Saving…" : <>Next <Icon name="arrowRight" size={18} /></>}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function OccasionStep({ s, pick }: { s: WizardState; pick: (o: WizardState["occasion"]) => void }) {
  return (
    <div className="tiles" role="radiogroup" aria-label="Occasion">
      {OCCASIONS.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={s.occasion === o.id} className={`tile ${s.occasion === o.id ? "is-selected" : ""}`} onClick={() => pick(o.id)}>
          {o.image ? <img src={o.image} alt="" width={360} height={360} className="tile__img" /> : <span className="tile__icon"><Icon name="calendar" size={40} /></span>}
          <span className="tile__label">{o.label}</span>
          {s.occasion === o.id && <span className="tile__check"><Icon name="check" size={16} strokeWidth={2.5} /></span>}
        </button>
      ))}
    </div>
  );
}

function DetailsStep({ s, set, askName }: { s: WizardState; set: (p: Partial<WizardState>) => void; askName: boolean }) {
  return (
    <div className="form-stack">
      <label className="ffield">
        <span className="ffield__label">Exchange Name</span>
        <input className="ffield__input" maxLength={80} value={s.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="ffield">
        <span className="ffield__label">Exchange Date</span>
        <span className="ffield__wrap">
          <Icon name="calendar" size={20} className="ffield__icon ffield__icon--red" />
          <input className="ffield__input ffield__input--icon" type="date" value={s.date} onChange={(e) => set({ date: e.target.value })} />
        </span>
      </label>
      <label className="ffield">
        <span className="ffield__label">Gift Budget (USD)</span>
        <span className="ffield__wrap">
          <Icon name="wallet" size={20} className="ffield__icon" />
          <select className="ffield__input ffield__input--icon" value={s.budget} onChange={(e) => set({ budget: e.target.value })}>
            {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
            <option value="">No set budget</option>
          </select>
          <Icon name="chevronDown" size={18} className="ffield__caret" />
        </span>
      </label>
      {askName && (
        <label className="ffield">
          <span className="ffield__label">Your Name</span>
          <input className="ffield__input" maxLength={60} autoComplete="name" placeholder="So people know who's organizing" value={s.organizerName} onChange={(e) => set({ organizerName: e.target.value })} />
        </label>
      )}
      {!s.token && <ContactField value={s.contact ?? emptyContact()} onChange={(contact) => set({ contact })} />}
    </div>
  );
}

function DrawStep({ s, set }: { s: WizardState; set: (p: Partial<WizardState>) => void }) {
  return (
    <div className="form-stack">
      <div className="radio-cards" role="radiogroup" aria-label="When to draw names">
        <button type="button" role="radio" aria-checked={s.drawMode === "now"} className={`radio-card ${s.drawMode === "now" ? "is-selected" : ""}`} onClick={() => set({ drawMode: "now" })}>
          <span className="radio-card__icon"><Icon name="bolt" size={22} /></span>
          <span className="radio-card__text">
            <strong>Draw names now</strong>
            <span>Get the matches instantly.</span>
          </span>
          <span className="radio-card__dot" />
        </button>
        <button type="button" role="radio" aria-checked={s.drawMode === "schedule"} className={`radio-card ${s.drawMode === "schedule" ? "is-selected" : ""}`} onClick={() => set({ drawMode: "schedule" })}>
          <span className="radio-card__icon"><Icon name="calendar" size={22} /></span>
          <span className="radio-card__text">
            <strong>Schedule a draw</strong>
            <span>Pick a future date and time.</span>
          </span>
          <span className="radio-card__dot" />
        </button>
      </div>
      <label className={`ffield ${s.drawMode !== "schedule" ? "is-disabled" : ""}`}>
        <span className="visually-hidden">Draw date and time</span>
        <span className="ffield__wrap">
          <input className="ffield__input" type="datetime-local" disabled={s.drawMode !== "schedule"} value={s.drawAt} onChange={(e) => set({ drawAt: e.target.value })} aria-label="Select date & time" />
          {!s.drawAt && <span className="ffield__placeholder">Select date &amp; time</span>}
          <Icon name="calendar" size={20} className="ffield__caret" />
        </span>
      </label>
      <p className="wizard__hint">
        {s.drawMode === "now"
          ? "Once everyone's in, tap Draw Names on the exchange page and everyone sees their match instantly."
          : "We'll draw automatically at that time and everyone sees their match. Anyone who hasn't joined by then misses out, so give people time."}
      </p>
    </div>
  );
}

function RestrictionsStep({ token, view, refresh }: { token: string; view: MyView | null; refresh: () => Promise<void> }) {
  const { admin } = useAccount();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pairFor, setPairFor] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pair, setPair] = useState({ a: "", b: "" });
  if (!view) return <p className="muted">Loading people…</p>;
  const people = view.participants;
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "Someone";
  const exclusions = view.exclusions ?? [];

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-stack">
      <p className="wizard__lede">Keep certain people from drawing each other (e.g., couples, roommates, siblings).</p>
      <form className="add-person" onSubmit={async (e) => { e.preventDefault(); if (name.trim() && (await run(() => api.addPerson(token, name.trim())))) setName(""); }}>
        <label htmlFor="add-person" className="visually-hidden">Add someone by name</label>
        <input id="add-person" maxLength={60} placeholder="Add someone by name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn--outline btn--pill" disabled={busy || !name.trim()}><Icon name="plus" size={18} /> Add</button>
      </form>
      <ul className="people-list">
        {people.map((p) => {
          const apart = exclusions.filter((x) => x.a_id === p.id || x.b_id === p.id).map((x) => nameOf(x.a_id === p.id ? x.b_id : x.a_id));
          return (
            <li key={p.id} className="people-list__row">
              <Initial name={p.name} />
              <EditableName
                id={p.id} name={p.name} people={people} canEdit={admin || p.id === view.me.id}
                sub={<>{p.is_organizer ? "Organizer (you)" : p.pending ? "Added by you, gets a personal invite" : "Joined"}{apart.length > 0 && ` · Not with ${apart.join(", ")}`}</>}
                onRename={async (next) => { await api.renamePerson(token, p.id, next, p.id !== view.me.id); await refresh(); }}
                extra={
                  <button type="button" className="round-btn" aria-label={`Keep ${p.name} apart from someone`} disabled={people.length < 2} onClick={() => setPairFor(p.id)}>
                    <Icon name="pair" size={20} />
                  </button>
                }
              />
            </li>
          );
        })}
      </ul>
      {exclusions.length > 0 && (
        <ul className="pair-chips">
          {exclusions.map((x) => (
            <li key={x.id}>
              {nameOf(x.a_id)} <span aria-hidden="true">⟷</span> {nameOf(x.b_id)}
              <button type="button" aria-label={`Allow ${nameOf(x.a_id)} and ${nameOf(x.b_id)} to draw each other`} onClick={() => run(() => api.removeExclusion(token, x.id))}>
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn--soft btn--pill btn--block" disabled={people.length < 2} onClick={() => setAdding(true)}>
        <Icon name="plus" size={18} /> Add Restriction
      </button>
      {people.length < 2 && <p className="wizard__hint">Add people by name above, or skip this. You can set restrictions any time before the draw, as people join.</p>}
      <ErrorNote>{error}</ErrorNote>

      <Sheet open={pairFor !== null} onClose={() => setPairFor(null)} title={`Keep ${pairFor ? nameOf(pairFor) : ""} apart from…`}>
        <div className="rows">
          {people.filter((p) => p.id !== pairFor).map((p) => (
            <button key={p.id} type="button" className="row-item" disabled={busy} onClick={async () => { if (pairFor && (await run(() => api.addExclusion(token, pairFor, p.id)))) setPairFor(null); }}>
              <Initial name={p.name} />
              <span className="row-item__text"><span className="row-item__label">{p.name}</span></span>
              <Icon name="plus" size={18} className="row-item__chev" />
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a restriction">
        <form className="form-stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.addExclusion(token, pair.a, pair.b))) { setPair({ a: "", b: "" }); setAdding(false); } }}>
          <p className="muted">These two won't draw each other, in either direction.</p>
          <label className="ffield">
            <span className="ffield__label">First person</span>
            <select className="ffield__input" required value={pair.a} onChange={(e) => setPair({ ...pair, a: e.target.value })}>
              <option value="">Choose…</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="ffield">
            <span className="ffield__label">Second person</span>
            <select className="ffield__input" required value={pair.b} onChange={(e) => setPair({ ...pair, b: e.target.value })}>
              <option value="">Choose…</option>
              {people.filter((p) => p.id !== pair.a).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <button className="btn btn--red btn--pill btn--block" disabled={busy || !pair.a || !pair.b}>Keep them apart</button>
        </form>
      </Sheet>
    </div>
  );
}

function NoteStep({ s, set }: { s: WizardState; set: (p: Partial<WizardState>) => void }) {
  return (
    <div className="form-stack">
      <label className="note-box">
        <span className="visually-hidden">Note to everyone</span>
        <textarea
          rows={7}
          maxLength={NOTE_MAX}
          value={s.note}
          placeholder="Hey everyone! We're exchanging gifts the super fun way — secretly! Don't forget to make a wishlist. See ya soon!"
          onChange={(e) => set({ note: e.target.value })}
        />
        <span className="note-box__count">{s.note.length}/{NOTE_MAX}</span>
      </label>
      <p className="wizard__hint">Everyone sees this on the invite and on their exchange page.</p>
    </div>
  );
}

function InviteStep({ s, view }: { s: WizardState; view: MyView | null }) {
  const url = `${location.origin}/join/${s.inviteCode}`;
  const pending = view?.participants.filter((p) => p.pending && p.claim_code) ?? [];
  return (
    <div className="form-stack">
      <InviteActions url={url} exchangeName={s.name} organizer={s.organizerName} />
      {pending.length > 0 && (
        <div className="personal">
          <h2 className="subhead">Personal invites</h2>
          <p className="muted">People you added by name each get their own one-time link. It works once, for them.</p>
          <ul className="rows">
            {pending.map((p) => (
              <li key={p.id}>
                <button type="button" className="row-item" onClick={() => copyText(`${location.origin}/claim/${p.claim_code}`, `${p.name}'s invite copied`)}>
                  <Initial name={p.name} />
                  <span className="row-item__text"><span className="row-item__label">{p.name}</span><span className="row-item__sub">Copy personal link</span></span>
                  <Icon name="copy" size={18} className="row-item__chev" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="wizard__hint">You can find these again on the exchange page under Invite Participants.</p>
    </div>
  );
}

function ThemeStep({ s, pick }: { s: WizardState; pick: (t: WizardState["theme"]) => void }) {
  return (
    <div className="form-stack">
      <p className="wizard__lede">This will be the look for your invites and exchange page.</p>
      <div className="tiles tiles--3" role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={s.theme === t.id} aria-label={t.label} className={`tile tile--theme ${s.theme === t.id ? "is-selected" : ""}`} onClick={() => pick(t.id)}>
            <img src={themeImage(t.id, "sm")} alt="" width={360} height={270} className="tile__img" />
            {s.theme === t.id && <span className="tile__check"><Icon name="check" size={16} strokeWidth={2.5} /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}
