import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { Icon } from "./Icon";
import { useSendingStatus } from "./Delivery";
import { ErrorNote } from "./ui";
import { toast } from "./Toast";

type Preferences = Awaited<ReturnType<typeof api.reminderSettings>>;
export function ReminderSettings({ token, organizer }: { token: string; organizer: boolean }) {
  const [settings,setSettings] = useState<Preferences | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const lock = useRef(false);
  const sending = useSendingStatus();
  const emailReady = sending?.email === true;
  useEffect(() => {
    let active = true;
    void api.reminderSettings(token).then(v => { if (active) setSettings(v); }).catch(() => {});
    return () => { active = false; };
  }, [token]);
  if (!settings) return null;
  const save = async (next: Preferences, own = false) => {
    if (lock.current) return;
    if (!own && !emailReady && ((next.rsvp && !settings.rsvp) || (next.wishlist && !settings.wishlist))) return;
    lock.current = true; setBusy(true); setError("");
    try {
      if (own) await api.setMyReminderPreference(token,next.opted_out);
      else await api.setExchangeReminders(token,next.rsvp,next.wishlist);
      setSettings(next);
      toast("Reminder preferences saved");
    } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className="panel section-stack">
    <h3 className="subhead"><Icon name="bell" size={18} /> Exchange reminders</h3>
    {organizer && <>
      <p className="muted">Optional email reminders. Each person can receive at most one of each type in this exchange.</p>
      {!emailReady && <p className="muted small" role="status">{sending ? "Email sending is not configured yet. You can turn off existing reminders, but new reminders cannot be enabled." : "Email availability could not yet be verified. New reminders are unavailable until it is confirmed."}</p>}
      <label className="check"><input type="checkbox" checked={settings.rsvp} disabled={busy || (!emailReady && !settings.rsvp)} onChange={e => void save({...settings,rsvp:e.target.checked})} /><span>Remind unconfirmed participants</span></label>
      <p className="muted small">Within 48 hours of a scheduled draw, or 7 days before the exchange if no draw is scheduled.</p>
      <label className="check"><input type="checkbox" checked={settings.wishlist} disabled={busy || (!emailReady && !settings.wishlist)} onChange={e => void save({...settings,wishlist:e.target.checked})} /><span>Remind participants to make a wishlist</span></label>
      <p className="muted small">Within 7 days of the exchange, only if their list is still empty.</p>
    </>}
    <label className="check"><input type="checkbox" checked={!settings.opted_out} disabled={busy} onChange={e => void save({...settings,opted_out:!e.target.checked},true)} /><span>Allow reminder emails for me</span></label>
    {!settings.email_eligible && <p className="muted small">Reminders are email-only. Add an email to your private link settings to receive them.</p>}
    <ErrorNote>{error}</ErrorNote>
  </section>;
}
