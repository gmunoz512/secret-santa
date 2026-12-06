import { syncAccountExchanges } from "../auth/account";
import { useEffect, useReducer, useRef, useState } from "react";
import { ContactField } from "../components/ContactField";
import { BackBar, Dots } from "../components/flow";
import { Icon } from "../components/Icon";
import { GroupRosterEditor } from "../components/SavedGroups";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
import { checkContact, emptyContact } from "../lib/contact";
import { BUDGETS, THEMES, themeImage } from "../lib/catalog";
import { Link, navigate } from "../lib/router";
import { getDisplayName, listSaved, remember, setDisplayName } from "../lib/saved";
import { carriedOver, GROUP_START_KEY, GROUP_STARTED_KEY, startBlockers, type SavedGroupDetail } from "../lib/savedGroups";
import { canOpen, finishPlan, groupInitialState, GROUP_STEPS, initialState, NOTE_MAX, reducer, STEPS, stepIndex, validate, validateCreation, type GroupStep, type Step, type WizardState } from "../lib/wizard";

const STORE = "santaclaude:wizard";

type Draft = { state: WizardState; step: Step | GroupStep; resume: boolean };
function loadDraft(): Draft | null {
  try {
    const pending = sessionStorage.getItem(GROUP_START_KEY);
    if (pending) {
      sessionStorage.removeItem(GROUP_START_KEY);
      const { groupToken } = JSON.parse(pending) as { groupToken?: string };
      if (groupToken) return { state: groupInitialState(groupToken, new Date()), step: "roster", resume: false };
    }
    const raw = sessionStorage.getItem(STORE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const state = { ...initialState(new Date(), getDisplayName()), ...(parsed.state ?? parsed) } as WizardState;
    if (state.token && !listSaved().some(g => g.token === state.token)) { sessionStorage.removeItem(STORE); return null; }
    if (!state.token && state.occasion !== "christmas" && !state.groupToken) return null;
    const steps = state.groupToken ? GROUP_STEPS : STEPS;
    return { state, step: steps[stepIndex(parsed.step, steps)], resume: true };
  } catch {
    return null;
  }
}

const TITLES: Record<Step | GroupStep, string> = {
  roster: "Who's in this year?",
  details: "Exchange Details",
  draw: "When to Draw Names?",
  note: "Add a Note",
  theme: "Choose an Exchange Theme",
};

/** Create only on final confirmation. Invitations and restrictions follow creation. */
export function Wizard({ step: rawStep }: { step: string | undefined }) {
  const [draft] = useState(loadDraft);
  const [choosing, setChoosing] = useState(!!draft?.resume);
  const [s, dispatch] = useReducer(reducer, draft?.state ?? initialState(new Date(), getDisplayName()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [groupError, setGroupError] = useState("");
  const [groupRetry, setGroupRetry] = useState(0);
  const lock = useRef(false);
  const steps = s.groupToken ? GROUP_STEPS : STEPS;
  const index = stepIndex(rawStep, steps);
  const step = steps[index];

  useEffect(() => {
    if (!s.groupToken) return;
    let live = true;
    api.getSavedGroup(s.groupToken).then(
      (group) => { if (live) dispatch({ type: "groupLoaded", group, today: new Date() }); },
      (e) => { if (live) setGroupError((e as Error).message); },
    );
    return () => { live = false; };
  }, [s.groupToken, groupRetry]);

  useEffect(() => {
    if (!choosing) sessionStorage.setItem(STORE, JSON.stringify({ state: s, step }));
  }, [s, step, choosing]);

  useEffect(() => {
    if (choosing) return;
    document.title = `${TITLES[step]} | Santaclo`;
    if (rawStep !== step || !canOpen(step, s)) navigate(`/new/${steps[0]}`, { replace: true });
  }, [step, rawStep, s, choosing, steps]);

  const [shownStep, setShownStep] = useState(step);
  if (shownStep !== step) {
    setShownStep(step);
    setError("");
  }

  const go = (to: number) => navigate(`/new/${steps[Math.max(0, Math.min(steps.length - 1, to))]}`);
  const next = async () => {
    if (lock.current) return;
    const problem = step === "theme" ? validateCreation(s, new Date()) : validate(step, s, new Date());
    if (problem) { setError(problem); return; }
    if (step !== "theme") { go(index + 1); return; }
    lock.current = true;
    setBusy(true);
    setError("");
    let token = s.token;
    try {
      const fields = { name: s.name.trim(), budget: s.budget, date: s.date, message: s.note.trim(), occasion: token ? s.occasion : "christmas" as const, theme: s.theme };
      if (s.groupToken) {
        // One server call creates the exchange, the participants, the copied
        // restrictions, and the blocked-pairs snapshot in one transaction.
        if (!s.group) throw new Error("Your group hasn't loaded yet. Try again.");
        const r = await api.startGroupExchange(s.groupToken, {
          name: s.name.trim(),
          date: s.date,
          budget: s.budget,
          drawAt: finishPlan(s) === "schedule" ? new Date(s.drawAt).toISOString() : null,
          occasion: s.occasion,
          theme: s.theme,
          message: s.note.trim(),
        });
        token = r.token;
        const summary = carriedOver(s.group);
        sessionStorage.setItem(GROUP_STARTED_KEY, JSON.stringify({ token, groupName: s.group.name, ...summary }));
        remember({ token, name: s.name.trim(), me: s.organizerName.trim() });
        void syncAccountExchanges(true);
        if (!getDisplayName()) setDisplayName(s.organizerName.trim());
      } else if (!token) {
        const c = checkContact(s.contact ?? emptyContact(), true);
        if (!c.ok) throw new Error(c.error);
        const r = await api.createExchange({ ...fields, organizerName: s.organizerName.trim(), takesPart: true, contact: c.contact });
        token = r.token;
        const created = { ...s, token, inviteCode: r.invite_code };
        sessionStorage.setItem(STORE, JSON.stringify({ state: created, step: "theme" }));
        dispatch({ type: "created", token, inviteCode: r.invite_code });
        remember({ token, name: fields.name, me: s.organizerName.trim() });
      void syncAccountExchanges(true);
        if (!getDisplayName()) setDisplayName(s.organizerName.trim());
      } else {
        await api.updateExchange(token, fields);
      }
      if (!s.groupToken) {
        if (finishPlan(s) === "schedule") await api.setDrawSchedule(token, new Date(s.drawAt).toISOString());
        else if (s.token) await api.setDrawSchedule(token, null);
      }
      sessionStorage.removeItem(STORE);
      navigate(`/ready/${token}`, { replace: true });
    } catch (e) {
      setError(token ? "Your exchange was created. Finish setup or open it below. " + (e as Error).message : (e as Error).message + " If creation may have succeeded, check your private-link email or text before retrying.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const restart = () => {
    if (s.token) remember({ token: s.token, name: s.name, me: s.organizerName });
    sessionStorage.removeItem(STORE);
    dispatch({ type: "reset", state: initialState(new Date(), getDisplayName()) });
    setChoosing(false);
    navigate("/new/details", { replace: true });
  };

  if (choosing) return (
    <Shell chrome="bare">
      <div className="wizard"><div className="wizard__card">
        <BackBar href="/home" label="Home" />
        <h1 className="flow-title">{s.token ? "Finish your exchange" : s.groupToken ? "Resume your group exchange?" : "Resume your draft?"}</h1>
        <div className="form-stack">
          <p className="muted">{s.token ? "This exchange already exists. Your participants and links are safe." : s.groupToken ? "You have an unfinished group exchange saved in this tab. Nothing has been created yet." : "You have an unfinished setup saved in this tab. Nothing has been created yet."}</p>
          <p className="subhead">{s.name}</p>
          <button type="button" className="btn btn--red btn--pill" onClick={() => { setChoosing(false); navigate(`/new/${s.token ? "theme" : draft?.step ?? "details"}`, { replace: true }); }}>Resume setup</button>
          {s.token && <Link href={`/p/${s.token}`} className="btn btn--green btn--pill" onClick={() => sessionStorage.removeItem(STORE)}>Open existing exchange</Link>}
          <button type="button" className="btn btn--outline btn--pill" onClick={restart}>Start a new exchange</button>
        </div>
      </div></div>
    </Shell>
  );

  return (
    <Shell chrome="bare">
      <div className="wizard">
        <div className="wizard__card">
          <div className="wizard__top">
            <BackBar onBack={() => { if (lock.current) return; if (index === 0) navigate("/home"); else go(index - 1); }} label={index === 0 ? "Home" : "Back"} />
            <Dots total={steps.length} current={index} />
          </div>
          <h1 className="flow-title wizard__title">{TITLES[step]}{step === "note" && <span className="wizard__optional">(Optional)</span>}</h1>
          <div className="wizard__body">
            <fieldset className="wizard__fields" disabled={busy}>
              {step === "roster" && <RosterStep s={s} setGroup={(group) => dispatch({ type: "set", patch: { group } })} error={groupError} retry={() => { setGroupError(""); setGroupRetry((n) => n + 1); }} />}
              {step === "details" && <DetailsStep s={s} askName={!s.token && !s.groupToken} fromGroup={!!s.groupToken} set={(patch) => dispatch({ type: "set", patch })} />}
              {step === "draw" && <DrawStep s={s} set={(patch) => dispatch({ type: "set", patch })} />}
              {step === "note" && <NoteStep s={s} set={(patch) => dispatch({ type: "set", patch })} />}
              {step === "theme" && <ThemeStep s={s} pick={(t) => dispatch({ type: "set", patch: { theme: t } })} />}
            </fieldset>
          </div>
          <div className="wizard__foot">
            <ErrorNote>{error}</ErrorNote>
            {s.token && error && <Link href={`/p/${s.token}`} className="btn btn--outline btn--pill" onClick={() => sessionStorage.removeItem(STORE)}>Open existing exchange</Link>}
            <button type="button" className="btn btn--red btn--large btn--pill btn--block" onClick={next} disabled={busy}>
              {step === "theme" ? (busy ? "Saving…" : <>{s.token ? "Finish setup" : "Create Exchange"} <span aria-hidden="true">✨</span></>) : <>Next <Icon name="arrowRight" size={18} /></>}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function RosterStep({ s, setGroup, error, retry }: { s: WizardState; setGroup: (g: SavedGroupDetail) => void; error: string; retry: () => void }) {
  if (error) return (
    <div className="form-stack">
      <p className="name-edit__error" role="alert">{error}</p>
      <button type="button" className="btn btn--red btn--pill" onClick={retry}>Try again</button>
      <Link href="/home" className="btn btn--outline btn--pill">Back to home</Link>
    </div>
  );
  if (!s.group) return <p className="muted" role="status">Loading your group…</p>;
  const blockers = startBlockers(s.group, new Date());
  return (
    <div className="form-stack">
      <p className="wizard__lede">Review last year's roster for {s.group.name}. Remove anyone who is out, add anyone new, and the rules carry over.</p>
      {blockers.map((b) => (
        <p key={b.kind} className="name-edit__error" role="alert">
          {b.message}{" "}
          {b.kind === "open" && s.group?.last_exchange_token && <Link href={`/p/${s.group.last_exchange_token}`}>Open the exchange</Link>}
        </p>
      ))}
      {s.group.avoid_previous && s.group.blocked_pair_count > 0 && (
        <p className="muted small">Last year's pairings stay blocked for people still in. Anyone who left frees up their pairing.</p>
      )}
      {s.groupToken && <GroupRosterEditor groupToken={s.groupToken} detail={s.group} onDetail={setGroup} />}
    </div>
  );
}

function DetailsStep({ s, set, askName, fromGroup }: { s: WizardState; set: (p: Partial<WizardState>) => void; askName: boolean; fromGroup: boolean }) {
  return (
    <div className="form-stack">
      {fromGroup && s.group && <p className="muted">Starting from your saved group {s.group.name}. The roster and rules carry over.</p>}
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
      {!s.token && !fromGroup && <ContactField value={s.contact ?? emptyContact()} onChange={(contact) => set({ contact })} />}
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
            <span>Draw when your group is ready.</span>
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

function ThemeStep({ s, pick }: { s: WizardState; pick: (t: WizardState["theme"]) => void }) {
  return (
    <div className="form-stack">
      <p className="wizard__lede">This will be the look for your invites and exchange page. After creating, invite people and set restrictions before drawing names.</p>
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
