// The panels behind each row on the exchange page (screens 13 and 14).
import { useEffect, useState, type FormEvent } from "react";
import { ContactField } from "../../components/ContactField";
import { checkContact, emptyContact } from "../../lib/contact";
import { OrganizerDelivery } from "../../components/OrganizerDelivery";
import { DeliveryPill, MyContact, PersonContact, SendingBanner, useSendingStatus } from "../../components/Delivery";
import { GiftPreparation } from "../../components/ExchangeProgress";
import { LateParticipants } from "../../components/LateParticipants";
import { RepeatExchangePanel } from "../../components/RepeatExchangePanel";
import { SaveAsGroupPanel } from "../../components/SaveAsGroupPanel";
import { ReminderSettings } from "../../components/ReminderSettings";
import { ProfilePhoto } from "../../components/ProfilePhoto";
import { GiftTag } from "../../components/GiftTag";
import { MatchUnwrap } from "../../components/MatchUnwrap";
import { Thread } from "../../components/Thread";
import { MyShippingAddress, RecipientShippingAddress } from "../../components/ShippingAddress";
import { GiftPurchaseList } from "../../components/GiftPurchaseList";
import { WishlistEditor } from "../../components/Wishlist";
import { CarryOverPrompt } from "../../components/CarryOverPrompt";
import { EditableName, Initial, InviteActions, QrCode, Sheet } from "../../components/flow";
import { Icon } from "../../components/Icon";
import { copyText, toast } from "../../components/Toast";
import { ErrorNote } from "../../components/ui";
import { inviteLink } from "../../lib/shareSafe";
import { api } from "../../lib/api";
import { accountRpc, signedInAccountId } from "../../auth/session";
import { syncAccountExchanges, useAccount } from "../../auth/account";
import { BUDGETS, THEMES, occasionLabel, themeImage } from "../../lib/catalog";
import { dateTimeLabel, formatDate } from "../../lib/format";
import { incomingCount } from "../../lib/groups";
import { matchRevealKey } from "../../lib/revealKey";
import { Link, useLocation } from "../../lib/router";
import { isRevealed, markRevealed, setSeen } from "../../lib/saved";
import { ConfirmationRosters } from "../../components/ConfirmationRosters";
import type { MyView, Person } from "../../lib/types";
import { ParticipantWishlistSheet, ViewWishlistButton, WishlistCountLink } from "../../components/ParticipantWishlist";
import { InterestsBlock, InterestsForm, hasInterests } from "../../components/Interests";

export type Props = { token: string; view: MyView; reload: () => Promise<void> };

function useRun(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      await reload();
      if (done) toast(done);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

const when = (iso: string) => dateTimeLabel(iso, { weekday: true });


export function InviteSection({ token, view }: Props) {
  const { exchange, participants } = view;
  const url = inviteLink(location.origin, exchange.invite_code, view.me.ref);
  const pending = participants.filter((p) => p.pending && p.claim_code);
  const closed = exchange.status !== "open";
  return (
    <div className="section-stack">
      <p className="muted">Anyone with the link can join with just their name. Each person gets their own private page. This is the only link to share: it never opens your page.</p>
      {closed && <p className="muted" role="status">Names are already drawn, so new people can't join right now. The invite link is still the one to share.</p>}
      {url ? <InviteActions url={url} exchangeName={exchange.name} organizer={view.me.name} /> : <p className="muted" role="status">The invite link isn't ready yet.</p>}
      {view.me.is_organizer && <InviteStats token={token} />}
      {pending.length > 0 && (
        <div>
          <h3 className="subhead">Personal invites</h3>
          <p className="muted">For people you added by name. Each link works once.</p>
          <ul className="rows">
            {pending.map((p) => (
              <li key={p.id}>
                <button type="button" className="row-item" onClick={() => copyText(`${location.origin}/claim/${p.claim_code}`, `${p.name}'s invite copied`)}>
                  <Initial name={p.name} photo={p.photo} />
                  <span className="row-item__text"><span className="row-item__label">{p.name}</span><span className="row-item__sub">Copy personal link</span></span>
                  <Icon name="copy" size={18} className="row-item__chev" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ManageSection({ token, view, reload }: Props) {
  const { participants, exclusions, me, exchange } = view;
  const drawn = exchange.status === "drawn";
  const { busy, error, run } = useRun(reload);
  const [name, setName] = useState("");
  const [addContact, setAddContact] = useState(false);
  const [contact, setContact] = useState(emptyContact);
  const [addError, setAddError] = useState("");
  const [pairFor, setPairFor] = useState<string | null>(null);
  const [contactFor, setContactFor] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Person | null>(null);
  const sending = useSendingStatus();
  const nameOf = (id: string) => participants.find((p) => p.id === id)?.name ?? "Someone";
  const inDraw = participants.filter((p) => p.takes_part);
  const contactPerson = participants.find((p) => p.id === contactFor) ?? null;
  const withContact = participants.filter((p) => p.contact).length;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const who = name.trim();
    if (!who) return;
    const c = addContact ? checkContact(contact, false) : ({ ok: true, contact: null } as const);
    if (!c.ok) return setAddError(c.error);
    setAddError("");
    if (await run(() => api.addPerson(token, who, c.contact), c.contact ? `${who} added. Sending their invite` : `${who} added`)) {
      setName("");
      setContact(emptyContact());
      setAddContact(false);
    }
  };

  return (
    <div className="section-stack">
      <SendingBanner status={sending} />
      <NudgePanel token={token} view={view} reload={reload} />
      <OrganizerDelivery key={token} token={token} participants={participants} sending={sending} onSaved={reload} onSelect={setContactFor}/>
      {drawn && <LateParticipants key={token} token={token} view={view} reload={reload} />}
      {!drawn && <RepeatExchangePanel key={token} token={token} view={view} reload={reload} />}
      {!drawn && (
        <form className="add-contact" onSubmit={add}>
          <div className="add-person">
            <label htmlFor="manage-add" className="visually-hidden">Add someone by name</label>
            <input id="manage-add" maxLength={60} placeholder="Add someone by name" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn btn--outline btn--pill" disabled={busy || !name.trim()}><Icon name="plus" size={18} /> Add</button>
          </div>
          {addContact ? (
            <ContactField value={contact} onChange={(d) => { setContact(d); setAddError(""); }} who={name.trim().split(" ")[0] || "they"} label="Send their invite by" optional />
          ) : (
            <button type="button" className="link-button open-link__lost" onClick={() => setAddContact(true)}>+ Add their email or phone</button>
          )}
          <ErrorNote>{addError}</ErrorNote>
        </form>
      )}
      <p className="muted">
        {inDraw.length} in the draw{inDraw.length < 3 && !drawn ? ` · you need at least 3` : ""}
        {drawn && " · names are drawn. Name edits keep the matches in place."}
      </p>
      <ul className="people-list">
        {participants.map(p => {
          const apart = (exclusions ?? []).filter((x) => x.a_id === p.id || x.b_id === p.id);
          return (
            <li key={p.id} className="people-list__row">
              <ProfilePhoto token={token} person={p} reload={reload} editable={me.is_organizer || p.id === me.id} allowSecret={me.is_organizer} />
              <EditableName
                id={p.id} name={p.name} suffix={p.id === me.id ? " (you)" : undefined} people={participants} canEdit={me.is_organizer || p.id === me.id}
                sub={<>
                  {p.is_organizer ? "Organizer" : p.pending ? "Invited, hasn't opened their link" : "Joined"}
                  {!p.takes_part && " · sitting out"}
                  {apart.length > 0 && ` · not with ${apart.map((x) => nameOf(x.a_id === p.id ? x.b_id : x.a_id)).join(", ")}`}
                  <DeliveryPill person={p} onClick={() => setContactFor(p.id)} label={`How ${p.id === me.id ? "you get" : `${p.name} gets`} the private link`} />
                </>}
                onRename={async (next) => { await api.renamePerson(token, p.id, next); await reload(); toast(`Renamed to ${next}`); }}
                extra={!drawn && (
                  <>
                    <button type="button" className="round-btn" aria-label={`Keep ${p.name} apart from someone`} disabled={busy || participants.length < 2} onClick={() => setPairFor(p.id)}>
                      <Icon name="pair" size={20} />
                    </button>
                    {p.id !== me.id && (
                      <button type="button" className="round-btn" aria-label={`Remove ${p.name}`} disabled={busy} onClick={() => { if (confirm(`Remove ${p.name} from the exchange?`)) run(() => api.removePerson(token, p.id), `${p.name} removed`); }}>
                        <Icon name="trash" size={18} />
                      </button>
                    )}
                  </>
                )}
              />
              <ViewWishlistButton person={p} onOpen={setViewing} />
            </li>
          );
        })}
      </ul>
      {(exclusions ?? []).length > 0 && (
        <ul className="pair-chips">
          {(exclusions ?? []).map((x) => (
            <li key={x.id}>
              {nameOf(x.a_id)} <span aria-hidden="true">⟷</span> {nameOf(x.b_id)}
              {!drawn && (
                <button type="button" aria-label={`Allow ${nameOf(x.a_id)} and ${nameOf(x.b_id)} to draw each other`} onClick={() => run(() => api.removeExclusion(token, x.id))}>
                  <Icon name="close" size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ParticipantWishlistSheet token={token} person={viewing} onClose={() => setViewing(null)} />
      {!drawn && (
        <label className="check">
          <input type="checkbox" checked={me.takes_part} disabled={busy} onChange={(e) => run(() => api.setTakesPart(token, e.target.checked))} />
          <span>I'm in the draw myself</span>
        </label>
      )}
      {withContact > 0 && (
        <button type="button" className="btn btn--outline btn--pill resend-all" disabled={busy} onClick={() => run(async () => {
          const r = await api.resendLinks(token);
          toast(r.queued ? `Resending to ${r.queued} ${r.queued === 1 ? "person" : "people"}${r.no_contact ? ` · ${r.no_contact} with no email or phone` : ""}` : r.throttled ? "Already sent a few times this hour. Try again later." : r.pending ? `${r.pending} links are already queued or sending.` : "Nobody has an email or phone yet");
        })}>
          <Icon name="send" size={16} /> Resend links to everyone
        </button>
      )}
      <ErrorNote>{error}</ErrorNote>
      <Sheet open={contactPerson !== null} onClose={() => setContactFor(null)} title={contactPerson ? (contactPerson.id === me.id ? "Your private link" : `${contactPerson.name}'s private link`) : ""}>
        {contactPerson && <PersonContact key={contactPerson.id} token={token} person={contactPerson} isMe={contactPerson.id === me.id} onSaved={reload} />}
      </Sheet>
      <Sheet open={pairFor !== null} onClose={() => setPairFor(null)} title={`Keep ${pairFor ? nameOf(pairFor) : ""} apart from…`}>
        <div className="rows">
          {participants.filter((p) => p.id !== pairFor).map((p) => (
            <button key={p.id} type="button" className="row-item" disabled={busy} onClick={async () => { if (pairFor && (await run(() => api.addExclusion(token, pairFor, p.id), "Restriction added"))) setPairFor(null); }}>
              <Initial name={p.name} photo={p.photo} />
              <span className="row-item__text"><span className="row-item__label">{p.name}</span></span>
              <Icon name="plus" size={18} className="row-item__chev" />
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

export function EditSection({ token, view, reload }: Props) {
  const e = view.exchange;
  const [form, setForm] = useState({
    name: e.name, budget: e.budget ?? "", date: e.exchange_date ?? "", message: e.message ?? "",
    occasion: e.occasion ?? "christmas", theme: e.theme ?? "giftbox",
  });
  const { busy, error, run } = useRun(reload);
  const save = (ev: FormEvent) => {
    ev.preventDefault();
    run(() => api.updateExchange(token, form), "Details saved");
  };
  const budgets = BUDGETS.includes(form.budget) || form.budget === "" ? BUDGETS : [form.budget, ...BUDGETS];
  return (
    <form className="section-stack" onSubmit={save}>
      <label className="ffield">
        <span className="ffield__label">Exchange Name</span>
        <input className="ffield__input" required maxLength={80} value={form.name} onChange={(ev) => setForm({ ...form, name: ev.target.value })} />
      </label>
      <div className="ffield-row">
        <label className="ffield">
          <span className="ffield__label">Exchange Date</span>
          <input className="ffield__input" type="date" value={form.date} onChange={(ev) => setForm({ ...form, date: ev.target.value })} />
        </label>
        <label className="ffield">
          <span className="ffield__label">Gift Budget (USD)</span>
          <span className="ffield__wrap">
            <select className="ffield__input" value={form.budget} onChange={(ev) => setForm({ ...form, budget: ev.target.value })}>
              {budgets.map((b) => <option key={b} value={b}>{b}</option>)}
              <option value="">No set budget</option>
            </select>
            <Icon name="chevronDown" size={18} className="ffield__caret" />
          </span>
        </label>
      </div>
      <p className="muted">Occasion: {occasionLabel(form.occasion)}</p>
      <label className="ffield">
        <span className="ffield__label">Note to everyone</span>
        <textarea className="ffield__input" rows={4} maxLength={250} value={form.message} onChange={(ev) => setForm({ ...form, message: ev.target.value })} />
      </label>
      <fieldset className="ffield">
        <legend className="ffield__label">Theme</legend>
        <div className="tiles tiles--3 tiles--small" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={form.theme === t.id} aria-label={t.label} className={`tile tile--theme ${form.theme === t.id ? "is-selected" : ""}`} onClick={() => setForm({ ...form, theme: t.id })}>
              <img src={themeImage(t.id, "sm")} alt="" className="tile__img" width={360} height={270} />
              {form.theme === t.id && <span className="tile__check"><Icon name="check" size={14} strokeWidth={2.5} /></span>}
            </button>
          ))}
        </div>
      </fieldset>
      <ErrorNote>{error}</ErrorNote>
      <button className="btn btn--red btn--pill btn--large" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

export function DrawSection({ token, view, reload }: Props) {
  const { exchange, participants, exclusions } = view;
  const inDraw = participants.filter((p) => p.takes_part);
  const pending = inDraw.filter((p) => p.pending).length;
  const { busy, error, run } = useRun(reload);
  const [at, setAt] = useState("");
  const scheduled = exchange.draw_at;

  return (
    <div className="section-stack">
      <div className="draw-summary">
        <span><strong>{inDraw.length}</strong> in the draw</span>
        <span><strong>{exclusions?.length ?? 0}</strong> {exclusions?.length === 1 ? "restriction" : "restrictions"}</span>
        {pending > 0 && <span><strong>{pending}</strong> haven't opened their invite</span>}
      </div>
      {exchange.draw_error && <p className="error-note" role="alert">{exchange.draw_error}</p>}
      <section className="panel panel--soft">
        <h3 className="subhead"><Icon name="bolt" size={18} /> Draw names now</h3>
        <p className="muted">
          {inDraw.length < 3 ? `You need at least 3 people; you have ${inDraw.length}.` : "Everyone gets their match straight away and the group locks. Nobody sees the full list, including you."}
        </p>
        <button type="button" className="btn btn--red btn--pill btn--large" disabled={busy || inDraw.length < 3} onClick={() => run(() => api.draw(token), "Names drawn. Tell everyone to open their page.")}>
          <Icon name="shuffle" size={18} /> {busy ? "Drawing…" : "Draw Names"}
        </button>
      </section>
      <section className="panel panel--soft">
        <h3 className="subhead"><Icon name="clock" size={18} /> Schedule a draw</h3>
        {scheduled ? (
          <>
            <p>Names will be drawn automatically on <strong>{when(scheduled)}</strong>.</p>
            <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={() => run(() => api.setDrawSchedule(token, null), "Schedule cleared")}>Cancel schedule</button>
          </>
        ) : (
          <form className="schedule-form" onSubmit={(e) => { e.preventDefault(); if (at) run(() => api.setDrawSchedule(token, new Date(at).toISOString()), "Draw scheduled"); }}>
            <label htmlFor="draw-at" className="visually-hidden">Draw date and time</label>
            <input id="draw-at" className="ffield__input" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
            <button className="btn btn--outline btn--pill" disabled={busy || !at}>Schedule</button>
          </form>
        )}
      </section>
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

/** Organizer only: who sent how many invites (opens and joins by each sharer's referral id). */
function InviteStats({ token }: { token: string }) {
  const [rows, setRows] = useState<{ id: string; name: string; opens: number; joins: number }[] | null>(null);
  useEffect(() => { let on = true; api.inviteStats(token).then((r) => { if (on) setRows(r); }, () => { if (on) setRows([]); }); return () => { on = false; }; }, [token]);
  if (!rows || rows.length === 0) return rows ? <p className="muted small">Invites sent by: nobody has opened a shared invite yet.</p> : null;
  return (
    <div>
      <h3 className="subhead">Invites sent by</h3>
      <ul className="rows" data-testid="invite-stats">
        {rows.map((r) => (
          <li key={r.id} className="row-item"><span className="row-item__text"><span className="row-item__label">{r.name}</span><span className="row-item__sub">{r.opens} {r.opens === 1 ? "open" : "opens"} · {r.joins} {r.joins === 1 ? "joined" : "joined"}</span></span></li>
        ))}
      </ul>
    </div>
  );
}

export function LinkSection({ token, view, reload }: Props) {
  const url = inviteLink(location.origin, view.exchange.invite_code, view.me.ref);
  return (
    <div className="section-stack">
      {url && (
        <section className="panel qr-panel">
          <QrCode text={url} size={200} label={`QR code to join ${view.exchange.name}`} />
          <div>
            <h3 className="subhead">Invite link</h3>
            <p className="muted">Put the QR code on a screen at the party. To send the link, use <Link href={`/p/${token}/invite`}>Invite</Link>.</p>
          </div>
        </section>
      )}
      <section className="panel">
        <h3 className="subhead">Your contact</h3>
        <p className="muted">Your page is private to you. To open it on another device, sign in or tap “Lost your link?” on the home screen and we'll send it to the contact below.</p>
        <MyContact token={token} me={view.me} onSaved={reload} />
      </section>
    </div>
  );
}

export function MatchSection({ token, view }: Props) {
  const { giftee, exchange } = view;
  const revealKey = matchRevealKey(token,view);
  const { search } = useLocation();
  // The exchange's View My Match action requests the result directly.
  // The unadorned notification link still has the intentional gift opening.
  const direct = search.get("view") === "match";
  const [openedKey, setOpenedKey] = useState(() => isRevealed(token, revealKey) ? revealKey : "");
  const revealed = !!revealKey && (direct || openedKey === revealKey);
  useEffect(() => {
    if (!direct || !revealKey) return;
    if (!isRevealed(token, revealKey)) markRevealed(token, revealKey);
  }, [direct, token, revealKey]);
  const [secret, setSecret] = useState<{ key: string; photo: string | null } | null>(null);
  const [revealError, setRevealError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [wishlistKey, setWishlistKey] = useState("");
  const canFetchPortrait = revealed;
  useEffect(() => {
    if (!canFetchPortrait || !revealKey) return;
    let current = true;
    api.revealPhoto(token).then(photo => { if (current) { setSecret({ key: revealKey, photo }); setRevealError(""); } }).catch(() => {
      if (current) { setSecret({ key: revealKey, photo: null }); setRevealError("Couldn't load the secret picture."); }
    });
    return () => { current = false; };
  }, [token, revealKey, canFetchPortrait, attempt]);
  const ready = revealed && secret?.key === revealKey;
  if (!giftee) {
    return (
      <div className="match">
        <div className="match__tag">
          <GiftTag to="Not drawn yet" from={exchange.status === "drawn" ? "Your match will appear after your late group is drawn" : exchange.draw_at ? `Names are drawn ${when(exchange.draw_at)}` : `${exchange.organizer_name ?? "The organizer"} draws names once everyone's in`} size="md" />
        </div>
        <p className="muted match__hint">While you wait, add a few things to your wishlist.</p>
      </div>
    );
  }
  const first = giftee.name.split(" ")[0];
  return (
    <div className="match">
      <MatchUnwrap key={revealKey} name={giftee.name} token={token} portrait={<Initial name={giftee.name} photo={secret?.key === revealKey ? secret.photo ?? giftee.photo : undefined} />} ready={revealed} opening={false} onWishlist={() => setWishlistKey(revealKey)} onOpen={() => { markRevealed(token, revealKey); setOpenedKey(revealKey); }}/>
      {revealError && <p className="muted" role="status">{revealError} <button type="button" className="link-button" onClick={() => { setRevealError(""); setAttempt(a => a + 1); }}>Try again</button></p>}
      {ready && <GiftPreparation view={view} />}
      {ready && exchange.drawn_at && <RecipientShippingAddress key={JSON.stringify([token,exchange.drawn_at])} token={token} drawnAt={exchange.drawn_at}/>}
      <Sheet open={revealed && wishlistKey === revealKey} onClose={() => setWishlistKey("")} title={`${first}'s wishlist`} className="sheet--wishlist">
        <InterestsBlock name={giftee.name} value={giftee} />
        {giftee.wishlist.length > 0 ? <GiftPurchaseList token={token} drawnAt={exchange.drawn_at} items={giftee.wishlist} /> : <p className="muted">{hasInterests(giftee) ? `No items yet, but ${first}'s interests above still give you plenty to work with.` : `${first} hasn't added anything yet. Ask them in Exchange Chat.`}</p>}
      </Sheet>
    </div>
  );
}

export function WishlistSection({ token, view, reload }: Props) {
  // ?add=1 (wishlist nudge emails) opens the add sheet straight away.
  const [adding, setAdding] = useState(() => new URLSearchParams(location.search).get("add") === "1");
  return (
    <div className="section-stack">
      <div className="section-bar">
        <p className="muted">Only the person who draws you can see this.</p>
        <button type="button" className="round-btn round-btn--red" aria-label="Add an item" onClick={() => setAdding(true)}><Icon name="plus" /></button>
      </div>
      <CarryOverPrompt token={token} view={view} reload={reload} />
      <InterestsForm key={JSON.stringify(view.me.interests ?? []) + (view.me.into_lately ?? "")} token={token} initial={view.me} onSaved={reload} />
      <WishlistEditor token={token} items={view.my_wishlist} onChange={reload} adding={adding} setAdding={setAdding} />
    </div>
  );
}

export function ChatSection({ token, view, reload }: Props) {
  const { giftee, santa } = view;
  const revealKey = matchRevealKey(token, view);
  // An existing giftee thread means the match was already revealed and
  // talked to; never hide that conversation behind the gift-tag gate just
  // because this device forgot the reveal.
  const revealed = !!giftee && (isRevealed(token, revealKey) || giftee.thread.length > 0);
  useEffect(() => {
    if (giftee && giftee.thread.length > 0 && revealKey) markRevealed(token, revealKey);
  }, [token, giftee, revealKey]);
  const [tab, setTab] = useState<"giftee" | "santa">(() => {
    const wanted = new URLSearchParams(location.search).get("tab");
    if (wanted === "giftee" && giftee) return "giftee";
    if (wanted === "santa" && santa) return "santa";
    // Open on whichever thread has the latest incoming message, so a
    // notification tap lands on the new message, not an empty thread.
    const latestIncoming = (thread?: { mine: boolean; created_at: string }[]) =>
      Math.max(0, ...(thread ?? []).filter((m) => !m.mine).map((m) => Date.parse(m.created_at) || 0));
    if (giftee && latestIncoming(giftee.thread) > latestIncoming(santa?.thread)) return "giftee";
    if (santa && latestIncoming(santa.thread) > 0) return "santa";
    return giftee && revealed ? "giftee" : "santa";
  });
  useEffect(() => {
    setSeen(token, incomingCount(view));
  }, [token, view]);
  if (!giftee && !santa) return <p className="muted">Chat opens once names are drawn.</p>;
  const first = giftee?.name.split(" ")[0] ?? "your giftee";
  return (
    <div className="section-stack">
      <div className="seg" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "giftee"} className="seg__tab" onClick={() => setTab("giftee")}>{revealed ? `To ${first}` : "To your giftee"}</button>
        <button type="button" role="tab" aria-selected={tab === "santa"} className="seg__tab" onClick={() => setTab("santa")}>From your Santa</button>
      </div>
      {tab === "giftee" && giftee && (
        revealed ? (
          <>
            <p className="muted">Ask {first} anything. They'll see "Your Secret Santa", never your name.</p>
            <Thread token={token} to="giftee" messages={giftee.thread} theirLabel={first} placeholder="Shoe size? Favourite colour? Allergies?" onSent={reload} />
          </>
        ) : (
          <p className="muted">Turn over your gift tag in View My Match first, so you know who you're writing to.</p>
        )
      )}
      {tab === "santa" && santa && (
        <>
          <p className="muted">Someone drew you. Answer their questions here; you won't see who they are.</p>
          <Thread token={token} to="santa" messages={santa.thread} theirLabel="Secret Santa" placeholder="Leave a hint for your Secret Santa" onSent={reload} />
        </>
      )}
    </div>
  );
}

export function PeopleSection({ token, view, reload }: Props) {
  const { participants, me } = view;
  const [viewing, setViewing] = useState<Person | null>(null);
  return (
    <div className="section-stack">
      <ConfirmationRosters people={participants} prefix="people" renderPerson={p => (
          <li key={p.id} className="people-list__row">
            <ProfilePhoto token={token} person={p} reload={reload} editable={me.is_organizer || p.id === me.id} />
            <EditableName
              id={p.id} name={p.name} suffix={p.id === me.id ? " (you)" : undefined} people={participants}
              canEdit={p.id === me.id || me.is_organizer}
              sub={<>{[p.is_organizer && "Organizer", !p.takes_part && "not drawing"].filter(Boolean).join(" · ")}{((p.is_organizer || !p.takes_part) && (p.pending || p.takes_part)) && " · "}{p.pending ? "hasn't opened their invite" : p.takes_part && <WishlistCountLink person={p} onOpen={setViewing} />}{hasInterests(p) && <span className="muted small"> · {(p.interests ?? []).slice(0, 3).join(", ")}{p.into_lately ? ` · Into lately: ${p.into_lately}` : ""}{p.please_avoid ? ` · Please avoid: ${p.please_avoid}` : ""}</span>}{p.wish_count === 0 && hasInterests(p) && <span className="muted small"> · Still shoppable</span>}</>}
              onRename={async (next) => { await api.renamePerson(token, p.id, next); await reload(); toast(`Renamed to ${next}`); }}
            />
            <ViewWishlistButton person={p} onOpen={setViewing} />
          </li>
        )} />
      <p className="muted small">Tap a wishlist count beside a name to see their list. Everyone in this exchange can view everyone else's wishlist.</p>
      <ParticipantWishlistSheet token={token} person={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

export function ProfileSection({ token, view, reload }: Props) {
  return <div className="section-stack profile-photo__editor">
    <ProfilePhoto token={token} person={view.me} reload={reload} editable />
    <h3 className="subhead">{view.me.name}</h3>
    <p className="muted">Tap your picture to upload or change it. Your photo is shared only with this exchange.</p>
  </div>;
}

export function DetailsSection({ token, view, reload }: Props) {
  const { exchange, me } = view;
  const { busy, error, run } = useRun(reload);
  const [confirmReset, setConfirmReset] = useState(false);
  const { signedIn } = useAccount();
  const [keepSchedule, setKeepSchedule] = useState(false);
  const [resetTime, setResetTime] = useState(0);
  const futureDraw = !!exchange.draw_at && new Date(exchange.draw_at).getTime() > resetTime;
  const rows: [string, string][] = [
    ["Occasion", occasionLabel(exchange.occasion)],
    ["Exchange date", formatDate(exchange.exchange_date) ?? "Not set"],
    ["Budget", exchange.budget ?? "No set budget"],
    ["Organizer", exchange.organizer_name ?? "—"],
    ["Draw", exchange.status === "drawn" ? `Names drawn${exchange.drawn_at ? ` ${new Date(exchange.drawn_at).toLocaleDateString()}` : ""}` : exchange.draw_at ? `Scheduled for ${when(exchange.draw_at)}` : "Not drawn yet"],
  ];
  return (
    <div className="section-stack">
      {exchange.message && <blockquote className="note">{exchange.message}</blockquote>}
      <dl className="facts">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <section className="panel">
        <h3 className="subhead">Your contact</h3>
        <p className="muted">Your page is private to you. To open it on another device, sign in or tap “Lost your link?” on the home screen.</p>
        <MyContact token={token} me={view.me} onSaved={reload} />
        {me.is_organizer && signedIn && <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={()=>{if(confirm("Save this organizer exchange to your signed-in account?")) void run(async()=>{const owner=signedInAccountId();if(!owner)throw new Error("Sign in again.");await accountRpc(owner,"attach_organizer_exchange",{p_token:token});if(!await syncAccountExchanges(true)) throw new Error("Exchange attached. Refresh account exchanges in Settings.");},"Exchange saved to your account");}}>Save organizer exchange to my account</button>}
      </section>
      {me.is_organizer && exchange.status === "drawn" && <SaveAsGroupPanel token={token} view={view} />}
      {view.santa && exchange.status === "drawn" && exchange.drawn_at && <MyShippingAddress key={JSON.stringify([token,exchange.drawn_at])} token={token} drawnAt={exchange.drawn_at}/>}
      <ReminderSettings key={token} token={token} organizer={me.is_organizer} />
      {me.is_organizer && exchange.status === "drawn" && (
        <section className="panel">
          <h3 className="subhead">Reset the draw</h3>
          {confirmReset ? (
            <>
              <p>This removes every assignment, anonymous match message, purchase mark and shared shipping address. Participants and wishlists stay. Already delivered emails cannot be recalled.</p>
              {futureDraw && <label><input type="checkbox" checked={keepSchedule} onChange={e=>setKeepSchedule(e.target.checked)}/> Keep the scheduled draw on {when(exchange.draw_at!)}</label>}
              {(!futureDraw || !keepSchedule) && <p className="muted small">The exchange will return to manual drawing.</p>}
              <div className="row">
                <button type="button" className="btn btn--danger btn--outline btn--pill" disabled={busy || !exchange.drawn_at} onClick={async () => { if (await run(() => api.resetDraw(token, exchange.drawn_at!, keepSchedule && futureDraw), "Draw reset")) setConfirmReset(false); }}>Reset the draw</button>
                <button type="button" className="btn btn--quiet" onClick={() => setConfirmReset(false)}>Keep it</button>
              </div>
            </>
          ) : (
            <button type="button" className="btn btn--outline btn--pill" onClick={() => { setResetTime(Date.now()); setKeepSchedule(false); setConfirmReset(true); }}>Reset the draw…</button>
          )}
        </section>
      )}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

export function InterestsSection({ token, view, reload }: Props) {
  return (
    <div className="section-stack">
      <InterestsForm key={JSON.stringify(view.me.interests ?? []) + (view.me.into_lately ?? "")} token={token} initial={view.me} onSaved={reload} />
    </div>
  );
}

/** Organizer: nudge people with no wishlist and no interests. One per day. */
function NudgePanel({ token, view, reload }: Props) {
  const { participants, me } = view;
  const { busy, error, run } = useRun(reload);
  const [sent, setSent] = useState(false);
  const [now] = useState(() => Date.now());
  const empty = participants.filter((p) => p.takes_part && p.id !== me.id && !p.pending && p.wish_count === 0 && !hasInterests(p));
  const interestsOnly = participants.filter((p) => p.takes_part && p.wish_count === 0 && hasInterests(p)).length;
  const ready = participants.filter((p) => p.takes_part && p.wish_count > 0).length;
  const nudgedToday = (p: Person) => !!p.nudged_at && now - new Date(p.nudged_at).getTime() < 24 * 60 * 60 * 1000;
  const nudgeable = empty.filter((p) => !nudgedToday(p) && p.contact_kind === "email" && p.contact);
  if (empty.length === 0 && interestsOnly === 0) return null;
  const nudge = (id?: string) => run(async () => {
    const r = await api.organizerNudge(token, id);
    setSent(true);
    toast(r.queued ? `Nudge sent to ${r.queued} ${r.queued === 1 ? "person" : "people"}` : "Already nudged today, or no email on file");
  });
  return (
    <section className="panel nudge-panel" aria-label="Who needs a nudge">
      <div>
        <h3 className="subhead">Who needs a nudge?</h3>
        <p className="muted">These participants haven&rsquo;t added either a wishlist or interests.</p>
      </div>
      {sent && <p role="status" className="muted">Nudge sent.</p>}
      <div className="nudge-stats">
        <div className="nudge-stat"><strong>{empty.length}</strong><span>No wishlist, no interests</span></div>
        <div className="nudge-stat"><strong>{interestsOnly}</strong><span>Interests only, shoppable</span></div>
        <div className="nudge-stat"><strong>{ready}</strong><span>Ready to shop for</span></div>
      </div>
      {empty.map((p) => (
        <div key={p.id} className="nudge-row">
          <Initial name={p.name} photo={p.photo} />
          <span className="nudge-row__text">
            <strong>{p.name}</strong>
            <span className="muted small">
              No wishlist, no interests · {nudgedToday(p) ? "Nudged today. Available again tomorrow." : p.contact ? "Last nudged: never" : "No email on file"}
            </span>
          </span>
          <button type="button" className="btn btn--outline btn--small" disabled={busy || nudgedToday(p) || !p.contact} onClick={() => nudge(p.id)}>
            {nudgedToday(p) ? "Nudged today" : "Nudge"}
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--primary btn--pill" disabled={busy || nudgeable.length === 0} onClick={() => nudge()}>
        Nudge all empty ({nudgeable.length})
      </button>
      <p className="muted small">One nudge per person per day. Anyone nudged today is left out automatically.</p>
      <ErrorNote>{error}</ErrorNote>
    </section>
  );
}
