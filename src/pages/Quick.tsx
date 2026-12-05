import { syncAccountExchanges } from "../auth/account";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ContactField } from "../components/ContactField";
import { checkContact, emptyContact } from "../lib/contact";
import { BackBar } from "../components/flow";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
import { BUDGETS, defaultDate, defaultExchangeName } from "../lib/catalog";
import { navigate } from "../lib/router";
import { getDisplayName, remember, setDisplayName } from "../lib/saved";

/** Quick Start: one screen, sensible Christmas defaults, straight to "All set". */
export function Quick() {
  const today = new Date();
  const [form, setForm] = useState({
    name: defaultExchangeName("christmas", Number(defaultDate("christmas", today).slice(0, 4))),
    date: defaultDate("christmas", today),
    budget: "$50",
    me: getDisplayName(),
  });
  const [contact, setContact] = useState(emptyContact);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Quick Start | Santaclo";
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (lock.current) return;
    if (!form.name.trim() || !form.me.trim()) { setError("Enter an exchange name and your name."); return; }
    const localToday = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
    if (form.date && form.date < localToday) { setError("Pick an exchange date that hasn't passed yet."); return; }
    const c = checkContact(contact, true);
    if (!c.ok) {
      setError(c.error);
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await api.createExchange({
        name: form.name.trim(), budget: form.budget, date: form.date, message: "", occasion: "christmas", theme: "giftbox",
        organizerName: form.me.trim(), takesPart: true, contact: c.contact,
      });
      remember({ token: r.token, name: form.name.trim(), me: form.me.trim() });
      void syncAccountExchanges(true);
      if (!getDisplayName()) setDisplayName(form.me);
      navigate(`/ready/${r.token}`, { replace: true });
    } catch (err) {
      setError((err as Error).message + " If creation may have succeeded, check your private-link email or text before retrying.");
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <Shell chrome="bare">
      <div className="wizard">
        <form className="wizard__card" onSubmit={submit}>
          <div className="wizard__top"><BackBar href="/home" label="Home" /></div>
          <h1 className="flow-title wizard__title">Quick Start Secret Santa</h1>
          <p className="wizard__lede">A few fields, then share the link. You can add a theme, restrictions or a schedule later.</p>
          <div className="wizard__body form-stack">
            <label className="ffield">
              <span className="ffield__label">Exchange Name</span>
              <input className="ffield__input" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <div className="ffield-row">
              <label className="ffield">
                <span className="ffield__label">Exchange Date</span>
                <input className="ffield__input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="ffield">
                <span className="ffield__label">Gift Budget (USD)</span>
                <span className="ffield__wrap">
                  <select className="ffield__input" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })}>
                    {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
                    <option value="">No set budget</option>
                  </select>
                  <Icon name="chevronDown" size={18} className="ffield__caret" />
                </span>
              </label>
            </div>
            <label className="ffield">
              <span className="ffield__label">Your Name</span>
              <input className="ffield__input" required maxLength={60} autoComplete="name" value={form.me} onChange={(e) => setForm({ ...form, me: e.target.value })} />
            </label>
            <ContactField value={contact} onChange={(d) => { setContact(d); setError(""); }} />
          </div>
          <div className="wizard__foot">
            <ErrorNote>{error}</ErrorNote>
            <button className="btn btn--red btn--large btn--pill btn--block" disabled={busy}>
              {busy ? "Creating…" : <>Create Exchange <span aria-hidden="true">✨</span></>}
            </button>
          </div>
        </form>
      </div>
    </Shell>
  );
}
