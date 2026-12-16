import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { coalesceRead } from "../lib/coalesceRead";
import { checkContact, draftFrom, formatContact, type ContactDraft } from "../lib/contact";
import { dateTimeLabel } from "../lib/format";
import type { Delivery, Person } from "../lib/types";
import { ContactField } from "./ContactField";
import { Icon } from "./Icon";
import { toast } from "./Toast";
import { ErrorNote } from "./ui";

const KIND: Record<Delivery["kind"], string> = {
  created: "private link",
  joined: "private link",
  invite: "invite",
  match: "match link",
  lost_link: "link again",
  rsvp_reminder: "RSVP reminder",
  wishlist_reminder: "wishlist reminder",
  message: "message notification",
  nudge: "wishlist nudge",
};

const readSendingStatus = coalesceRead(api.notifyStatus);

/** Which channels can really send. null while loading or if the check failed. */
export function useSendingStatus() {
  const [status, setStatus] = useState<{ email: boolean; sms: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    readSendingStatus().then((s) => alive && setStatus(s));
    return () => { alive = false; };
  }, []);
  return status;
}

export function SendingBanner({ status }: { status: { email: boolean; sms: boolean } | null }) {
  if (!status || (status.email && status.sms)) return null;
  const none = !status.email && !status.sms;
  return (
    <div className="send-banner" role="status">
      <Icon name="info" size={18} />
      <p>
        <strong>Sending not set up yet.</strong>{" "}
        {none
          ? "Emails and texts aren't going out yet, so share private links yourself for now. After sending is configured, use Resend to send links that were not delivered."
          : `${status.email ? "Texts" : "Emails"} aren't going out yet. ${status.email ? "Emails" : "Texts"} work.`}
      </p>
    </div>
  );
}

/** One short status for the organizer. Never says anything about who someone drew. */
function deliveryLabel(p: Pick<Person, "contact" | "delivery">): { text: string; short: string; tone: "ok" | "wait" | "bad" | "none" } {
  const d = p.delivery;
  if (!p.contact) return { text: "No email or phone yet", short: "No contact", tone: "none" };
  if (!d) return { text: "Nothing sent yet", short: "Not sent", tone: "none" };
  const what = KIND[d.kind];
  const by = d.channel === "sms" ? "text" : "email";
  switch (d.status) {
    case "sent": return { text: `Sent ${what} by ${by}`, short: `Sent by ${by}`, tone: "ok" };
    case "failed": return { text: `Couldn't send ${what}`, short: "Failed", tone: "bad" };
    case "dry_run": return { text: "Not sent: sending not set up yet", short: "Not sent", tone: "wait" };
    default: return { text: `Sending ${what}…`, short: "Sending…", tone: "wait" };
  }
}

export function DeliveryPill({ person, onClick, label }: { person: Pick<Person, "contact" | "delivery">; onClick?: () => void; label?: string }) {
  const { text, short, tone } = deliveryLabel(person);
  if (!onClick) return <span className={`dpill dpill--${tone}`}>{text}</span>;
  return (
    <button type="button" className={`dpill dpill--${tone} dpill--btn`} onClick={onClick} aria-label={label ? `${label}: ${text}` : text} title={text}>
      {short}
      <Icon name="chevronRight" size={13} />
    </button>
  );
}

/** The organizer's sheet for one person: contact, last delivery, resend. */
export function PersonContact({
  token, person, isMe, onSaved,
}: { token: string; person: Person; isMe: boolean; onSaved: () => Promise<void> }) {
  const canEdit = isMe || !!person.pending;
  const sending = useSendingStatus();
  const [draft, setDraft] = useState<ContactDraft>(() => draftFrom(person.contact_kind, person.contact));
  const [editing, setEditing] = useState(!person.contact && canEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = person.name.split(" ")[0];
  const d = person.delivery;

  const save = async () => {
    const c = checkContact(draft, false);
    if (!c.ok) return setError(c.error);
    setBusy(true);
    setError("");
    try {
      const r = await api.setContact(token, person.id, c.contact);
      await onSaved();
      setEditing(false);
      toast(r.queued && c.contact?.kind === "email" ? `Saved. Requesting ${isMe ? "your" : `${first}'s`} link now` : "Saved");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await api.resendLinks(token, person.id);
      await onSaved();
      toast(r.queued ? `Resending ${isMe ? "your" : `${first}'s`} link` : r.throttled ? "Already sent a few times this hour. Try again later." : r.pending ? "This link is already queued or sending." : "Add an email or phone first");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="person-contact form-stack">
      {editing ? (
        <ContactField value={draft} onChange={(x) => { setDraft(x); setError(""); }} who={isMe ? "you" : first} label={isMe ? "Send my private link by" : `Send ${first}'s link by`} optional />
      ) : (
        <div className="person-contact__saved">
          <Icon name={person.contact_kind === "sms" ? "sms" : "mail"} size={20} />
          <span>
            <strong>{person.contact ? formatContact({ kind: person.contact_kind ?? "email", value: person.contact }) : "No email or phone yet"}</strong>
            <small>
              {canEdit
                ? isMe ? "Only you and the organizer can see this." : `Only you and ${first} can see this. You can change it until ${first} opens their invite.`
                : `${first} joined with this, so only ${first} can change it.`}
            </small>
          </span>
          {canEdit && <button type="button" className="btn btn--small btn--quiet" onClick={() => setEditing(true)}>{person.contact ? "Change" : "Add"}</button>}
        </div>
      )}
      {!editing && (
        <dl className="facts facts--tight">
          <div><dt>Last message</dt><dd><DeliveryPill person={person} /></dd></div>
          {d?.status === "failed" && d.error && <div><dt>Why</dt><dd>{d.error}</dd></div>}
          {d && <div><dt>When</dt><dd>{dateTimeLabel(d.at)}</dd></div>}
        </dl>
      )}
      <ErrorNote>{error}</ErrorNote>
      <div className="row">
        {editing ? (
          <>
            <button type="button" className="btn btn--red btn--pill" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
            {person.contact && <button type="button" className="btn btn--quiet btn--pill" disabled={busy} onClick={() => { setDraft(draftFrom(person.contact_kind, person.contact)); setEditing(false); setError(""); }}>Cancel</button>}
          </>
        ) : (
          person.contact && person.contact_kind !== "sms" && (
            <button type="button" className="btn btn--outline btn--pill" disabled={busy || sending?.email !== true} onClick={resend}>
              <Icon name="send" size={16} /> {isMe ? "Resend my link" : `Resend ${first}'s link`}
            </button>
          )
        )}
      </div>
      {person.contact_kind === "sms" && <p className="muted small">Automatic texts are unavailable. Share the invitation or private link manually.</p>}
      <p className="muted small">Messages only ever contain a private link, never who anyone drew.</p>
    </div>
  );
}

/** "How your link reaches you" on your own exchange page. */
export function MyContact({ token, me, onSaved }: { token: string; me: { id: string; contact_kind?: "email" | "sms" | null; contact?: string | null }; onSaved: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ContactDraft>(() => draftFrom(me.contact_kind, me.contact));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    const c = checkContact(draft, false);
    if (!c.ok) return setError(c.error);
    setBusy(true);
    try {
      await api.setContact(token, me.id, c.contact);
      await onSaved();
      setEditing(false);
      toast("Saved");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (editing) {
    return (
      <div className="form-stack my-contact">
        <ContactField value={draft} onChange={(x) => { setDraft(x); setError(""); }} optional />
        <ErrorNote>{error}</ErrorNote>
        <div className="row">
          <button type="button" className="btn btn--red btn--pill" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
          <button type="button" className="btn btn--quiet btn--pill" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </div>
    );
  }
  return (
    <p className="muted small my-contact">
      {me.contact
        ? me.contact_kind === "sms" ? <>Phone contact: <strong>{formatContact({ kind: "sms", value: me.contact })}</strong>. Save your private link or sign in to your linked account; automatic texts are unavailable. </> : <>We send it to <strong>{formatContact({ kind: "email", value: me.contact })}</strong>, so you can get it back with “Lost your link?”. </>
        : <>Add an email to recover this link, or save the private link yourself. </>}
      <button type="button" className="link-button" onClick={() => { setDraft(draftFrom(me.contact_kind, me.contact)); setEditing(true); }}>{me.contact ? "Change" : "Add one"}</button>
    </p>
  );
}
